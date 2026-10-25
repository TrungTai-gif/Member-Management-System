import type { StatusType } from "../components/Status/Status";
import defaultAvatar from "../assets/images/committee-member-avatar.png";

export type MemberStatus = "active" | "inactive";

export type MemberRecord = {
  id: string;
  code: string;
  name: string;
  email: string;
  organisation: string;
  position: string;
  status: MemberStatus;
};

export const memberStatusOptions = [
  "Tất cả",
  "Đang hoạt động",
  "Ngưng hoạt động",
];

export const memberStatusMap: Record<
  Exclude<MemberStatus, never>,
  { label: string; type: StatusType }
> = {
  active: { label: "Đang hoạt động", type: "success" },
  inactive: { label: "Ngưng hoạt động", type: "error" },
};

const figmaMembers: MemberRecord[] = [
  {
    id: "1",
    code: "BCH22",
    name: "Hội PloegerNoelani",
    email: "linhnguyen@gmail.com",
    organisation: "Công ty Gravlin Sibylle",
    position: "Chính phủ điện tử, hành chính công, dịch vụ công",
    status: "active",
  },
  {
    id: "2",
    code: "BCH16",
    name: "Hội CzelusniakRosana",
    email: "ngocanh@gmail.com",
    organisation: "Công ty Maifeld Penny",
    position: "Giao thông vận tải",
    status: "active",
  },
  {
    id: "3",
    code: "BCH34",
    name: "Hội GodinoKynthia",
    email: "trungtan@gmail.com",
    organisation: "Công ty Auckerman Deny",
    position: "Giáo dục, đào tạo",
    status: "inactive",
  },
  {
    id: "4",
    code: "BCH27",
    name: "Hội WosickRomola",
    email: "linhlan@gmail.com",
    organisation: "Công ty Riedel Caitrin",
    position: "Y tế",
    status: "active",
  },
  {
    id: "5",
    code: "BCH38",
    name: "Hội SuddithFreda",
    email: "minhluong@gmail.com",
    organisation: "Công ty Montori Perla",
    position: "Du lịch",
    status: "inactive",
  },
  {
    id: "6",
    code: "BCH23",
    name: "Hội DehaneyVerene",
    email: "hoanganh@gmail.com",
    organisation: "Công ty Uribazo Mommy",
    position: "Logistics",
    status: "active",
  },
];

/* API chưa có: dùng số lượng mẫu vừa đủ để kiểm tra phân trang. */
export const memberRecords: MemberRecord[] = Array.from(
  { length: 55 },
  (_, index) => {
    const source = figmaMembers[index % figmaMembers.length];
    const pageIndex = Math.floor(index / figmaMembers.length);

    if (index < figmaMembers.length) return source;

    return {
      ...source,
      id: `${source.id}-${pageIndex + 1}`,
      code: `BCH${String(index + 1).padStart(2, "0")}`,
    };
  },
);


export type CommitteeMemberFormState = {
  loginCode: string;
  cardCode: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string;
  organisationName: string;
  organisationRole: string;
  position: string;
  terms: string[];
  attendanceRight: string;
  loginInfo: string;
  activityStatus: string;
  avatar: string;
};

// Nhiệm kỳ mẫu để kiểm tra chọn nhiều và cuộn dropdown khi chưa có API.
export const committeeMemberTermOptions = Array.from(
  { length: 12 },
  (_, index) => ({ label: `NK ${index + 1}`, value: `NK ${index + 1}` }),
);

export const committeeMemberGenderOptions = [
  { label: "Nam", value: "male" },
  { label: "Nữ", value: "female" },
];

export const committeeMemberAttendanceOptions = [
  { label: "Có", value: "yes" },
  { label: "Không", value: "no" },
];

export const committeeMemberActivityOptions = [
  { label: "Đang hoạt động", value: "active" },
  { label: "Ngưng hoạt động", value: "inactive" },
];

