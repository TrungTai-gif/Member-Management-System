import {
  EnterpriseFormValues,
  Gender as FormGender,
} from "../../types/typesCustomer";
import {
  EnterpriseCustomer,
  Contact as ApiContact,
  Gender as ApiGender,
} from "../../services/generated";
import {
  formatDateForInput,
  formatMoneyInput,
  unformatMoneyInput,
} from "../formatCustomer";

export type EnterpriseBackendDto = EnterpriseCustomer;

export const mapFormToApi = (
  dataFe: EnterpriseFormValues,
): EnterpriseCustomer => {
  // Chuyển dữ liệu form doanh nghiệp sang payload API EnterpriseCustomer
  const { password, ...rest } = dataFe;
  const handleGender = (gender: FormGender): ApiGender | undefined => {
    if (gender === "male") return ApiGender._0;
    if (gender === "female") return ApiGender._1;
    return undefined;
  };
  const handleTime = (value?: string | null): string | null => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  };

  const leaderContact: ApiContact | undefined =
    dataFe.leader && (dataFe.leader.fullName || dataFe.leader.email)
      ? {
          fullName: dataFe.leader.fullName,
          email: dataFe.leader.email,
          phone: dataFe.leader.phone,
          position: dataFe.leader.position,
          birthday: handleTime(dataFe.leader.birthday),
          gender: handleGender(dataFe.leader.gender),
        }
      : undefined;

  const contactsList: ApiContact[] = (dataFe.contacts ?? [])
    .filter((contact) => contact && (contact.fullName || contact.email))
    .map((contact) => ({
      fullName: contact.fullName,
      email: contact.email,
      phone: contact.phone,
      position: contact.position,
      birthday: handleTime(contact.birthday),
      gender: handleGender(contact.gender),
    }));

  return {
    ...rest,
    loginCode: dataFe.loginCode?.trim() ?? "",
    nameVi: dataFe.nameVi?.trim() ?? "",
    headOffice: dataFe.headOffice?.trim() ?? "",
    phone: dataFe.phone?.trim() ?? "",
    email: dataFe.email?.trim() ?? "",
    charterCapital: dataFe.charterCapital
      ? Number(unformatMoneyInput(dataFe.charterCapital))
      : null,
    revenue2021: dataFe.revenue2021
      ? Number(unformatMoneyInput(dataFe.revenue2021))
      : null,
    foundedDate: handleTime(dataFe.foundedDate),
    contacts: contactsList,
    leader: leaderContact,
    markets: Array.isArray(dataFe.markets) ? dataFe.markets : [],
    targetCustomers: Array.isArray(dataFe.targetCustomers)
      ? dataFe.targetCustomers
      : [],
    clubs: Array.isArray(dataFe.clubs) ? dataFe.clubs : [],
    memberTierId: dataFe.memberTierId ?? null,
    isAffiliate: Boolean(dataFe.isAffiliate),
    isActive: Boolean(dataFe.isActive),
  };
};

export const mapApiToForm = (
  dataBe: EnterpriseCustomer,
): EnterpriseFormValues => {
  // Chuyển dữ liệu phản hồi API EnterpriseCustomer sang dữ liệu form
  const handleGender = (gender?: ApiGender | number | null): FormGender => {
    if (gender === ApiGender._0 || gender === 0) return "male";
    if (gender === ApiGender._1 || gender === 1) return "female";
    return "";
  };
  const handleTime = (value?: string | null): string => {
    return value ? formatDateForInput(value) : "";
  };
  return {
    ...dataBe,
    loginCode: dataBe.loginCode ?? "",
    cardCode: dataBe.cardCode ?? "",
    nameVi: dataBe.nameVi ?? "",
    nameEn: dataBe.nameEn ?? "",
    shortName: dataBe.shortName ?? "",
    headOffice: dataBe.headOffice ?? "",
    transactionOffice: dataBe.transactionOffice ?? "",
    taxCode: dataBe.taxCode ?? "",
    phone: dataBe.phone ?? "",
    website: dataBe.website ?? "",
    fanpage: dataBe.fanpage ?? "",
    industry: dataBe.industry ?? "",
    field: dataBe.field ?? "",
    size: dataBe.size ?? "",
    certificate: dataBe.certificate ?? "",
    award: dataBe.award ?? "",
    commendation: dataBe.commendation ?? "",
    email: dataBe.email ?? "",
    password: dataBe.password ?? "",
    memberTierId: dataBe.memberTierId ?? dataBe.memberTier?.id ?? null,
    memberTierName: dataBe.memberTier?.name ?? null,
    isAffiliate: Boolean(dataBe.isAffiliate),
    isActive: Boolean(dataBe.isActive),
    markets: Array.isArray(dataBe.markets) ? dataBe.markets : [],
    targetCustomers: Array.isArray(dataBe.targetCustomers)
      ? dataBe.targetCustomers
      : [],
    clubs: Array.isArray(dataBe.clubs) ? dataBe.clubs : [],
    charterCapital:
      dataBe.charterCapital !== null && dataBe.charterCapital !== undefined
        ? formatMoneyInput(dataBe.charterCapital)
        : "",
    revenue2021:
      dataBe.revenue2021 !== null && dataBe.revenue2021 !== undefined
        ? formatMoneyInput(dataBe.revenue2021)
        : "",
    foundedDate: handleTime(dataBe.foundedDate),
    contacts: (dataBe.contacts ?? [])
      .filter((contact) => {
        if (!contact) return false;
        if (
          dataBe.leader?.email &&
          contact.email?.toLowerCase().trim() ===
            dataBe.leader.email.toLowerCase().trim()
        ) {
          return false;
        }
        return true;
      })
      .map((contact) => ({
        fullName: contact.fullName ?? "",
        position: contact.position ?? "",
        phone: contact.phone ?? "",
        email: contact.email ?? "",
        birthday: handleTime(contact.birthday),
        gender: handleGender(contact.gender),
      })),
    leader: dataBe.leader
      ? {
          fullName: dataBe.leader.fullName ?? "",
          position: dataBe.leader.position ?? "",
          phone: dataBe.leader.phone ?? "",
          email: dataBe.leader.email ?? "",
          birthday: handleTime(dataBe.leader.birthday),
          gender: handleGender(dataBe.leader.gender),
        }
      : {
          fullName: "",
          position: "",
          phone: "",
          gender: "",
          email: "",
          birthday: "",
        },
  };
};
