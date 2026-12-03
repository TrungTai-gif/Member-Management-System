import {
  mapFormToApiPartner,
  mapApiToFormPartner,
  getEnterpriseNumber,
  getInternationalNumber,
  formatGenderForForm,
  createEmptyValues,
  createEmptyContact,
  mapPartnerToForm,
  extractAdditionalContacts,
  buildPartnerPayload,
} from "../mapperPartner";
import {
  CustomerPartner,
  IndividualPartner,
} from "../../../services/generated";
import type { Partner } from "../../../types/typesPartner";

describe("Tab 4: Đối Tác - mapperPartner.ts (Kiểm thử tìm lỗi & Biên)", () => {
  // ---------------------------------------------------------------------------
  // 1. mapFormToApiPartner
  // ---------------------------------------------------------------------------
  describe("mapFormToApiPartner() - Chuyển đổi Form UI sang API Payload", () => {
    test("1.1 Đối tác doanh nghiệp: map sang CustomerPartner với trường nameVi chuẩn OpenAPI", () => {
      const companyPartner: Partner = {
        loginCode: "DT001",
        cardCode: "THE_DT01",
        name: "Sở Thông tin và Truyền thông TP.HCM",
        partnerType: "company",
        category: "vn",
        isActive: true,
      };

      const payload = mapFormToApiPartner(companyPartner) as CustomerPartner;
      expect(payload.loginCode).toBe("DT001");
      expect(payload.nameVi).toBe("Sở Thông tin và Truyền thông TP.HCM");
      expect(payload.isInternational).toBe(false);
      expect(payload.isOperating).toBe(true);
      expect((payload as any).partnerName).toBeUndefined(); // Không được còn trường tự chế
    });

    test("1.2 Đối tác cá nhân: map sang IndividualPartner với trường fullName chuẩn OpenAPI", () => {
      const indPartner: Partner = {
        loginCode: "DT002",
        cardCode: "THE_DT02",
        name: "Ông John Smith",
        partnerType: "individual",
        category: "intl",
        isActive: false,
      };

      const payload = mapFormToApiPartner(indPartner) as IndividualPartner;
      expect(payload.loginCode).toBe("DT002");
      expect(payload.fullName).toBe("Ông John Smith");
      expect(payload.isInternational).toBe(true);
      expect(payload.isOperating).toBe(false);
      expect((payload as any).nameVi).toBeUndefined();
    });

    test("1.3 Cắt khoảng trắng (Trim): Tên đối tác và mã đăng nhập có khoảng trắng", () => {
      const partner: Partner = {
        loginCode: "  DT003  ",
        cardCode: "",
        name: "  Hiệp hội Doanh nghiệp  ",
        partnerType: "company",
        category: "vn",
        isActive: true,
      };

      const payload = mapFormToApiPartner(partner) as CustomerPartner;
      expect(payload.loginCode).toBe("DT003");
      expect(payload.nameVi).toBe("Hiệp hội Doanh nghiệp");
    });
  });

  // ---------------------------------------------------------------------------
  // 2. mapApiToFormPartner
  // ---------------------------------------------------------------------------
  describe("mapApiToFormPartner() - Chuyển đổi API Response sang Form UI", () => {
    test("2.1 Nhận diện CustomerPartner: Lấy nameVi gán vào name, partnerType = company", () => {
      const apiComp: CustomerPartner = {
        loginCode: "DT001",
        cardCode: "THE_DT01",
        nameVi: "Trung tâm Xúc tiến Thương mại",
        headOffice: "TP.HCM",
        leaderEmail: "contact@itpc.gov.vn",
        isOperating: true,
        isInternational: false,
      };

      const form = mapApiToFormPartner(apiComp);
      expect(form.loginCode).toBe("DT001");
      expect(form.name).toBe("Trung tâm Xúc tiến Thương mại");
      expect(form.partnerType).toBe("company");
      expect(form.category).toBe("vn");
      expect(form.isActive).toBe(true);
    });

    test("2.2 Nhận diện IndividualPartner: Lấy fullName gán vào name, partnerType = individual", () => {
      const apiInd: IndividualPartner = {
        loginCode: "DT002",
        cardCode: "THE_DT02",
        fullName: "Bà Nguyễn Thị Mai",
        email: "mai.nguyen@global.org",
        isOperating: false,
        isInternational: true,
      };

      const form = mapApiToFormPartner(apiInd);
      expect(form.loginCode).toBe("DT002");
      expect(form.name).toBe("Bà Nguyễn Thị Mai");
      expect(form.partnerType).toBe("individual");
      expect(form.category).toBe("intl");
      expect(form.isActive).toBe(false);
    });

    test("2.3 CHỐT CHẶN DỮ LIỆU RỖNG / NULL TỪ BACKEND: Backend trả object rỗng -> Form nhận giá trị an toàn, không văng lỗi", () => {
      const emptyApi = {} as CustomerPartner;
      const form = mapApiToFormPartner(emptyApi);

      expect(form.loginCode).toBe("");
      expect(form.name).toBe("");
      expect(form.category).toBe("vn");
      expect(form.isActive).toBe(false);
    });

    test("2.4 CHỐT CHẶN ĐỐI TÁC CÓ nameVi RỖNG: CustomerPartner có nameVi = '' -> Phải nhận diện đúng Doanh nghiệp", () => {
      const apiComp: CustomerPartner = {
        loginCode: "DT009",
        nameVi: "", // Trường rỗng
        headOffice: "HN",
        leaderEmail: "test@hn.vn",
        isOperating: true,
        isInternational: false,
      };

      const form = mapApiToFormPartner(apiComp);
      expect(form.loginCode).toBe("DT009");
      expect(form.name).toBe("");
    });
  });

  // ---------------------------------------------------------------------------
  // 3. getEnterpriseNumber & getInternationalNumber
  // ---------------------------------------------------------------------------
  describe("Bộ lọc tham số URL API (Filter Numbers)", () => {
    test("3.1 getEnterpriseNumber phân giải đúng mã số lọc", () => {
      expect(getEnterpriseNumber("company")).toBe(1);
      expect(getEnterpriseNumber("1")).toBe(1);
      expect(getEnterpriseNumber(1)).toBe(1);

      expect(getEnterpriseNumber("individual")).toBe(2);
      expect(getEnterpriseNumber("2")).toBe(2);
      expect(getEnterpriseNumber(2)).toBe(2);

      expect(getEnterpriseNumber("all")).toBe(0);
      expect(getEnterpriseNumber("0")).toBe(0);
      expect(getEnterpriseNumber()).toBe(0);
      expect(getEnterpriseNumber(undefined)).toBe(0);
    });

    test("3.2 getInternationalNumber phân giải đúng mã số lọc quốc tế", () => {
      expect(getInternationalNumber("intl")).toBe(1);
      expect(getInternationalNumber("1")).toBe(1);
      expect(getInternationalNumber(1)).toBe(1);

      expect(getInternationalNumber("vn")).toBe(2);
      expect(getInternationalNumber("2")).toBe(2);
      expect(getInternationalNumber(2)).toBe(2);

      expect(getInternationalNumber("all")).toBe(0);
      expect(getInternationalNumber("0")).toBe(0);
      expect(getInternationalNumber()).toBe(0);
      expect(getInternationalNumber(undefined)).toBe(0);
    });
  });

  describe("Hàm mapper giữa Form và Partner UI Model", () => {
    test("4.1 formatGenderForForm định dạng chính xác các kiểu dữ liệu", () => {
      expect(formatGenderForForm(true)).toBe("male");
      expect(formatGenderForForm(0)).toBe("male");
      expect(formatGenderForForm("0")).toBe("male");
      expect(formatGenderForForm("male")).toBe("male");

      expect(formatGenderForForm(false)).toBe("female");
      expect(formatGenderForForm(1)).toBe("female");
      expect(formatGenderForForm("1")).toBe("female");
      expect(formatGenderForForm("female")).toBe("female");

      expect(formatGenderForForm(undefined)).toBe("");
      expect(formatGenderForForm(null)).toBe("");
    });

    test("4.2 createEmptyValues và createEmptyContact trả về đối tượng khởi tạo hợp lệ", () => {
      const emptyVals = createEmptyValues();
      expect(emptyVals.partnerType).toBe("company");
      expect(emptyVals.loginCode).toBe("");
      expect(emptyVals.personalInfo).toBeDefined();

      const emptyContact = createEmptyContact();
      expect(emptyContact.name).toBe("");
      expect(emptyContact.phone).toBe("");
    });

    test("4.3 mapPartnerToForm và extractAdditionalContacts chuyển đổi hai chiều chính xác", () => {
      const partner: Partner = {
        loginCode: "DT001",
        cardCode: "CARD01",
        name: "Công ty ABC",
        partnerType: "company",
        category: "vn",
        isActive: true,
        headOffice: "Hà Nội",
        contacts: [
          { fullName: "Nguyễn Văn A", phone: "0901234567", gender: "male" },
          { fullName: "Trần Thị B", phone: "0912345678", gender: "female" },
        ],
      };

      const formValues = mapPartnerToForm(partner);
      expect(formValues.loginCode).toBe("DT001");
      expect(formValues.companyNameVi).toBe("Công ty ABC");
      expect(formValues.contactName).toBe("Nguyễn Văn A");

      const additional = extractAdditionalContacts(partner);
      expect(additional.length).toBe(1);
      expect(additional[0].name).toBe("Trần Thị B");

      const rebuilt = buildPartnerPayload(formValues, additional, partner);
      expect(rebuilt.loginCode).toBe("DT001");
      expect(rebuilt.name).toBe("Công ty ABC");
      expect(rebuilt.contacts?.length).toBe(2);
      expect(rebuilt.contacts?.[1].fullName).toBe("Trần Thị B");
    });

    test("4.4 Chuyển đổi loại đối tác từ Doanh nghiệp sang Cá nhân dọn sạch trường doanh nghiệp", () => {
      const partner: Partner = {
        loginCode: "DT001",
        cardCode: "CARD01",
        name: "Công ty ABC",
        partnerType: "company",
        category: "vn",
        isActive: true,
        headOffice: "Hà Nội",
        leaderEmail: "leader@abc.com",
        contacts: [{ fullName: "Nguyễn Văn A" }],
      };

      const formValues = mapPartnerToForm(partner);
      // Giả lập người dùng đổi sang loại cá nhân
      formValues.partnerType = "individual";
      formValues.personalInfo.fullName = "Nguyễn Văn A";
      formValues.personalInfo.phone = "0901234567";

      const payload = buildPartnerPayload(formValues, [], partner);
      expect(payload.partnerType).toBe("individual");
      expect(payload.name).toBe("Nguyễn Văn A");
      expect(payload.headOffice).toBe("");
      expect(payload.contacts).toEqual([]);
    });

    test("4.5 Chuyển đổi loại đối tác từ Cá nhân sang Doanh nghiệp dọn sạch trường cá nhân", () => {
      const indPartner: Partner = {
        loginCode: "DT002",
        cardCode: "CARD02",
        name: "Trần Thị B",
        partnerType: "individual",
        category: "intl",
        isActive: true,
        unit: "Viện Nghiên cứu",
        industry: "Công nghệ",
      };

      const formValues = mapPartnerToForm(indPartner);
      // Giả lập người dùng đổi sang loại doanh nghiệp
      formValues.partnerType = "company";
      formValues.companyNameVi = "Viện Công nghệ Thông tin";
      formValues.headquartersAddress = "Đà Nẵng";
      formValues.leaderEmail = "leader@it.edu.vn";

      const payload = buildPartnerPayload(formValues, [], indPartner);
      expect(payload.partnerType).toBe("company");
      expect(payload.name).toBe("Viện Công nghệ Thông tin");
      expect(payload.headOffice).toBe("Đà Nẵng");
      expect(payload.unit).toBe("");
      expect(payload.industry).toBe("");
    });
  });
});

