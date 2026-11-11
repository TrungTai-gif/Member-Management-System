export type PartnerType = "individual" | "company";

export type PartnerCategory = "vn" | "intl" | "";

export interface Partner {
  loginCode: string;
  cardCode: string;
  name: string;
  partnerType: PartnerType;
  category: PartnerCategory;
  isActive: boolean;
}

export type PartnerFormValues = Partner;

export interface PartnerApi {
  loginCode: string;
  partnerName: string;
  partnerType: string; // "Đối tác doanh nghiệp" | "Đối tác cá nhân"
  isInternational: boolean; // true = Quốc tế, false = Việt Nam (trong nước)
  operationalStatus: boolean; // true = Đang hoạt động, false = Ngừng hoạt động
}
