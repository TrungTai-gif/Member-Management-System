import type { StatusType } from "../components/Status/Status";
import { emptyCommitteeMemberForm } from "../constants/initialValues";
import {
  committeeMemberActivityOptions,
  committeeMemberAttendanceOptions,
  committeeMemberTermOptions,
} from "../constants/options";

export {
  emptyCommitteeMemberForm,
  committeeMemberActivityOptions,
  committeeMemberAttendanceOptions,
  committeeMemberTermOptions,
};

export type MemberStatus = "active" | "inactive";

export type MemberRecord = {
  id: string;
  loginCode: string;
  name: string;
  email: string;
  organisation: string;
  position: string;
  status: MemberStatus;
};

export const memberStatusMap: Record<
  Exclude<MemberStatus, never>,
  { label: string; type: StatusType }
> = {
  active: { label: "Đang hoạt động", type: "success" },
  inactive: { label: "Ngưng hoạt động", type: "error" },
};

// Dữ liệu Ban Chấp Hành mẫu cho các module giả lập lịch sử đóng phí và tài trợ.
export const memberRecords: MemberRecord[] = [
  {
    id: "1",
    loginCode: "BCH22",
    name: "Hội PloegerNoelani",
    email: "linhnguyen@gmail.com",
    organisation: "Công ty Gravlin Sibylle",
    position: "Chính phủ điện tử, hành chính công, dịch vụ công",
    status: "active",
  },
  {
    id: "2",
    loginCode: "BCH16",
    name: "Hội CzelusniakRosana",
    email: "ngocanh@gmail.com",
    organisation: "Công ty Maifeld Penny",
    position: "Giao thông vận tải",
    status: "active",
  },
  {
    id: "3",
    loginCode: "BCH34",
    name: "Hội GodinoKynthia",
    email: "trungtan@gmail.com",
    organisation: "Công ty Auckerman Deny",
    position: "Giáo dục, đào tạo",
    status: "inactive",
  },
  {
    id: "4",
    loginCode: "BCH27",
    name: "Hội WosickRomola",
    email: "linhlan@gmail.com",
    organisation: "Công ty Riedel Caitrin",
    position: "Y tế",
    status: "active",
  },
  {
    id: "5",
    loginCode: "BCH38",
    name: "Hội SuddithFreda",
    email: "minhluong@gmail.com",
    organisation: "Công ty Montori Perla",
    position: "Du lịch",
    status: "inactive",
  },
  {
    id: "6",
    loginCode: "BCH23",
    name: "Hội DehaneyVerene",
    email: "hoanganh@gmail.com",
    organisation: "Công ty Uribazo Mommy",
    position: "Logistics",
    status: "active",
  },
];
