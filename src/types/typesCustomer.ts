export type FormMode = "create" | "view" | "edit";

export type Gender = "male" | "female" | "";

export type Errors = Record<string, string>;

export interface Contact {
  fullName: string;
  position: string;
  phone: string;
  gender: Gender;
  email: string;
  birthday: string; // dd/mm/yyyy, chỉ hiển thị ở mục Lãnh đạo đơn vị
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
  leader: Contact;
  contacts: Contact[];
  clubs: string[];
  // 10. Thông tin tài khoản
  isActive: boolean;
}

export interface EnterpriseCustomer extends EnterpriseFormValues {
  id: string;
}

/** Dữ liệu của form Khách hàng cá nhân (KHCN) */
export interface IndividualFormValues {
  loginCode: string;
  cardCode: string;
  fullName: string;
  position: string;
  birthday: string;
  gender: Gender;
  phone: string;
  email: string;
  unit: string;
  industry: string;
  field: string;
  isBoard: "yes" | "no";
  boardTitle: string;
  boardTerm: string;
  isActive: boolean;
}

export interface IndividualCustomer extends IndividualFormValues {
  id: string;
}
