export type PartnerType = "individual" | "company";

export type PartnerCategory = "vn" | "intl" | "";

export interface PartnerContact {
  fullName?: string;
  position?: string;
  phone?: string;
  gender?: string | boolean;
  email?: string;
}

export interface Partner {
  loginCode: string;
  cardCode: string;
  name: string;
  partnerType: PartnerType;
  category: PartnerCategory;
  isActive: boolean;
  // Chi tiết đối tác doanh nghiệp
  nameEn?: string;
  shortName?: string;
  headOffice?: string;
  transactionOffice?: string;
  taxCode?: string;
  phone?: string;
  website?: string;
  fanpage?: string;
  leaderName?: string;
  leaderPosition?: string;
  leaderPhone?: string;
  leaderGender?: string | boolean;
  leaderEmail?: string;
  contacts?: PartnerContact[];
  // Chi tiết đối tác cá nhân
  position?: string;
  unit?: string;
  industry?: string;
  field?: string;
  email?: string;
  gender?: string | boolean;
}

export type PersonalInfoValues = {
  loginCode: string;
  cardCode: string;
  fullName: string;
  position: string;
  gender: string;
  phone: string;
  email: string;
  emailRegion: string;
  organization: string;
};

export type IndustryInfoValues = {
  industry: string | string[];
  field: string | string[];
};

export type FormValues = {
  partnerType: string;
  loginCode: string;
  cardCode: string;
  companyNameVi: string;
  companyNameEn: string;
  companyNameShort: string;
  category1: string;
  headquartersAddress: string;
  branchAddress: string;
  taxCode: string;
  companyPhone: string;
  website: string;
  leaderName: string;
  leaderPosition: string;
  leaderPhone: string;
  leaderGender: string;
  leaderEmail: string;
  contactName: string;
  contactPosition: string;
  contactPhone: string;
  contactGender: string;
  contactEmail: string;
  personalInfo: PersonalInfoValues;
  industryInfo: IndustryInfoValues;
  isActive?: boolean;
};

export type ContactInfo = {
  name: string;
  position: string;
  phone: string;
  gender: string;
  email: string;
};

export type PartnerFormValues = Partner;

export interface PartnerApi {
  loginCode: string;
  partnerName: string;
  partnerType: string; // "Đối tác doanh nghiệp" | "Đối tác cá nhân"
  isInternational: boolean; // true = Quốc tế, false = Việt Nam (trong nước)
  operationalStatus: boolean; // true = Đang hoạt động, false = Ngừng hoạt động
}
