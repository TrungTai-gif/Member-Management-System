import { getCustomersState } from "./customers.mock";

export type CustomerType = "enterprise" | "individual";

/* ----------------------------- Tồn tại? ----------------------------- */
export const customerExists = (type: CustomerType, id?: string): boolean => {
  if (!id) return false;
  const state = getCustomersState();
  const list = type === "enterprise" ? state.enterprises : state.individuals;
  return list.some((item) => item.id === id);
};

const seedOf = (id: string) =>
  Array.from(id).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);

/* ------------------------------ Tài trợ ------------------------------ */
export type SponsorRecord = {
  id: string;
  date: string; // ISO yyyy-MM-dd
  content: string;
  product: string;
  unit: string;
  quantity: number;
  amount: number;
  recipient: string;
  note: string;
};

const PRODUCTS = [
  { product: "Hiện kim", unit: "VNĐ", quantity: 1 },
  { product: "Khẩu trang", unit: "Hộp", quantity: 136 },
  { product: "Gạo", unit: "Kg", quantity: 150 },
];

export const getSponsorRecords = (id: string): SponsorRecord[] => {
  const seed = seedOf(id);
  return Array.from({ length: 6 }, (_, i) => {
    const n = seed + i;
    return {
      id: `${id}-sp-${i + 1}`,
      date: `2022-01-${String(14 + (n % 10)).padStart(2, "0")}`,
      content: "Ủng hộ ABC...",
      ...PRODUCTS[n % PRODUCTS.length],
      amount: (10 + (n % 9)) * 1_000_000,
      recipient: `Người dùng ${(n % 3) + 1}`,
      note: "Xem file đính kèm",
    };
  });
};

/* ------------------------------ Hội phí ------------------------------ */
export type FeeStatusType = "success" | "warning";

export type FeeRecord = {
  id: string;
  year: string;
  paidDate: string; // dd/MM, rỗng nếu chưa đóng
  amount: number;
  content: string;
  recipient: string;
  status: { label: string; type: FeeStatusType };
  note: string;
};

const YEARS = ["2020", "2019", "2018", "2017"];

export const YEAR_OPTIONS = [
  { label: "Tất cả", value: "all" },
  ...YEARS.map((y) => ({ label: y, value: y })),
];

export const getFeeRecords = (id: string): FeeRecord[] => {
  const seed = seedOf(id);
  return YEARS.map((year, i) => {
    const paid = (seed + i) % 5 !== 0;
    return {
      id: `${id}-fee-${year}`,
      year,
      paidDate: paid ? "14/01" : "",
      amount: 50_000_000,
      content: `Hội phí năm ${year}`,
      recipient: `Người dùng ${((seed + i) % 2) + 1}`,
      status: paid
        ? { label: "Hoàn thành", type: "success" }
        : { label: "Chưa đóng", type: "warning" },
      note: paid ? "Xem file đính kèm" : "",
    };
  });
};