export const emptyCommitteeMemberForm: CommitteeMemberFormState = {
  loginCode: "",
  cardCode: "",
  fullName: "",
  dateOfBirth: "",
  gender: "",
  phone: "",
  email: "",
  organisationName: "",
  organisationRole: "",
  position: "",
  terms: [],
  attendanceRight: "",
  loginInfo: "",
  activityStatus: "",
  avatar: "",
};

type MemberDetails = Pick<CommitteeMemberFormState,
  "cardCode" | "dateOfBirth" | "gender" | "phone" | "organisationRole" |
  "terms" | "attendanceRight" | "loginInfo" | "avatar"
>;

const memberDetails: Record<string, MemberDetails> = {
  "1": {
    cardCode: "1234567890",
    dateOfBirth: "20/10/1995",
    gender: "female",
    phone: "098662630",
    organisationRole: "Chủ tịch",
    terms: ["NK 1", "NK 2"],
    attendanceRight: "no",
    loginInfo: "BCH22",
    avatar: defaultAvatar,
  },
  "2": {
    cardCode: "9876543210",
    dateOfBirth: "05/03/1988",
    gender: "male",
    phone: "0903123456",
    organisationRole: "Phó chủ tịch",
    terms: ["NK 1"],
    attendanceRight: "yes",
    loginInfo: "BCH16",
    avatar: "",
  },
};

/* Chỉ lưu những trường không có trong danh sách để tránh hai bản tên/email. */
const toDetails = (values: CommitteeMemberFormState): MemberDetails => ({
  cardCode: values.cardCode,
  dateOfBirth: values.dateOfBirth,
  gender: values.gender,
  phone: values.phone,
  organisationRole: values.organisationRole,
  terms: [...values.terms],
  attendanceRight: values.attendanceRight,
  loginInfo: values.loginInfo,
  avatar: values.avatar,
});

/* Lấy form từ cùng bản ghi đang hiển thị trên danh sách. */
export const getCommitteeMember = (id?: string): CommitteeMemberFormState | undefined => {
  const record = memberRecords.find((item) => item.id === id);
  if (!record) return undefined;

  const details = memberDetails[record.id];
  return {
    ...emptyCommitteeMemberForm,
    ...details,
    loginCode: record.code,
    fullName: record.name,
    email: record.email,
    organisationName: record.organisation,
    position: record.position,
    activityStatus: record.status,
    loginInfo: details?.loginInfo ?? record.code,
    terms: [...(details?.terms ?? ["NK 1"])],
  };
};

/* Thêm hội viên vào danh sách và lưu các trường chi tiết không có ở bảng. */
export const addCommitteeMember = (values: CommitteeMemberFormState): string => {
  const id = `created-${Date.now()}-${memberRecords.length}`;
  memberRecords.push({
    id,
    code: values.loginCode,
    name: values.fullName,
    email: values.email,
    organisation: values.organisationName,
    position: values.position,
    status: values.activityStatus === "inactive" ? "inactive" : "active",
  });
  memberDetails[id] = toDetails(values);
  return id;
};

/* Cập nhật các trường chung và chi tiết của cùng một ID. */
export const updateCommitteeMember = (id: string, values: CommitteeMemberFormState): boolean => {
  const index = memberRecords.findIndex((item) => item.id === id);
  if (index < 0) return false;

  memberRecords[index] = {
    id,
    code: values.loginCode,
    name: values.fullName,
    email: values.email,
    organisation: values.organisationName,
    position: values.position,
    status: values.activityStatus === "inactive" ? "inactive" : "active",
  };
  memberDetails[id] = toDetails(values);
  return true;
};

/* Thay danh sách khi người dùng nhập CSV; chi tiết chỉ tồn tại cho ID còn lại. */
export const replaceCommitteeMembers = (records: MemberRecord[]): void => {
  memberRecords.splice(0, memberRecords.length, ...records);
};

/* Xóa các ID đang lọc khỏi cùng nguồn dữ liệu mà các trang chi tiết dùng. */
export const removeCommitteeMembers = (ids: Set<string>): void => {
  for (let index = memberRecords.length - 1; index >= 0; index -= 1) {
    if (ids.has(memberRecords[index].id)) memberRecords.splice(index, 1);
  }
};
