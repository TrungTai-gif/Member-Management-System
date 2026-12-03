import {
  mapFormToApiCommittee,
  mapApiToFormCommittee,
  getStatusNumber,
} from "../mapperCommittee";
import { ExecutiveCommitee } from "../../../services/generated";
import type { CommitteeMemberFormState } from "../../../types/typesCommittee";

describe("Tab 1: Ban Chấp Hành - mapperCommittee.ts (Kiểm thử tìm lỗi & Biên)", () => {
  const sampleValidForm: CommitteeMemberFormState = {
    loginCode: "BCH01",
    cardCode: "THE_BCH01",
    fullName: "TS. Nguyễn Anh Tuấn",
    dateOfBirth: "1975-04-10",
    gender: "male",
    phone: "0903123456",
    email: "tuan.nguyen@dhqg.edu.vn",
    password: "",
    organisationName: "Đại học Quốc gia TP.HCM",
    organisationRole: "Phó Hiệu trưởng",
    position: "Chủ tịch",
    terms: ["Khóa I (2020-2023)", "Khóa II (2023-2026)"],
    attendanceRight: "yes",
    activityStatus: "active",
    avatar: "data:image/png;base64,iVBORw0KGgo...",
  };

  // ---------------------------------------------------------------------------
  // 1. mapFormToApiCommittee
  // ---------------------------------------------------------------------------
  describe("mapFormToApiCommittee() - Chuyển đổi Form UI sang API Payload", () => {
    test("1.1 Chuyển đổi chuẩn xác: map đúng trường, gender boolean true, incumbency chuỗi nối dấu chấm phẩy", () => {
      const payload = mapFormToApiCommittee(sampleValidForm);

      expect(payload.loginCode).toBe("BCH01");
      expect(payload.fullName).toBe("TS. Nguyễn Anh Tuấn");
      expect(payload.phone).toBe("0903123456");
      expect(payload.email).toBe("tuan.nguyen@dhqg.edu.vn");
      expect(payload.gender).toBe(true);
      expect(payload.leaderGender).toBe(true);
      expect(payload.incumbency).toBe(
        "Khóa I (2020-2023); Khóa II (2023-2026)",
      );
      expect(payload.operationStatus).toBe(true);
      expect(payload.avatarUrl).toBe("data:image/png;base64,iVBORw0KGgo...");
      expect(payload.dateOfBirth).toBe(new Date("1975-04-10").toISOString());
    });

    test("1.2 Xử lý giới tính Nữ và Trạng thái ngưng hoạt động: gender = 'female', activityStatus = 'inactive'", () => {
      const payload = mapFormToApiCommittee({
        ...sampleValidForm,
        gender: "female",
        activityStatus: "inactive",
      });

      expect(payload.gender).toBe(false);
      expect(payload.leaderGender).toBe(false);
      expect(payload.operationStatus).toBe(false);
    });

    test("1.3 CHỐT CHẶN NGÀY THÁNG LỖI HOẶC 0001-01-01: Không được ném RangeError sập app", () => {
      expect(() => {
        const payload = mapFormToApiCommittee({
          ...sampleValidForm,
          dateOfBirth: "0001-01-01T00:00:00",
        });
        expect(payload.dateOfBirth).toBeUndefined();
      }).not.toThrow();

      expect(() => {
        mapFormToApiCommittee({
          ...sampleValidForm,
          dateOfBirth: "ngay-khong-hop-le",
        });
      }).not.toThrow();
    });

    test("1.4 Xử lý avatar không phải base64: URL web thông thường không gửi avatarUrl", () => {
      const payload = mapFormToApiCommittee({
        ...sampleValidForm,
        avatar: "https://example.com/photo.jpg",
      });

      expect(payload.avatarUrl).toBeNull();
    });

    test("1.5 Xử lý terms rỗng: terms = [] -> incumbency = null", () => {
      const payload = mapFormToApiCommittee({
        ...sampleValidForm,
        terms: [],
      });

      expect(payload.incumbency).toBeNull();
    });
  });

  // ---------------------------------------------------------------------------
  // 2. mapApiToFormCommittee
  // ---------------------------------------------------------------------------
  describe("mapApiToFormCommittee() - Chuyển đổi API Response sang Form UI", () => {
    test("2.1 Chuyển đổi chuẩn xác: map đúng các trường, format dateOfBirth yyyy-mm-dd", () => {
      const mockApi: ExecutiveCommitee = {
        loginCode: "BCH01",
        cardCode: "THE_BCH01",
        fullName: "TS. Nguyễn Anh Tuấn",
        dateOfBirth: "1975-04-10T00:00:00.000Z",
        gender: true,
        phone: "0903123456",
        email: "tuan@dhqg.edu.vn",
        organisationName: "ĐH QG",
        organisationRole: "Phó HT",
        position: "Chủ tịch",
        incumbency: ["Khóa I (2020-2023)", "Khóa II (2023-2026)"],
        operationStatus: true,
        avatarUrl: "https://cdn.alta.vn/avatar1.jpg",
      };

      const form = mapApiToFormCommittee(mockApi);
      expect(form.loginCode).toBe("BCH01");
      expect(form.fullName).toBe("TS. Nguyễn Anh Tuấn");
      expect(form.dateOfBirth).toBe("1975-04-10");
      expect(form.gender).toBe("male");
      expect(form.terms).toEqual(["Khóa I (2020-2023)", "Khóa II (2023-2026)"]);
      expect(form.activityStatus).toBe("active");
      expect(form.avatar).toBe("https://cdn.alta.vn/avatar1.jpg");
    });

    test("2.2 ĐỘ LINH HOẠT VỀ NHIỆM KỲ: Backend trả chuỗi nối dấu chấm phẩy 'NK 1; NK 2' hoặc mảng -> Vẫn tách mảng chuẩn", () => {
      const formString = mapApiToFormCommittee({
        loginCode: "BCH02",
        fullName: "Bà A",
        incumbency: "NK 1; NK 2, NK 3" as any,
      });
      expect(formString.terms).toEqual(["NK 1", "NK 2", "NK 3"]);

      const formPeriod = mapApiToFormCommittee({
        loginCode: "BCH03",
        fullName: "Ông B",
        incumbency: null,
        period: "Nhiệm kỳ 2023-2026",
      });
      expect(formPeriod.terms).toEqual(["Nhiệm kỳ 2023-2026"]);
    });

    test("2.3 CHỐT CHẶN NGÀY 0001-01-01 TỪ C# .NET: Trả về chuỗi rỗng '', không bị format thành năm 0001", () => {
      const form = mapApiToFormCommittee({
        loginCode: "BCH01",
        fullName: "C",
        dateOfBirth: "0001-01-01T00:00:00",
      });

      expect(form.dateOfBirth).toBe("");
    });
  });

  // ---------------------------------------------------------------------------
  // 3. getStatusNumber
  // ---------------------------------------------------------------------------
  describe("Hàm tiện ích getStatusNumber", () => {
    test("3.1 getStatusNumber phân giải đúng mã số lọc", () => {
      expect(getStatusNumber("active")).toBe(1);
      expect(getStatusNumber("1")).toBe(1);
      expect(getStatusNumber(1)).toBe(1);

      expect(getStatusNumber("inactive")).toBe(2);
      expect(getStatusNumber("2")).toBe(2);
      expect(getStatusNumber(2)).toBe(2);

      expect(getStatusNumber("all")).toBe(0);
      expect(getStatusNumber(0)).toBe(0);
      expect(getStatusNumber()).toBe(0);
    });
  });
});
