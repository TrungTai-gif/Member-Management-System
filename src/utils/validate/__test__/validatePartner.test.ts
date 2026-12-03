import type { ContactInfo, FormValues } from "../../../types/typesPartner";
import { validatePartner } from "../validatePartner";

const makeCompany = (overrides: Partial<FormValues> = {}): FormValues => ({
  partnerType: "company",
  loginCode: "DT001",
  cardCode: "",
  companyNameVi: "Công ty đối tác ABC",
  companyNameEn: "",
  companyNameShort: "",
  category1: "vn",
  headquartersAddress: "1 Lê Lợi, Quận 1",
  branchAddress: "",
  taxCode: "",
  companyPhone: "02838221234",
  website: "",
  leaderName: "Nguyễn Văn A",
  leaderPosition: "Giám đốc",
  leaderPhone: "0903123456",
  leaderGender: "male",
  leaderEmail: "leader@abc.vn",
  contactName: "Trần Thị B",
  contactPosition: "Trợ lý",
  contactPhone: "0912345678",
  contactGender: "female",
  contactEmail: "contact@abc.vn",
  personalInfo: {
    loginCode: "",
    cardCode: "",
    fullName: "",
    position: "",
    gender: "",
    phone: "",
    email: "",
    emailRegion: "",
    organization: "",
  },
  industryInfo: { industry: "", field: "" },
  isActive: true,
  ...overrides,
});

const makeIndividual = (
  personal: Partial<FormValues["personalInfo"]> = {},
  overrides: Partial<FormValues> = {},
): FormValues =>
  makeCompany({
    partnerType: "individual",
    loginCode: "",
    companyNameVi: "",
    headquartersAddress: "",
    category1: "",
    companyPhone: "",
    leaderPhone: "",
    leaderGender: "",
    leaderEmail: "",
    contactPhone: "",
    contactGender: "",
    contactEmail: "",
    personalInfo: {
      loginCode: "CN001",
      cardCode: "",
      fullName: "Lê Văn C",
      position: "",
      gender: "male",
      phone: "0903123456",
      email: "c@gmail.com",
      emailRegion: "",
      organization: "",
      ...personal,
    },
    ...overrides,
  });

const makeExtra = (overrides: Partial<ContactInfo> = {}): ContactInfo => ({
  name: "Phạm D",
  position: "Nhân viên",
  phone: "0903123456",
  gender: "male",
  email: "d@abc.vn",
  ...overrides,
});

