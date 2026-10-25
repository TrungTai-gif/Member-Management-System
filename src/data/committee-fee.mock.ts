import type { SelectOption } from "../components/Select/Select";
import type { StatusType } from "../components/Status/Status";
import { memberRecords } from "./committee.mock";

export type FeeStatus = { label: string; type: StatusType };

export type FeeRecord = {
  id: string;
  year: string;
  paidDate: string | null;
  amount: number | null;
  content: string | null;
  recipient: string | null;
  status: FeeStatus;
  note: string | null;
  attachmentUrl?: string;
};

export type MemberSummary = {
  name: string;
  email: string;
  activityStatus: FeeStatus;
  totalPaid: number;
};

export const FEE_RECORDS: FeeRecord[] = [
  { id: "fee-2022", year: "2022", paidDate: null, amount: null, content: null, recipient: null, status: { label: "Chưa hoàn thành", type: "warning" }, note: null },
  { id: "fee-2021", year: "2021", paidDate: null, amount: null, content: null, recipient: null, status: { label: "Chưa hoàn thành", type: "warning" }, note: null },
  { id: "fee-2020", year: "2020", paidDate: "14/01", amount: 50000000, content: "Hội phí năm 2020", recipient: "Người dùng 1", status: { label: "Hoàn thành", type: "success" }, note: "Xem file đính kèm" },
  { id: "fee-2019", year: "2019", paidDate: "14/01", amount: 50000000, content: "Hội phí năm 2019", recipient: "Người dùng 2", status: { label: "Hoàn thành", type: "success" }, note: "Xem file đính kèm" },
  { id: "fee-2018", year: "2018", paidDate: "14/01", amount: 50000000, content: "Hội phí năm 2018", recipient: "Người dùng 1", status: { label: "Hoàn thành", type: "success" }, note: "Xem file đính kèm" },
  { id: "fee-2017", year: "2017", paidDate: "14/01", amount: 50000000, content: "Hội phí năm 2017", recipient: "Người dùng", status: { label: "Hoàn thành", type: "success" }, note: "Xem file đính kèm" },
];

export const YEAR_OPTIONS: SelectOption[] = [
  { label: "Tất cả", value: "all" },
  ...FEE_RECORDS.map(({ year }) => ({ label: year, value: year })),
];

/* Lấy lịch sử mẫu đúng hội viên; ID lạ không nhận dữ liệu của người khác. */
export const getFeeHistoryForMember = (memberId?: string) => {
  const member = memberRecords.find((record) => record.id === memberId);

  if (!member) return [];

  const seed = memberId?.length ?? 1;

  return FEE_RECORDS.map((record, index) => ({
    ...record,
    id: `${member.id}-${record.id}`,
    amount: index < 2 ? null : 3000000 + seed * 250000,
    content: record.content ? `Hội phí ${record.year} - ${member.code}` : null,
    recipient: record.recipient ? member.organisation : null,
  }));
};

/* Tính thông tin tóm tắt từ hội viên và lịch sử tương ứng. */
export const getMemberSummaryForMember = (memberId?: string): MemberSummary | null => {
  const member = memberRecords.find((record) => record.id === memberId);

  if (!member) return null;

  const records = getFeeHistoryForMember(memberId);
  const totalPaid = records.reduce(
    (total, record) => total + (record.amount ?? 0),
    0,
  );

  return {
    name: member.name,
    email: member.email,
    activityStatus: {
      label: member.status === "active" ? "Đang hoạt động" : "Ngưng hoạt động",
      type: member.status === "active" ? "success" : "error",
    },
    totalPaid,
  };
};
