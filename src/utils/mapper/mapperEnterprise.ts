import { EnterpriseFormValues, Gender } from "../../types/typesCustomer";
import {
  formatDateForInput,
  formatMoneyInput,
  unformatMoneyInput,
} from "../formatCustomer";

export type EnterpriseContactBackendDto = {
  fullName?: string | null;
  position?: string | null;
  phone?: string | null;
  gender?: number | string | null;
  email?: string | null;
  birthday?: string | null;
};

export type EnterpriseBackendDto = {
  loginCode?: string | null;
  cardCode?: string | null;
  nameVi?: string | null;
  nameEn?: string | null;
  shortName?: string | null;
  headOffice?: string | null;
  transactionOffice?: string | null;
  taxCode?: string | null;
  phone?: string | null;
  website?: string | null;
  fanpage?: string | null;
  industry?: string | null;
  field?: string | null;
  size?: string | null;
  certificate?: string | null;
  award?: string | null;
  commendation?: string | null;
  email?: string | null;
  password?: string | null;
  isActive?: boolean | null;
  markets?: string[] | null;
  targetCustomers?: string[] | null;
  clubs?: string[] | null;
  charterCapital?: number | string | null;
  revenue2021?: number | string | null;
  foundedDate?: string | null;
  contacts?: EnterpriseContactBackendDto[] | null;
  leader?: EnterpriseContactBackendDto | null;
};

// Chuyển dữ liệu form doanh nghiệp sang payload gửi API.
export const mapFormToApi = (dataFe: EnterpriseFormValues) => {
  const { password, ...rest } = dataFe;
  const handleGender = (gender: Gender): number | null => {
    if (!gender) return null;
    if (gender === "male") return 0;
    if (gender === "female") return 1;
    return null;
  };
  const handleTime = (value?: string | null) => {
    return value ? new Date(value).toISOString() : null;
  };
  return {
    ...rest,
    charterCapital: dataFe.charterCapital
      ? unformatMoneyInput(dataFe.charterCapital)
      : null,
    revenue2021: dataFe.revenue2021
      ? unformatMoneyInput(dataFe.revenue2021)
      : null,
    foundedDate: handleTime(dataFe.foundedDate),
    contacts: (dataFe.contacts ?? [])
      .filter((contact) => contact && (contact.fullName || contact.email))
      .map((contact) => {
        return {
          ...contact,
          birthday: handleTime(contact.birthday),
          gender: handleGender(contact.gender),
        };
      }),
    leader:
      dataFe.leader && (dataFe.leader.fullName || dataFe.leader.email)
        ? {
            ...dataFe.leader,
            birthday: handleTime(dataFe.leader.birthday),
            gender: handleGender(dataFe.leader.gender),
          }
        : null,
  };
};

// Chuyển dữ liệu phản hồi API doanh nghiệp sang dữ liệu form.
export const mapApiToForm = (dataBe: EnterpriseBackendDto): EnterpriseFormValues => {
  const handleGender = (gender?: number | string | null): Gender => {
    if (gender === null || gender === undefined) return "";
    if (gender === 0 || gender === "0" || gender === "male") return "male";
    if (gender === 1 || gender === "1" || gender === "female") return "female";
    return "";
  };
  const handleTime = (value?: string | null): string => {
    return value !== null && value !== undefined
      ? formatDateForInput(value)
      : "";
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
      .map((contact) => {
        return {
          fullName: contact.fullName ?? "",
          position: contact.position ?? "",
          phone: contact.phone ?? "",
          email: contact.email ?? "",
          birthday: handleTime(contact.birthday),
          gender: handleGender(contact.gender),
        };
      }),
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