describe("validatePartner.ts", () => {
  describe("1. Đối tác doanh nghiệp (partnerType = company)", () => {
    test("1.1 form hợp lệ không có lỗi", () => {
      expect(validatePartner(makeCompany())).toEqual({});
    });

    test("1.2 các trường bắt buộc để trống báo đúng thông báo", () => {
      const errors = validatePartner(
        makeCompany({
          loginCode: "",
          companyNameVi: "",
          headquartersAddress: "",
          leaderEmail: "",
          contactGender: "",
          contactEmail: "",
          category1: "",
        }),
      );
      expect(errors).toEqual({
        loginCode: "Vui lòng nhập Mã đăng nhập",
        companyNameVi: "Vui lòng nhập Tên doanh nghiệp (Tiếng Việt)",
        headquartersAddress: "Vui lòng nhập Địa chỉ trụ sở chính",
        leaderEmail: "Vui lòng nhập Email người đại diện",
        contactGender: "Vui lòng chọn giới tính",
        contactEmail: "Vui lòng nhập Email liên hệ trực tiếp",
        category1: "Vui lòng nhập Phân loại",
      });
    });

    test("1.3 trường chỉ có khoảng trắng bị coi là chưa nhập", () => {
      const errors = validatePartner(
        makeCompany({
          loginCode: "  ",
          companyNameVi: " ",
          headquartersAddress: "\t",
          leaderEmail: "  ",
          contactGender: " ",
          contactEmail: " ",
        }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        [
          "companyNameVi",
          "contactEmail",
          "contactGender",
          "headquartersAddress",
          "leaderEmail",
          "loginCode",
        ].sort(),
      );
    });

    test("1.4 thông báo bắt buộc của email người đại diện và email liên hệ phải khác nhau để người dùng biết ô nào thiếu", () => {
      const errors = validatePartner(
        makeCompany({ leaderEmail: "", contactEmail: "" }),
      );
      expect(errors.leaderEmail).not.toBe(errors.contactEmail);
    });

    test("1.5 mã đăng nhập sai định dạng báo lỗi với nhãn 'Mã đăng nhập'", () => {
      expect(validatePartner(makeCompany({ loginCode: "DT 001" }))).toEqual({
        loginCode:
          "Mã đăng nhập không được chứa khoảng trắng hoặc ký tự đặc biệt",
      });
    });

    test.each(["companyPhone", "leaderPhone", "contactPhone"] as const)(
      "1.6.%# %s sai định dạng báo lỗi",
      (key) => {
        const errors = validatePartner(makeCompany({ [key]: "123" }));
        expect(Object.keys(errors)).toEqual([key]);
        expect(errors[key]).toContain("Số điện thoại");
      },
    );

    test.each(["companyPhone", "leaderPhone", "contactPhone"] as const)(
      "1.7.%# %s để trống không báo lỗi",
      (key) => {
        expect(validatePartner(makeCompany({ [key]: "" }))).toEqual({});
      },
    );

    test.each(["leaderEmail", "contactEmail"] as const)(
      "1.8.%# %s sai định dạng báo lỗi",
      (key) => {
        const errors = validatePartner(makeCompany({ [key]: "abc" }));
        expect(Object.keys(errors)).toEqual([key]);
        expect(errors[key]).toContain("Email");
      },
    );

    describe("phân loại (category1)", () => {
      test.each(["vn", "intl"])("1.9.%# '%s' hợp lệ", (value) => {
        expect(validatePartner(makeCompany({ category1: value }))).toEqual({});
      });

      test.each(["", "abc", "VN", "Intl", " vn", "vn "])(
        "1.10.%# giá trị '%s' không hợp lệ",
        (value) => {
          expect(
            validatePartner(makeCompany({ category1: value })).category1,
          ).toBe("Vui lòng nhập Phân loại");
        },
      );

      test("1.11 category1 là undefined báo lỗi, không văng exception", () => {
        expect(() =>
          validatePartner(makeCompany({ category1: undefined as any })),
        ).not.toThrow();
      });
    });

    test("1.12 các trường không bắt buộc để trống không báo lỗi", () => {
      expect(
        validatePartner(
          makeCompany({
            cardCode: "",
            companyNameEn: "",
            companyNameShort: "",
            branchAddress: "",
            taxCode: "",
            website: "",
            leaderName: "",
            leaderPosition: "",
            contactName: "",
            contactPosition: "",
            leaderGender: "",
          }),
        ),
      ).toEqual({});
    });

    test("1.13 dữ liệu cá nhân bỏ trống không sinh lỗi khi là đối tác doanh nghiệp", () => {
      const errors = validatePartner(makeCompany());
      expect(
        Object.keys(errors).filter((k) => k.startsWith("personalInfo")),
      ).toEqual([]);
    });

    test("1.14 lỗi bắt buộc không đi kèm lỗi định dạng trên cùng một trường", () => {
      expect(
        validatePartner(makeCompany({ leaderEmail: "" })).leaderEmail,
      ).toBe("Vui lòng nhập Email người đại diện");
    });

    test("1.15 nhiều lỗi cùng lúc được báo đồng thời", () => {
      const errors = validatePartner(
        makeCompany({ loginCode: "", companyPhone: "1", contactEmail: "x" }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        ["companyPhone", "contactEmail", "loginCode"].sort(),
      );
    });
  });

  describe("2. Đối tác cá nhân (partnerType = individual)", () => {
    test("2.1 form hợp lệ không có lỗi", () => {
      expect(validatePartner(makeIndividual())).toEqual({});
    });

    test("2.2 các trường bắt buộc để trống báo đúng thông báo", () => {
      const errors = validatePartner(
        makeIndividual({ loginCode: "", fullName: "", gender: "", email: "" }),
      );
      expect(errors).toEqual({
        "personalInfo.loginCode": "Vui lòng nhập Mã đối tác",
        "personalInfo.fullName": "Vui lòng nhập Họ và tên",
        "personalInfo.gender": "Vui lòng chọn giới tính",
        "personalInfo.email": "Vui lòng nhập Email",
      });
    });

    test("2.3 trường chỉ có khoảng trắng bị coi là chưa nhập", () => {
      const errors = validatePartner(
        makeIndividual({
          loginCode: " ",
          fullName: "  ",
          gender: " ",
          email: "\t",
        }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        [
          "personalInfo.email",
          "personalInfo.fullName",
          "personalInfo.gender",
          "personalInfo.loginCode",
        ].sort(),
      );
    });

    test("2.4 mã đối tác sai định dạng báo lỗi với nhãn 'Mã đối tác'", () => {
      expect(validatePartner(makeIndividual({ loginCode: "CN 001" }))).toEqual({
        "personalInfo.loginCode":
          "Mã đối tác không được chứa khoảng trắng hoặc ký tự đặc biệt",
      });
    });

    test("2.5 số điện thoại sai định dạng báo lỗi, để trống thì hợp lệ", () => {
      const bad = validatePartner(makeIndividual({ phone: "123" }));
      expect(bad["personalInfo.phone"]).toContain("Số điện thoại");
      expect(validatePartner(makeIndividual({ phone: "" }))).toEqual({});
    });

    test("2.6 email sai định dạng báo lỗi", () => {
      const errors = validatePartner(makeIndividual({ email: "abc" }));
      expect(errors["personalInfo.email"]).toContain("Email");
    });

    test("2.7 các trường không bắt buộc để trống không báo lỗi", () => {
      expect(
        validatePartner(
          makeIndividual({ cardCode: "", position: "", organization: "" }),
        ),
      ).toEqual({});
    });

    test("2.8 dữ liệu doanh nghiệp bỏ trống không sinh lỗi khi là đối tác cá nhân", () => {
      const errors = validatePartner(makeIndividual());
      expect(
        Object.keys(errors).filter((k) => !k.startsWith("personalInfo")),
      ).toEqual([]);
    });

    test("2.9 danh sách liên hệ bổ sung không được kiểm tra với đối tác cá nhân", () => {
      expect(
        validatePartner(makeIndividual(), [
          makeExtra({ phone: "1", email: "x" }),
        ]),
      ).toEqual({});
    });

    test("2.10 personalInfo bị thiếu (undefined) không làm hàm văng exception", () => {
      expect(() =>
        validatePartner(makeIndividual({}, { personalInfo: undefined as any })),
      ).not.toThrow();
    });
  });

  describe("3. Danh sách liên hệ bổ sung (additionalContacts)", () => {
    test("3.1 mặc định là danh sách rỗng", () => {
      expect(validatePartner(makeCompany())).toEqual({});
    });

    test("3.2 liên hệ hợp lệ không có lỗi", () => {
      expect(
        validatePartner(makeCompany(), [makeExtra(), makeExtra()]),
      ).toEqual({});
    });

    test("3.3 phone và email sai báo lỗi với key theo chỉ số", () => {
      const errors = validatePartner(makeCompany(), [
        makeExtra(),
        makeExtra({ phone: "123", email: "abc" }),
      ]);
      expect(Object.keys(errors).sort()).toEqual(
        ["additionalContacts.1.email", "additionalContacts.1.phone"].sort(),
      );
    });

    test("3.4 phone và email để trống không báo lỗi", () => {
      expect(
        validatePartner(makeCompany(), [makeExtra({ phone: "", email: "" })]),
      ).toEqual({});
    });

    test("3.5 truyền null thay cho danh sách không làm hàm văng exception", () => {
      expect(() => validatePartner(makeCompany(), null as any)).not.toThrow();
    });
  });

  describe("4. Tính chất chung", () => {
    test("4.1 không làm thay đổi dữ liệu truyền vào", () => {
      const values = makeCompany({ loginCode: "", companyNameVi: "" });
      const extras = [makeExtra({ phone: "1" })];
      const snapshotValues = JSON.parse(JSON.stringify(values));
      const snapshotExtras = JSON.parse(JSON.stringify(extras));
      validatePartner(values, extras);
      expect(values).toEqual(snapshotValues);
      expect(extras).toEqual(snapshotExtras);
    });

    test("4.2 hai lần gọi liên tiếp không ảnh hưởng lẫn nhau", () => {
      validatePartner(makeCompany({ loginCode: "" }));
      expect(validatePartner(makeCompany())).toEqual({});
    });
  });
});
