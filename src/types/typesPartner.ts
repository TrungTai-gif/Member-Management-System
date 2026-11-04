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
