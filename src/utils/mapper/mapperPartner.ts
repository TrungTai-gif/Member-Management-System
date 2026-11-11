import { Partner } from "../../types/typesPartner";

export type PartnerBackendDto = {
  loginCode?: string | null;
  cardCode?: string | null;
  partnerName?: string | null;
  name?: string | null;
  partnerType?: string | null;
  isInternational?: boolean | null;
  operationalStatus?: boolean | null;
  isActive?: boolean | null;
};

// Chuyển dữ liệu form đối tác sang payload gửi API.
export const mapFormToApiPartner = (dataFe: Partner) => {
  return {
    loginCode: dataFe.loginCode?.trim() ?? "",
    partnerName: dataFe.name?.trim() ?? "",
    partnerType:
      dataFe.partnerType === "individual"
        ? "Đối tác cá nhân"
        : "Đối tác doanh nghiệp",
    isInternational: dataFe.category === "intl",
    operationalStatus: Boolean(dataFe.isActive),
  };
};

// Chuyển dữ liệu phản hồi API đối tác sang dữ liệu form.
export const mapApiToFormPartner = (dataBe: PartnerBackendDto): Partner => {
  const handlePartnerType = (type?: string | null): "individual" | "company" => {
    if (type === "individual" || type === "Đối tác cá nhân") return "individual";
    return "company";
  };
  const handleCategory = (isIntl?: boolean | null): "vn" | "intl" => {
    return isIntl === true ? "intl" : "vn";
  };
  return {
    loginCode: dataBe.loginCode ?? "",
    cardCode: dataBe.cardCode ?? "",
    name: dataBe.partnerName ?? dataBe.name ?? "",
    partnerType: handlePartnerType(dataBe.partnerType),
    category: handleCategory(dataBe.isInternational),
    isActive: Boolean(dataBe.operationalStatus ?? dataBe.isActive),
  };
};

// Chuyển loại đối tác sang mã số gửi API (1: doanh nghiệp, 2: cá nhân, 0: tất cả).
export const getEnterpriseNumber = (type?: number | string): number => {
  if (typeof type === "number") return type;
  if (type === "company" || type === "1") return 1;
  if (type === "individual" || type === "2") return 2;
  return 0;
};

// Chuyển phân loại đối tác sang mã số gửi API (1: quốc tế, 2: Việt Nam, 0: tất cả).
export const getInternationalNumber = (category?: number | string): number => {
  if (typeof category === "number") return category;
  if (category === "intl" || category === "1") return 1;
  if (category === "vn" || category === "2") return 2;
  return 0;
};

