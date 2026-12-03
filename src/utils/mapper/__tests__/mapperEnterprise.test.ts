import {
  mapFormToApi,
  mapApiToForm,
} from "../mapperEnterprise";
import {
  Gender as ApiGender,
  EnterpriseCustomer,
} from "../../../services/generated";
import type { EnterpriseFormValues } from "../../../types/typesCustomer";

describe("Tab 2: Khách Hàng Doanh Nghiệp - mapperEnterprise.ts (Kiểm thử tìm lỗi & Biên)", () => {
  const sampleValidForm: EnterpriseFormValues = {
    loginCode: "DN001",
    cardCode: "THE_DN01",
    nameVi: "Công ty Cổ phần Công nghệ Alta",
    nameEn: "Alta Tech Corp",
    shortName: "Alta",
    headOffice: "Quận 3, TP.HCM",
    transactionOffice: "Quận 1, TP.HCM",
    taxCode: "0301234567",
    phone: "02812345678",
    website: "https://alta.vn",
    fanpage: "https://facebook.com/alta",
    foundedDate: "2010-05-15",
    charterCapital: "10.000.000.000",
    revenue2021: "50.000.000.000",
    email: "info@alta.vn",
    password: "secretpassword",
    industry: "it",
    field: "software",
    markets: ["domestic", "export"],
    targetCustomers: ["b2b"],
    size: "large",
    certificate: "ISO 9001",
    award: "Sao Khue 2024",
    commendation: "Bang khen UBND",
    leader: {
      fullName: "Nguyễn Văn Giám Đốc",
      position: "Tổng Giám đốc",
      phone: "0909123456",
      gender: "male",
      email: "ceo@alta.vn",
      birthday: "1980-01-01",
    },
    contacts: [
      {
        fullName: "Trần Thị Thư Ký",
        position: "Thư ký HĐQT",
        phone: "0909654321",
        gender: "female",
        email: "secretary@alta.vn",
        birthday: "1990-06-15",
      },
      {
        fullName: "Nguyễn Văn Giám Đốc",
        position: "Trùng email lãnh đạo",
        phone: "0909123456",
        gender: "male",
        email: "ceo@alta.vn",
        birthday: "1980-01-01",
      },
      {
        fullName: "",
        position: "Rỗng",
        phone: "",
        gender: "",
        email: "",
        birthday: "",
      },
    ],
    clubs: ["Clb IT"],
    isActive: true,
  };

  // ---------------------------------------------------------------------------
  // 1. mapFormToApi
  // ---------------------------------------------------------------------------
  describe("mapFormToApi() - Chuyển đổi Form UI sang API Payload", () => {
    test("1.1 Chuyển đổi chuẩn xác: map đúng trường, parse tiền tệ số và loại bỏ password", () => {
      const payload = mapFormToApi(sampleValidForm);

      expect(payload.loginCode).toBe("DN001");
      expect(payload.nameVi).toBe("Công ty Cổ phần Công nghệ Alta");
      expect(payload.charterCapital).toBe(10000000000);
      expect(payload.revenue2021).toBe(50000000000);
      expect(payload.password).toBeUndefined();
      expect(payload.isActive).toBe(true);
      expect(payload.foundedDate).toBe(new Date("2010-05-15").toISOString());
    });

    test("1.2 Lọc người liên hệ: Bỏ liên hệ rỗng và lọc theo email hợp lệ", () => {
      const payload = mapFormToApi(sampleValidForm);

      // Liên hệ rỗng (không tên, không email) phải bị lọc bỏ
      expect(payload.contacts).toBeDefined();
      expect(payload.contacts?.length).toBe(2);
      expect(payload.contacts?.[0].fullName).toBe("Trần Thị Thư Ký");
      expect(payload.contacts?.[0].gender).toBe(ApiGender._1);
    });

    test("1.3 Xử lý giới tính: male -> _0, female -> _1, rỗng -> undefined", () => {
      const payload = mapFormToApi({
        ...sampleValidForm,
        leader: {
          fullName: "Lãnh Đạo Nữ",
          position: "GĐ",
          phone: "090",
          gender: "female",
          email: "nu@alta.vn",
          birthday: "",
        },
      });

      expect(payload.leader?.gender).toBe(ApiGender._1);
    });

    test("1.4 CHỐT CHẶN NGÀY THÁNG LỖI: Ngày không hợp lệ ('invalid-date') -> Không được ném RangeError sập app", () => {
      expect(() => {
        mapFormToApi({
          ...sampleValidForm,
          foundedDate: "invalid-date",
          leader: {
            ...sampleValidForm.leader,
            birthday: "not-a-real-date",
          },
        });
      }).not.toThrow();
    });

    test("1.5 CHỐT CHẶN TIỀN TỆ: Khi vốn điều lệ là chuỗi rỗng '' hoặc chữ cái -> Xử lý an toàn", () => {
      const payload = mapFormToApi({
        ...sampleValidForm,
        charterCapital: "",
        revenue2021: "abcxyz",
      });

      expect(payload.charterCapital).toBeNull();
      // Không được crash hoặc tạo ra giá trị phá hoại
      expect(payload.revenue2021 === null || typeof payload.revenue2021 === "number").toBe(true);
    });

    test("1.6 CHỐT CHẶN MẢNG NULL/UNDEFINED: contacts, markets, targetCustomers, clubs undefined -> Fallback mảng []", () => {
      const payload = mapFormToApi({
        ...sampleValidForm,
        contacts: undefined as any,
        markets: undefined as any,
        targetCustomers: undefined as any,
        clubs: undefined as any,
      });

      expect(Array.isArray(payload.contacts)).toBe(true);
      expect(Array.isArray(payload.markets)).toBe(true);
      expect(Array.isArray(payload.targetCustomers)).toBe(true);
      expect(Array.isArray(payload.clubs)).toBe(true);
    });

    test("1.7 Cắt khoảng trắng (Trim): loginCode, nameVi, headOffice có khoảng trắng thừa", () => {
      const payload = mapFormToApi({
        ...sampleValidForm,
        loginCode: "  DN001  ",
        nameVi: "  Alta Company  ",
        headOffice: "  123 Đường Số 1  ",
      });

      expect(payload.loginCode).toBe("DN001");
      expect(payload.nameVi).toBe("Alta Company");
      expect(payload.headOffice).toBe("123 Đường Số 1");
    });
  });

  // ---------------------------------------------------------------------------
  // 2. mapApiToForm
  // ---------------------------------------------------------------------------
  describe("mapApiToForm() - Chuyển đổi API Response sang Form UI", () => {
    test("2.1 Chuyển đổi chuẩn xác: map đúng các trường, format tiền tệ và ngày tháng", () => {
      const mockApi: EnterpriseCustomer = {
        loginCode: "DN001",
        cardCode: "THE_DN01",
        nameVi: "Công ty Cổ phần Công nghệ Alta",
        headOffice: "Quận 3, TP.HCM",
        phone: "02812345678",
        email: "info@alta.vn",
        charterCapital: 10000000000,
        revenue2021: 50000000000,
        foundedDate: "2010-05-15T00:00:00.000Z",
        isActive: true,
        markets: ["domestic"],
        targetCustomers: ["b2b"],
        clubs: ["Clb IT"],
        leader: {
          fullName: "Nguyễn Văn Giám Đốc",
          position: "Tổng Giám đốc",
          phone: "0909123456",
          gender: ApiGender._0,
          email: "ceo@alta.vn",
          birthday: "1980-01-01T00:00:00.000Z",
        },
        contacts: [
          {
            fullName: "Trần Thị Thư Ký",
            position: "Thư ký HĐQT",
            phone: "0909654321",
            gender: ApiGender._1,
            email: "secretary@alta.vn",
            birthday: "1990-06-15T00:00:00.000Z",
          },
          {
            fullName: "Nguyễn Văn Giám Đốc",
            email: "ceo@alta.vn", // Trùng email với leader -> phải bị lọc bỏ
          },
        ],
      };

      const form = mapApiToForm(mockApi);
      expect(form.loginCode).toBe("DN001");
      expect(form.nameVi).toBe("Công ty Cổ phần Công nghệ Alta");
      expect(form.charterCapital).toBe("10.000.000.000");
      expect(form.revenue2021).toBe("50.000.000.000");
      expect(form.foundedDate).toBe("2010-05-15");
      expect(form.leader.gender).toBe("male");
      expect(form.leader.birthday).toBe("1980-01-01");
      expect(form.contacts.length).toBe(1);
      expect(form.contacts[0].gender).toBe("female");
      expect(form.contacts[0].birthday).toBe("1990-06-15");
    });

    test("2.2 CHỐT CHẶN DỮ LIỆU RỖNG / NULL TỪ BACKEND: Backend trả object rỗng -> Form có giá trị mặc định, không văng TypeError", () => {
      const emptyApi = {} as EnterpriseCustomer;
      const form = mapApiToForm(emptyApi);

      expect(form.loginCode).toBe("");
      expect(form.nameVi).toBe("");
      expect(form.headOffice).toBe("");
      expect(form.phone).toBe("");
      expect(form.email).toBe("");
      expect(form.charterCapital).toBe("");
      expect(form.revenue2021).toBe("");
      expect(form.foundedDate).toBe("");
      expect(form.isActive).toBe(false);
      expect(form.markets).toEqual([]);
      expect(form.targetCustomers).toEqual([]);
      expect(form.clubs).toEqual([]);
      expect(form.contacts).toEqual([]);
      expect(form.leader).toEqual({
        fullName: "",
        position: "",
        phone: "",
        gender: "",
        email: "",
        birthday: "",
      });
    });

    test("2.3 ĐỘ LINH HOẠT GIỚI TÍNH: Backend trả giới tính dạng số 0, 1 hoặc enum hoặc undefined", () => {
      const baseApi: EnterpriseCustomer = {
        loginCode: "DN01",
        nameVi: "Alta",
        headOffice: "HCM",
        phone: "090",
        email: "a@a.com",
      };
      const formMale = mapApiToForm({
        ...baseApi,
        leader: { fullName: "A", email: "a@a.com", gender: 0 as any },
      });
      expect(formMale.leader.gender).toBe("male");

      const formFemale = mapApiToForm({
        ...baseApi,
        leader: { fullName: "B", email: "b@b.com", gender: 1 as any },
      });
      expect(formFemale.leader.gender).toBe("female");

      const formUnknown = mapApiToForm({
        ...baseApi,
        leader: { fullName: "C", email: "c@c.com", gender: undefined },
      });
      expect(formUnknown.leader.gender).toBe("");
    });

    test("2.4 CHỐT CHẶN TIỀN TỆ BẰNG 0: Khi vốn điều lệ bằng 0 -> Phải hiển thị '0', không được biến thành rỗng ''", () => {
      const form = mapApiToForm({
        loginCode: "DN001",
        nameVi: "Cty 0 Dong",
        headOffice: "HN",
        phone: "0123",
        email: "zero@alta.vn",
        charterCapital: 0,
        revenue2021: 0,
      });

      expect(form.charterCapital).toBe("0");
      expect(form.revenue2021).toBe("0");
    });
  });
});
