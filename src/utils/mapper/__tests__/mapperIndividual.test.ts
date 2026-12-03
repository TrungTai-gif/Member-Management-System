import {
  mapFormToApiIndividual,
  mapApiToFormIndividual,
} from "../mapperIndividual";
import {
  Gender as ApiGender,
  IndividualCustomer,
} from "../../../services/generated";
import type { IndividualFormState } from "../../../types/typesCustomer";

describe("Tab 3: Khách Hàng Cá Nhân - mapperIndividual.ts (Kiểm thử tìm lỗi & Biên)", () => {
  const sampleValidForm: IndividualFormState = {
    loginCode: "CN001",
    cardCode: "THE_CN01",
    fullName: "Nguyễn Văn Hùng",
    position: "Giám đốc kỹ thuật",
    birthday: "1988-05-12",
    gender: "male",
    phone: "0912345678",
    email: "hung.nguyen@gmail.com",
    unit: "Công ty Alta",
    industry: "it",
    field: "software-dev",
    isBoard: "yes",
    boardTitle: "chairman",
    boardTerm: "term-1",
    isActive: true,
  };

  // ---------------------------------------------------------------------------
  // 1. mapFormToApiIndividual
  // ---------------------------------------------------------------------------
  describe("mapFormToApiIndividual() - Chuyển đổi Form UI sang API Payload", () => {
    test("1.1 Chuyển đổi chuẩn xác: map đúng trường, isBoard dạng chuỗi 'true', gender 'male'", () => {
      const payload = mapFormToApiIndividual(sampleValidForm);

      expect(payload.loginCode).toBe("CN001");
      expect(payload.fullName).toBe("Nguyễn Văn Hùng");
      expect(payload.phone).toBe("0912345678");
      expect(payload.email).toBe("hung.nguyen@gmail.com");
      expect(payload.gender).toBe("male");
      expect(payload.isBoard).toBe("yes");
      expect(payload.boardTitle).toBe("chairman");
      expect(payload.boardTerm).toBe("term-1");
      expect(payload.isActive).toBe(true);
      expect(payload.birthday).toBe(new Date("1988-05-12").toISOString());
    });

    test("1.2 Xử lý Ban chấp hành: Khi isBoard = 'no' -> isBoard là 'false', boardTitle và boardTerm phải là null", () => {
      const payload = mapFormToApiIndividual({
        ...sampleValidForm,
        isBoard: "no",
        boardTitle: "chairman", // Người dùng lỡ nhập hoặc form lưu cache
        boardTerm: "term-1",
      });

      expect(payload.isBoard).toBe("no");
      expect(payload.boardTitle).toBeNull();
      expect(payload.boardTerm).toBeNull();
    });

    test("1.3 Giới tính Nữ: gender = 'female' -> 'female'", () => {
      const payload = mapFormToApiIndividual({
        ...sampleValidForm,
        gender: "female",
      });

      expect(payload.gender).toBe("female");
    });

    test("1.4 Giới tính Rỗng / Chưa chọn: gender = '' -> null", () => {
      const payload = mapFormToApiIndividual({
        ...sampleValidForm,
        gender: "",
      });

      expect(payload.gender).toBeNull();
    });

    test("1.5 CHỐT CHẶN NGÀY THÁNG LỖI: birthday = 'invalid-date' -> Không được ném RangeError sập app", () => {
      expect(() => {
        mapFormToApiIndividual({
          ...sampleValidForm,
          birthday: "sai-dinh-dang-ngay",
        });
      }).not.toThrow();
    });

    test("1.6 Cắt khoảng trắng (Trim): loginCode, fullName, phone, email được trim sạch", () => {
      const payload = mapFormToApiIndividual({
        ...sampleValidForm,
        loginCode: "  CN001  ",
        fullName: "  Nguyễn Văn Hùng  ",
        phone: "  0912345678  ",
        email: "  hung@alta.vn  ",
      });

      expect(payload.loginCode).toBe("CN001");
      expect(payload.fullName).toBe("Nguyễn Văn Hùng");
      expect(payload.phone).toBe("0912345678");
      expect(payload.email).toBe("hung@alta.vn");
    });
  });

  // ---------------------------------------------------------------------------
  // 2. mapApiToFormIndividual
  // ---------------------------------------------------------------------------
  describe("mapApiToFormIndividual() - Chuyển đổi API Response sang Form UI", () => {
    test("2.1 Chuyển đổi chuẩn xác: map đúng các trường, format birthday yyyy-mm-dd", () => {
      const mockApi: IndividualCustomer = {
        loginCode: "CN001",
        cardCode: "THE_CN01",
        fullName: "Nguyễn Văn Hùng",
        position: "Kỹ sư",
        birthday: "1988-05-12T00:00:00.000Z",
        gender: ApiGender._0,
        phone: "0912345678",
        email: "hung@gmail.com",
        unit: "Alta",
        industry: "it",
        field: "software",
        isBoard: true,
        boardTitle: "chairman",
        boardTerm: "term-1",
        isActive: true,
      };

      const form = mapApiToFormIndividual(mockApi);
      expect(form.loginCode).toBe("CN001");
      expect(form.fullName).toBe("Nguyễn Văn Hùng");
      expect(form.birthday).toBe("1988-05-12");
      expect(form.gender).toBe("male");
      expect(form.isBoard).toBe("yes");
      expect(form.isActive).toBe(true);
    });

    test("2.2 CHỐT CHẶN DỮ LIỆU RỖNG / NULL TỪ BACKEND: Backend trả object rỗng -> Form nhận giá trị mặc định chuỗi rỗng '', không crash", () => {
      const emptyApi = {} as IndividualCustomer;
      const form = mapApiToFormIndividual(emptyApi);

      expect(form.loginCode).toBe("");
      expect(form.fullName).toBe("");
      expect(form.phone).toBe("");
      expect(form.email).toBe("");
      expect(form.birthday).toBe("");
      expect(form.gender).toBe("");
      expect(form.isBoard).toBe("no");
      expect(form.isActive).toBe(false);
    });

    test("2.3 ĐỘ LINH HOẠT CỜ isBoard: Backend trả boolean false hoặc null -> Form nhận 'no'", () => {
      const formFalse = mapApiToFormIndividual({
        loginCode: "CN01",
        fullName: "A",
        phone: "1",
        email: "a@a.com",
        isBoard: false,
      });
      expect(formFalse.isBoard).toBe("no");

      const formNull = mapApiToFormIndividual({
        loginCode: "CN01",
        fullName: "A",
        phone: "1",
        email: "a@a.com",
        isBoard: null,
      });
      expect(formNull.isBoard).toBe("no");
    });

    test("2.4 Giới tính Nữ: Backend trả ApiGender._1 -> Form nhận 'female'", () => {
      const formFemale = mapApiToFormIndividual({
        loginCode: "CN01",
        fullName: "A",
        phone: "1",
        email: "a@a.com",
        gender: ApiGender._1,
      });
      expect(formFemale.gender).toBe("female");
    });
  });
});

