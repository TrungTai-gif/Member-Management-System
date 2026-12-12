export const committeeMemberGenderOptions = [
  { label: "Nam", value: "male" },
  { label: "Nữ", value: "female" },
];

export type CommitteeMemberFormState = {
  loginCode: string;
  cardCode: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string;
  password?: string;
  organisationName: string;
  organisationRole: string;
  position: string;
  terms: string[];
  activityStatus: string;
  avatar: string;
  canCheckIn?: boolean;
  sourceMemberLoginCode?: string | null;
};

export type CommitteeApi = {
  // 4 trường bắt buộc
  loginCode: string;
  fullName: string;
  email: string;
  phone: string;
  // Các trường Backend C# chuyển sang dạng mặc định khi không truyền
  dateOfBirth?: string | null; // ISO string, "0001-01-01T07:00:00+07:00" hoặc null
  gender?: boolean; //false
  operationStatus?: boolean; //false
  canCheckIn?: boolean; //false
  incumbency?: string | null; //chuỗi rỗng ""
  // Các trường Backend giữ nguyên null khi không truyền
  cardCode?: string | null;
  organisationName?: string | null;
  organisationRole?: string | null;
  leaderPosition?: string | null;
  leaderGender?: boolean | null;
  avatarUrl?: string | null;
  avatarImage?: File | null;
  password?: string | null;
  sourceMemberLoginCode?: string | null;
};
