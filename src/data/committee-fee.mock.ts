import type { SelectOption } from "../components/Select/Select";
import type { StatusType } from "../components/Status/Status";
import { memberRecords } from "./committee.mock";
import { getMembershipFeeSnapshot, membershipFeeStatusLabels } from "./membership-fee.mock";
import type { MembershipFeeRecord } from "../types/typesMembershipFee";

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
  attachments?: File[];
};

export type MemberSummary = {
  name: string;
  email: string;
  activityStatus: FeeStatus;
  totalPaid: number;
  code?: string;
  loginCode?: string;
  role?: string;
  position?: string;
};

export const YEAR_OPTIONS: SelectOption[] = [
  { label: "Tất cả", value: "" },
  ...[2022, 2021, 2020, 2019, 2018, 2017].map((year) => ({ label: String(year), value: String(year) })),
];

/* Lấy lịch sử mẫu đúng hội viên; ID lạ không nhận dữ liệu của người khác. */
export const getFeeHistoryForMember = (
  memberId?: string,
  records: MembershipFeeRecord[] = getMembershipFeeSnapshot(),
): FeeRecord[] => {
  const member = memberRecords.find(
    (record) => record.id === memberId || record.loginCode === memberId
  );
  if (!memberId) return [];

  return records
    .filter(
      (record) =>
        record.customerId === memberId ||
        record.customerId === member?.id ||
        record.customerId === member?.loginCode
    )
    .sort((left, right) => right.year - left.year)
    .map((record) => ({
      id: record.id,
      year: String(record.year),
      paidDate: record.paidDate ? record.paidDate.slice(8, 10) + "/" + record.paidDate.slice(5, 7) : null,
      amount: record.amount,
      content: record.content || null,
      recipient: null,
      status: {
        label: membershipFeeStatusLabels[record.status],
        type: record.status === "completed" ? "success" : "warning",
      },
      note: record.attachments?.length ? "Xem file đính kèm" : null,
      attachments: record.attachments,
    }));
};

/* Tính thông tin tóm tắt từ hội viên và lịch sử tương ứng. */
export const getMemberSummaryForMember = (
  memberId?: string,
  feeRecords: MembershipFeeRecord[] = getMembershipFeeSnapshot(),
): MemberSummary | null => {
  const member = memberRecords.find(
    (record) => record.id === memberId || record.loginCode === memberId
  );

  if (!member) return null;

  const records = getFeeHistoryForMember(memberId, feeRecords);
  const totalPaid = records.filter((record) => record.status.type === "success").reduce(
    (total, record) => total + (record.amount ?? 0),
    0,
  );

  return {
    name: member.name,
    email: member.email,
    code: member.loginCode,
    loginCode: member.loginCode,
    role: member.position,
    position: member.position,
    activityStatus: {
      label: member.status === "active" ? "Đang hoạt động" : "Ngưng hoạt động",
      type: member.status === "active" ? "success" : "error",
    },
    totalPaid,
  };
};
