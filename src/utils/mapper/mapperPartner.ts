import {
  Partner,
  PartnerCategory,
  PartnerType,
  FormValues,
  ContactInfo,
} from "../../types/typesPartner";
import {
  CustomerPartner,
  IndividualPartner,
  Gender as ApiGender,
} from "../../services/generated";

export type PartnerApiDto = CustomerPartner | IndividualPartner;

export const mapFormToApiPartner = (
  dataFe: Partner,
): CustomerPartner | IndividualPartner => {
  // Chuyển dữ liệu form đối tác sang payload API CustomerPartner hoặc IndividualPartner
  const isCompany = dataFe.partnerType === "company";
  if (isCompany) {
    return {
      loginCode: dataFe.loginCode?.trim() ?? "",
      cardCode: dataFe.cardCode?.trim() ?? "",
      nameVi: (dataFe.name || (dataFe as any).companyNameVi)?.trim() ?? "",
      nameEn: dataFe.nameEn?.trim() || null,
      shortName: dataFe.shortName?.trim() || null,
      headOffice: dataFe.headOffice?.trim() || "",
      transactionOffice: dataFe.transactionOffice?.trim() || null,
      taxCode: dataFe.taxCode?.trim() || null,
      phone: dataFe.phone?.trim() || null,
      website: dataFe.website?.trim() || null,
      fanpage: dataFe.fanpage?.trim() || null,
      leaderEmail: dataFe.leaderEmail?.trim() || "",
      leaderName: dataFe.leaderName?.trim() || null,
      leaderPhone: dataFe.leaderPhone?.trim() || null,
      leaderPosition: dataFe.leaderPosition?.trim() || null,
      leaderGender:
        dataFe.leaderGender !== undefined
          ? typeof dataFe.leaderGender === "boolean"
            ? dataFe.leaderGender
            : dataFe.leaderGender === "male" || dataFe.leaderGender === "true"
          : null,
      isInternational: dataFe.category === "intl",
      isOperating: Boolean(dataFe.isActive),
      contacts: (dataFe.contacts || []).map((c) => ({
        fullName: c.fullName || null,
        position: c.position || null,
        phone: c.phone || null,
        gender:
          c.gender === true || c.gender === "male"
            ? ApiGender._0
            : c.gender === false || c.gender === "female"
              ? ApiGender._1
              : undefined,
        email: c.email || "",
      })),
    };
  }
  return {
    loginCode: dataFe.loginCode?.trim() ?? "",
    cardCode: dataFe.cardCode?.trim() ?? "",
    fullName: (dataFe.name || (dataFe as any).fullName)?.trim() ?? "",
    position: dataFe.position?.trim() || null,
    phone: dataFe.phone?.trim() || null,
    email: dataFe.email?.trim() || "",
    unit: dataFe.unit?.trim() || null,
    industry: dataFe.industry?.trim() || null,
    field: dataFe.field?.trim() || null,
    isInternational: dataFe.category === "intl",
    isOperating: Boolean(dataFe.isActive),
  };
};

export const mapApiToFormPartner = (dataBe: PartnerApiDto): Partner => {
  // Chuyển dữ liệu phản hồi API CustomerPartner hoặc IndividualPartner sang dữ liệu form
  const raw = dataBe as any;
  let isCompany = false;
  if (
    raw.partnerType === "company" ||
    raw.partnerType === "Đối tác doanh nghiệp"
  ) {
    isCompany = true;
  } else if (
    raw.partnerType === "individual" ||
    raw.partnerType === "Đối tác cá nhân"
  ) {
    isCompany = false;
  } else if (raw.nameVi && !raw.fullName) {
    isCompany = true;
  } else if (raw.fullName && !raw.nameVi) {
    isCompany = false;
  } else {
    isCompany = Boolean(raw.nameVi || raw.headOffice || raw.leaderEmail);
  }
  const name =
    (isCompany ? raw.nameVi : raw.fullName) ||
    raw.nameVi ||
    raw.fullName ||
    raw.partnerName ||
    raw.name ||
    "";
  const partnerType: PartnerType = isCompany ? "company" : "individual";
  const category = raw.isInternational ? "intl" : "vn";
  const isActive = Boolean(
    raw.isOperating !== undefined
      ? raw.isOperating
      : raw.operationalStatus !== undefined
        ? raw.operationalStatus
        : raw.isActive,
  );

  return {
    loginCode: raw.loginCode ?? "",
    cardCode: raw.cardCode ?? "",
    name: name ?? "",
    partnerType,
    category,
    isActive,
    nameEn: raw.nameEn ?? "",
    shortName: raw.shortName ?? "",
    headOffice: raw.headOffice ?? "",
    transactionOffice: raw.transactionOffice ?? "",
    taxCode: raw.taxCode ?? "",
    phone: raw.phone ?? "",
    website: raw.website ?? "",
    fanpage: raw.fanpage ?? "",
    leaderEmail: raw.leaderEmail ?? "",
    leaderName: raw.leaderName ?? "",
    leaderPhone: raw.leaderPhone ?? "",
    leaderPosition: raw.leaderPosition ?? "",
    leaderGender: raw.leaderGender,
    contacts: raw.contacts ?? [],
    position: raw.position ?? "",
    unit: raw.unit ?? "",
    industry: raw.industry ?? "",
    field: raw.field ?? "",
    email: raw.email ?? "",
    gender: raw.gender ?? (raw.leaderGender ? "male" : "female"),
  };
};

