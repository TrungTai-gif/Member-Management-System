
export type PartnerType = "individual" | "company";

export type PartnerCategory = "vn" | "intl" | "";

export interface Partner {
  id: string;
  partnerCode: string;
  cardCode: string;
  name: string;
  partnerType: PartnerType;
  category: PartnerCategory;
  isActive: boolean;
}

export type PartnerFormValues = Omit<Partner, "id">;
