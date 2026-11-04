import { getPartners } from "./partners.mock";

/* ----------------------------- Ton tai? ----------------------------- */
export const partnerExists = (loginCode?: string): boolean => {
  if (!loginCode) return false;
  return getPartners().some((partner) => partner.loginCode === loginCode);
};

const seedOf = (id: string) =>
  Array.from(id).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

/* ------------------------------ Hoi phi ------------------------------ */
export type FeeStatusType = "success" | "warning";

export type FeeRecord = {
  id: string;
  year: string;
  paidDate: string;
  amount: number;
  content: string;
  recipient: string;
  status: {
    label: string;
    type: FeeStatusType;
  };
  note: string;
};

const YEARS = ["2020", "2019", "2018", "2017"];

export const YEAR_OPTIONS = [
  { label: "Tất cả", value: "all" },
  ...YEARS.map((year) => ({
    label: year,
    value: year,
  })),
];

export const getFeeRecords = (loginCode: string): FeeRecord[] => {
  const seed = seedOf(loginCode);

  return YEARS.map((year, index) => {
    const paid = (seed + index) % 5 !== 0;

    return {
      id: `${loginCode}-fee-${year}`,
      year,
      paidDate: paid ? "14/01" : "",
      amount: 50_000_000,
      content: "Đóng hội phí",
      recipient: "Người dùng 1",
      status: {
        label: paid ? "Đã đóng" : "Chưa đóng",
        type: paid ? "success" : "warning",
      },
      note: "Xem file đính kèm",
    };
  });
};