export const getEnterpriseNumber = (type?: number | string): number => {
  // Chuyển loại đối tác sang mã số lọc API (1: doanh nghiệp, 2: cá nhân, 0: tất cả)
  if (typeof type === "number") return type;
  if (type === "company" || type === "1") return 1;
  if (type === "individual" || type === "2") return 2;
  return 0;
};

export const getInternationalNumber = (category?: number | string): number => {
  // Chuyển phân loại đối tác sang mã số lọc API (1: quốc tế, 2: Việt Nam, 0: tất cả)
  if (typeof category === "number") return category;
  if (category === "intl" || category === "1") return 1;
  if (category === "vn" || category === "2") return 2;
  return 0;
};

export const createEmptyContact = (): ContactInfo => {
  // Tạo đối tượng thông tin người liên hệ mặc định rỗng.
  return {
    name: "",
    position: "",
    phone: "",
    gender: "",
    email: "",
  };
};

export const createEmptyValues = (): FormValues => {
  // Tạo giá trị form đối tác mặc định rỗng.
  return {
    partnerType: "company",
    loginCode: "",
    cardCode: "",
    companyNameVi: "",
    companyNameEn: "",
    companyNameShort: "",
    category1: "",
    headquartersAddress: "",
    branchAddress: "",
    taxCode: "",
    companyPhone: "",
    website: "",
    leaderName: "",
    leaderPosition: "",
    leaderPhone: "",
    leaderGender: "",
    leaderEmail: "",
    contactName: "",
    contactPosition: "",
    contactPhone: "",
    contactGender: "",
    contactEmail: "",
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
    industryInfo: {
      industry: "",
      field: "",
    },
    isActive: true,
  };
};

export const formatGenderForForm = (g?: unknown): string => {
  // Định dạng giá trị giới tính sang dạng chuỗi form.
  if (g === true || g === 0 || String(g) === "0" || g === "male") return "male";
  if (g === false || g === 1 || String(g) === "1" || g === "female")
    return "female";
  return "";
};

export const mapPartnerToForm = (partner: Partner): FormValues => {
  // Chuyển đổi dữ liệu đối tác sang FormValues cho form.
  const values = createEmptyValues();

  values.partnerType = partner.partnerType;
  values.loginCode = partner.loginCode;
  values.cardCode = partner.cardCode || "";
  values.companyNameVi = partner.name;
  values.category1 = partner.category;

  // Chi tiết đối tác Doanh nghiệp
  values.companyNameEn = partner.nameEn || "";
  values.companyNameShort = partner.shortName || "";
  values.headquartersAddress = partner.headOffice || "";
  values.branchAddress = partner.transactionOffice || "";
  values.taxCode = partner.taxCode || "";
  values.companyPhone = partner.phone || "";
  values.website = partner.website || "";
  values.leaderName = partner.leaderName || "";
  values.leaderPosition = partner.leaderPosition || "";
  values.leaderPhone = partner.leaderPhone || "";
  values.leaderGender =
    formatGenderForForm(partner.leaderGender) ||
    formatGenderForForm(partner.gender);
  values.leaderEmail = partner.leaderEmail || partner.email || "";

  // Người phụ trách liên hệ đầu tiên
  const firstContact = partner.contacts?.[0];
  if (firstContact) {
    values.contactName = firstContact.fullName || "";
    values.contactPosition = firstContact.position || "";
    values.contactPhone = firstContact.phone || "";
    values.contactGender = formatGenderForForm(firstContact.gender);
    values.contactEmail = firstContact.email || "";
  }

  // Chi tiết đối tác Cá nhân
  values.personalInfo = {
    loginCode: partner.loginCode,
    cardCode: partner.cardCode || "",
    fullName: partner.name,
    position: partner.position || partner.leaderPosition || "",
    gender:
      formatGenderForForm(partner.gender) ||
      formatGenderForForm(partner.leaderGender),
    phone: partner.phone || "",
    email: partner.email || "",
    emailRegion: partner.category || "vn",
    organization: partner.unit || "",
  };

  values.industryInfo = {
    industry: partner.industry || "",
    field: partner.field || "",
  };

  values.isActive = partner.isActive;

  return values;
};

