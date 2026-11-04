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
  password: string;
  organisationName: string;
  organisationRole: string;
  position: string;
  terms: string[];
  attendanceRight: string;
  activityStatus: string;
  avatar: string;
};
export type CommitteeApi = {
  // --- Thông tin cá nhân cơ bản ---
  loginCode: string;
  cardCode: string | null;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string; // ISO 8601 date string (ví dụ: "1990-01-01T00:00:00+00:00")
  gender: boolean; // true: Nam, false: Nữ
  password: string; // Chuỗi hash MD5

  // --- Thông tin Ban Chấp Hành ---
  position: string | null; // Chức danh (ví dụ: "Ủy viên BCH")
  period: string | null; // Nhiệm kỳ (ví dụ: "NK 1, NK 2")
  memberType: number; // Loại nhóm BCH (1, 2, 3...)
  activityStatus: string | null;
  operationStatus: boolean; // true: Đang hoạt động, false: Ngừng hoạt động

  // --- Thông tin Đơn vị / Cơ quan ---
  organisationName: string | null; // Tên đơn vị
  organisationRole: string | null; // Chức vụ tại đơn vị

  // --- Ảnh đại diện ---
  avatar: string | null; // Dữ liệu base64 thô của ảnh
  avatarUrl: string | null; // Data URL hoàn chỉnh ("data:image/jpeg;base64,...")
  avatarImage: null; // Luôn null trong response JSON (chỉ dùng khi upload form-data)

  // --- Các trường thông tin doanh nghiệp (thường null nếu là cá nhân) ---
  memberAddress: string | null;
  major: string | null;
  market: string | null;
  objectiveCustomer: string | null;
  enterPriseCapacity: string | null;
  webSite: string | null;
  taxCode: string | null;
  establishedDate: string | null; // ISO date string
  enterpriseCapital: number | null; // Số tiền vốn
  certificate: string | null;
  prize: string | null;
  awardedSheet: string | null;
  club: string | null;

  // --- Thông tin người lãnh đạo đơn vị ---
  leaderName: string | null;
  leaderBirthDate: string | null;
  leaderPosition: string | null;
  leaderPhoneNumber: string | null;
  leaderGender: boolean | null;
  leaderEmail: string | null;

  // --- Thông tin người liên hệ kết nối ---
  responseForConnectionName: string | null;
  responseForConnectionPosition: string | null;
  responseForConnectionNumber: string | null;
  responseForConnectionGender: boolean | null;
  responseForConnectionEmail: string | null;

  // --- Quan hệ liên kết ---
  member: any | null;
};
