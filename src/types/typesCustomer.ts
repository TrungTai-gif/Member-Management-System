export type FormMode = "create" | "view" | "edit";

export type Gender = "male" | "female" | "";

export const genderOptions = [
  { label: "Nam", value: "male" },
  { label: "Nữ", value: "female" },
];

export type Errors = Record<string, string>;

export interface Contact {
  fullName: string;
  position: string;
  phone: string;
  gender: Gender;
  email: string;
  birthday: string;
}

/** Dữ liệu của form Khách hàng doanh nghiệp (KHDN) */
export interface EnterpriseFormValues {
  // 1. Thông tin doanh nghiệp
  loginCode: string;
  cardCode: string;
  nameVi: string;
  nameEn: string;
  shortName: string;
  headOffice: string;
  transactionOffice: string;
  taxCode: string;
  phone: string;
  website: string;
  fanpage: string;
  foundedDate: string;
  charterCapital: string;
  revenue2021: string;
  email: string;
  password?: string;
  // 2 - 5
  industry: string;
  field: string;
  markets: string[];
  targetCustomers: string[];
  size: string;
  // 6. Chứng chỉ và giải thưởng
  certificate: string;
  award: string;
  commendation: string;
  // 7, 8, 9
  leaderEmail?: string | null;
  leader: Contact;
  contacts: Contact[];
  clubs: string[];
  // 10. Thông tin tài khoản & Hạng hội viên
  memberTierId?: number | null;
  memberTierName?: string | null;
  isAffiliate?: boolean;
  isActive: boolean;
}

export type EnterpriseCustomer = EnterpriseFormValues;

/** Dữ liệu của form Khách hàng cá nhân (KHCN) */
export interface IndividualFormState {
  loginCode: string;
  cardCode: string;
  fullName: string;
  position: string;
  birthday: string;
  gender: Gender;
  phone: string;
  email: string;
  password?: string;
  unit: string;
  industry: string;
  field: string;
  isBoard: "yes" | "no";
  boardTitle: string;
  boardTerm: string;
  isActive: boolean;
}
