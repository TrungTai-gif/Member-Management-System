
import { getPartners } from "./partners.mock";

/* ----------------------------- Ton tai? ----------------------------- */
export const partnerExists = (id?: string): boolean => {
  if (!id) return false;
  return getPartners().some((partner) => partner.id === id);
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

export const getFeeRecords = (id: string): FeeRecord[] => {
  const seed = seedOf(id);

  return YEARS.map((year, index) => {
    const paid = (seed + index) % 5 !== 0;

    return {
      id: `${id}-fee-${year}`,
      year,
      paidDate: paid ? "14/01" : "",
      amount: 50_000_000,
      content: `Hội phí năm ${year}`,
      recipient: `Người dùng ${((seed + index) % 2) + 1}`,
      status: paid
        ? { label: "Hoàn thành", type: "success" }
        : { label: "Chưa đóng", type: "warning" },
      note: paid ? "Xem file đính kèm" : "",
    };
  });
};
