import { memberRecords } from "./committee.mock";
import createId from "../utils/createId";
import type {
  MembershipFeeCustomer,
  MembershipFeePayment,
  MembershipFeeRecord,
  MembershipFeeStatus,
  MembershipFeeYear,
} from "../types/typesMembershipFee";

export const annualMembershipFee = 1_500_000;

export const membershipFeeStatusLabels: Record<MembershipFeeStatus, string> = {
  pending: "Chưa hoàn thành",
  completed: "Đã hoàn thành",
};

export const formatMembershipFeeAmount = (amount: number): string =>
  amount.toLocaleString("vi-VN");

// Dữ liệu minh họa: 100 khoản chưa đóng × 1.500.000đ = 150.000.000đ theo ảnh.
// Thời gian lọc là ngày ghi nhận khoản phải thu, không phải ngày thanh toán.
const membershipFeeRecords: MembershipFeeRecord[] = Array.from(
  { length: 120 },
  (_, index) => {
    const member = memberRecords[index % memberRecords.length];
    const year = 2022 - Math.floor(index / memberRecords.length);
    const recordedDate = `2021-10-${String(10 + index % 10).padStart(2, "0")}`;
    return {
      id: `membership-fee-${index + 1}`,
      customerId: member.id,
      customerName: member.name,
      year,
      amount: annualMembershipFee,
      status: index < 100 ? "pending" : "completed",
      recordedDate,
      paidDate: index < 100 ? undefined : recordedDate,
    };
  },
);

let state = membershipFeeRecords.map((record) => ({ ...record }));
const listeners = new Set<() => void>();

export const getMembershipFeeSnapshot = (): MembershipFeeRecord[] => state;

export const subscribeMembershipFees = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

const setMembershipFees = (records: MembershipFeeRecord[]) => {
  state = records;
  listeners.forEach((listener) => listener());
};

export const resetMembershipFees = (): void => {
  setMembershipFees(membershipFeeRecords.map((record) => ({ ...record })));
};

export const getMembershipFeeCustomers = (): MembershipFeeCustomer[] =>
  memberRecords.map((member) => ({
    id: member.id,
    name: member.name,
    code: member.loginCode,
    email: member.email,
  }));

export const getMembershipFeeYears = (records: MembershipFeeRecord[], customerId: string): MembershipFeeYear[] => {
  const years = new Map<number, MembershipFeeYear>();
  records.filter((record) => record.customerId === customerId).forEach((record) => {
    const group: MembershipFeeYear = years.get(record.year) ?? {
      year: record.year,
      amount: 0,
      status: "completed",
      pendingAmount: 0,
      pendingRecordIds: [],
    };
    group.amount += record.amount;
    if (record.status === "pending") {
      group.status = "pending";
      group.pendingAmount += record.amount;
      group.pendingRecordIds.push(record.id);
    }
    years.set(record.year, group);
  });
  return Array.from(years.values()).sort((left, right) => right.year - left.year);
};

export const getAdvanceStartYear = (records: MembershipFeeRecord[], customerId: string, paidDate: string): number =>
  Math.max(
    Number(paidDate.slice(0, 4)) || new Date().getFullYear(),
    ...records.filter((record) => record.customerId === customerId).map((record) => record.year + 1),
  );

export const isMembershipFeeDateValid = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number(value.slice(0, 4)) < 1) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export const calculateMembershipFeeTotal = (
  records: MembershipFeeRecord[], customerId: string, debtRecordIds: string[], advanceYears: number,
): number => records
  .filter((record) => record.customerId === customerId && record.status === "pending" && debtRecordIds.includes(record.id))
  .reduce((total, record) => total + record.amount, 0) + advanceYears * annualMembershipFee;

export const applyMembershipFeePayment = (records: MembershipFeeRecord[], payment: MembershipFeePayment): MembershipFeeRecord[] => {
  const customer = memberRecords.find((member) => member.id === payment.customerId);
  const startYear = getAdvanceStartYear(records, payment.customerId, payment.paidDate);
  if (
    !customer || !isMembershipFeeDateValid(payment.paidDate) ||
    !Number.isInteger(payment.advanceYears) || payment.advanceYears < 0 ||
    startYear + payment.advanceYears > 10000 ||
    payment.debtRecordIds.some((id) => !records.some((record) => record.id === id && record.customerId === payment.customerId && record.status === "pending")) ||
    calculateMembershipFeeTotal(records, payment.customerId, payment.debtRecordIds, payment.advanceYears) <= 0
  ) throw new Error("Thông tin đóng hội phí không hợp lệ. Vui lòng kiểm tra lại.");

  const details = {
    paidDate: payment.paidDate,
    content: payment.content.trim(),
    attachments: [...payment.attachments],
  };
  const paymentId = createId();
  return [
    ...records.map((record): MembershipFeeRecord => payment.debtRecordIds.includes(record.id)
      ? { ...record, ...details, status: "completed" }
      : record),
    ...Array.from({ length: payment.advanceYears }, (_, index): MembershipFeeRecord => ({
      id: `membership-payment-${paymentId}-${index}`,
      customerId: customer.id,
      customerName: customer.name,
      year: startYear + index,
      amount: annualMembershipFee,
      status: "completed",
      recordedDate: payment.paidDate,
      ...details,
    })),
  ];
};

export const addMembershipFeePayment = (payment: MembershipFeePayment): void => {
  setMembershipFees(applyMembershipFeePayment(state, payment));
};
