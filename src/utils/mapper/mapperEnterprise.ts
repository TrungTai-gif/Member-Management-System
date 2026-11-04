import { EnterpriseFormValues, Gender } from "../../types/typesCustomer";
import {
  formatDateForInput,
  formatMoneyInput,
  unformatMoneyInput,
} from "../formatCustomer";

export const mapFormToApi = (dataFe: EnterpriseFormValues) => {
  const handleGender = (gender: Gender): number | null => {
    if (!gender) return null;
    if (gender === "male") return 0;
    if (gender === "female") return 1;
    return null;
  };
  const hanldeTime = (value?: string | null) => {
    return value ? new Date(value).toISOString() : null;
  };
  return {
    ...dataFe,
    charterCapital: dataFe.charterCapital
      ? unformatMoneyInput(dataFe.charterCapital)
      : null,
    revenue2021: dataFe.revenue2021
      ? unformatMoneyInput(dataFe.revenue2021)
      : null,
    foundedDate: hanldeTime(dataFe.foundedDate),
    contacts: (dataFe.contacts ?? [])
      .filter((contact) => contact && (contact.fullName || contact.email))
      .map((contact) => {
        return {
          ...contact,
          birthday: hanldeTime(contact.birthday),
          gender: handleGender(contact.gender),
        };
      }),
    leader:
      dataFe.leader && (dataFe.leader.fullName || dataFe.leader.email)
        ? {
            ...dataFe.leader,
            birthday: hanldeTime(dataFe.leader.birthday),
            gender: handleGender(dataFe.leader.gender),
          }
        : null,
  };
};

export const mapApiToForm = (dataBe: any): EnterpriseFormValues => {
  const handleGender = (gender: any): string => {
    if (gender === null || gender === undefined) return "";
    if (gender === 0) return "male";
    if (gender === 1) return "female";
    return "";
  };
  const hanldeTime = (value: string | null): string => {
    return value !== null && value !== undefined ? formatDateForInput(value) : "";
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
    foundedDate: hanldeTime(dataBe.foundedDate),
    contacts: (dataBe.contacts ?? [])
      .filter((contact: any) => contact !== null && contact !== undefined)
      .map((contact: any) => {
        return {
          ...contact,
          birthday: hanldeTime(contact.birthday),
          gender: handleGender(contact.gender),
        };
      }),
    leader: dataBe.leader
      ? {
          ...dataBe.leader,
          birthday: hanldeTime(dataBe.leader.birthday),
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
