import type {
  Contact,
  EnterpriseFormValues,
  IndividualFormState,
} from "../types/typesCustomer";
import type { CommitteeMemberFormState } from "../types/typesCommittee";
import type { ClubValues } from "../types/typesClub";

// Tạo thông tin liên hệ mặc định cho form.
export const emptyContact = (): Contact => ({
  fullName: "",
  position: "",
  phone: "",
  gender: "",
  email: "",
  birthday: "",
});

// Tạo dữ liệu khách hàng doanh nghiệp mặc định cho form thêm mới.
export const emptyEnterprise = (): EnterpriseFormValues => ({
  loginCode: "",
  cardCode: "",
  nameVi: "",
  nameEn: "",
  shortName: "",
  headOffice: "",
  transactionOffice: "",
  taxCode: "",
  phone: "",
  website: "",
  fanpage: "",
  foundedDate: "",
  charterCapital: "",
  revenue2021: "",
  email: "",
  password: "",
  industry: "",
  field: "",
  markets: [],
  targetCustomers: [],
  size: "",
  certificate: "",
  award: "",
  commendation: "",
  leader: emptyContact(),
  contacts: [emptyContact()],
  clubs: [],
  isActive: true,
});

// Tạo dữ liệu khách hàng cá nhân mặc định cho form thêm mới.
export const emptyIndividual = (): IndividualFormState => ({
  loginCode: "",
  cardCode: "",
  fullName: "",
  position: "",
  birthday: "",
  gender: "",
  phone: "",
  email: "",
  password: "",
  unit: "",
  industry: "",
  field: "",
  isBoard: "yes",
  boardTitle: "",
  boardTerm: "",
  isActive: true,
});

// Dữ liệu Ban Chấp Hành mặc định cho form thêm mới.
export const emptyCommitteeMemberForm: CommitteeMemberFormState = {
  loginCode: "",
  cardCode: "",
  fullName: "",
  dateOfBirth: "",
  gender: "",
  phone: "",
  email: "",
  password: "",
  organisationName: "",
  organisationRole: "",
  position: "",
  terms: [],
  attendanceRight: "no",
  activityStatus: "active",
  avatar: "",
};

// Tạo dữ liệu câu lạc bộ mặc định cho form thêm mới.
export const emptyClub = (): ClubValues => ({
  code: "",
  nameVi: "",
  nameEn: "",
  shortName: "",
  address: "",
  taxCode: "",
  phone: "",
  email: "",
  website: "",
  fanpage: "",
  foundedDate: "",
  decision: "",
  industry: "",
  field: "",
  market: "",
  contacts: [emptyContact()],
  isActive: true,
});