export const extractAdditionalContacts = (partner: Partner): ContactInfo[] => {
  // Tách danh sách người phụ trách bổ sung từ dữ liệu đối tác.
  if (!partner.contacts || partner.contacts.length <= 1) return [];
  return partner.contacts.slice(1).map((c) => ({
    name: c.fullName || "",
    position: c.position || "",
    phone: c.phone || "",
    gender: formatGenderForForm(c.gender),
    email: c.email || "",
  }));
};

export const buildPartnerPayload = (
  values: FormValues,
  additionalContacts: ContactInfo[] = [],
  existingPartner?: Partner | null,
): Partner => {
  // Chuyển đổi dữ liệu form và danh sách liên hệ sang model Partner đầy đủ.
  const isIndividual = values.partnerType === "individual";
  const code = isIndividual ? values.personalInfo.loginCode : values.loginCode;
  const name = isIndividual
    ? values.personalInfo.fullName
    : values.companyNameVi;
  const category = isIndividual
    ? values.personalInfo.emailRegion || values.category1 || "vn"
    : values.category1 || values.personalInfo.emailRegion || "vn";
  const cardCode = isIndividual
    ? values.personalInfo.cardCode
    : values.cardCode;

  const contactsList = isIndividual
    ? []
    : [
        ...(values.contactName || values.contactEmail
          ? [
              {
                fullName: values.contactName,
                position: values.contactPosition,
                phone: values.contactPhone,
                gender: values.contactGender,
                email: values.contactEmail,
              },
            ]
          : []),
        ...additionalContacts.map((c) => ({
          fullName: c.name,
          position: c.position,
          phone: c.phone,
          gender: c.gender,
          email: c.email,
        })),
      ];

  return {
    loginCode: code.trim(),
    cardCode: cardCode.trim(),
    name: name.trim(),
    partnerType: (isIndividual ? "individual" : "company") as PartnerType,
    category: (category as PartnerCategory) || "vn",
    isActive: values.isActive ?? existingPartner?.isActive ?? true,
    // Chi tiết doanh nghiệp (làm sạch nếu là cá nhân)
    nameEn: isIndividual ? "" : values.companyNameEn,
    shortName: isIndividual ? "" : values.companyNameShort,
    headOffice: isIndividual ? "" : values.headquartersAddress,
    transactionOffice: isIndividual ? "" : values.branchAddress,
    taxCode: isIndividual ? "" : values.taxCode,
    phone: isIndividual ? values.personalInfo.phone : values.companyPhone,
    website: isIndividual ? "" : values.website,
    leaderName: isIndividual ? "" : values.leaderName,
    leaderPosition: isIndividual ? "" : values.leaderPosition,
    leaderPhone: isIndividual ? "" : values.leaderPhone,
    leaderGender: isIndividual ? "" : values.leaderGender,
    leaderEmail: isIndividual ? "" : values.leaderEmail,
    contacts: contactsList,
    // Chi tiết cá nhân (làm sạch nếu là doanh nghiệp)
    position: isIndividual ? values.personalInfo.position : "",
    gender: isIndividual ? values.personalInfo.gender : "",
    email: isIndividual
      ? values.personalInfo.email?.trim() || existingPartner?.email || ""
      : values.leaderEmail,
    unit: isIndividual ? values.personalInfo.organization : "",
    industry: isIndividual
      ? Array.isArray(values.industryInfo.industry)
        ? values.industryInfo.industry.join(", ")
        : values.industryInfo.industry
      : "",
    field: isIndividual
      ? Array.isArray(values.industryInfo.field)
        ? values.industryInfo.field.join(", ")
        : values.industryInfo.field
      : "",
  };
};
