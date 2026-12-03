const toInputDate = (year: string, month: string, day: string): string => {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  const date = new Date(Date.UTC(y, m - 1, d));
  const isRealDate =
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d;
  return isRealDate
    ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
    : "";
};

/**
 * Chuẩn hóa ngày tháng về dạng YYYY-MM-DD cho thẻ <input type="date">
 * Tự động xử lý cả 2 trường hợp:
 * - Dạng ISO String: "2026-11-03T00:00:00+00:00" -> "2026-11-03"
 * - Dạng DD/MM/YYYY: "03/11/2026"                -> "2026-11-03"
 */
// export const formatDateForInput = (value: string): string =>
//   value ? value.slice(0, 10) : "";
export const formatDateForInput = (value: string | null): string => {
  if (!value) return "";
  const trimmed = String(value).trim();
  // 1. Nếu chuỗi có dấu gạch chéo '/' (VD: "03/11/2026" hoặc "03/11/2026 00:00:00")
  if (trimmed.includes("/")) {
    // Tách lấy phần ngày trước khoảng trắng (phòng trường hợp có kèm giờ)
    const datePart = trimmed.split(" ")[0];
    // Trường hợp DD/MM/YYYY (phần tử thứ 3 là năm 4 chữ số)
    const dmy = datePart.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (dmy) return toInputDate(dmy[3], dmy[2], dmy[1]);
    // Trường hợp YYYY/MM/DD (phần tử đầu tiên là năm 4 chữ số)
    const ymd = datePart.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
    if (ymd) return toInputDate(ymd[1], ymd[2], ymd[3]);
    return "";
  }
  // 2. Nếu là chuỗi ISO chuẩn (VD: "2026-11-03T00:00:00+00:00" hoặc "2026-11-03")
  const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/);
  if (iso) return toInputDate(iso[1], iso[2], iso[3]);
  // 3. Dạng DD-MM-YYYY (VD: "03-11-2026")
  const dashDmy = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})(?:$|[T\s])/);
  if (dashDmy) return toInputDate(dashDmy[3], dashDmy[2], dashDmy[1]);
  return "";
};
/** Chỉ giữ số, tối đa 12 ký tự (số có đầu 84 của máy bàn dài 12 chữ số). */
export const formatPhoneInput = (raw: string): string =>
  (raw ?? "").replace(/\D/g, "").slice(0, 12);

/** 1000000 -> 1.000.000 */
export const formatMoneyInput = (raw: number | string): string =>
  (typeof raw === "number"
    ? Number.isFinite(raw)
      ? Math.round(Math.abs(raw)).toFixed(0)
      : ""
    : String(raw ?? "")
  )
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, 15)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** 1.000.000 -> 1000000 */
export const unformatMoneyInput = (formatted: string): number => {
  const value = Number(String(formatted ?? "").replace(/\./g, ""));
  return Number.isFinite(value) ? value : 0;
};

/** Giá trị trả về của Select (string | string[]) -> string. */
export const asString = (value: string | string[]): string =>
  Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

/** Giá trị trả về của Select (string | string[]) -> string[]. */
export const asArray = (value: string | string[]): string[] =>
  Array.isArray(value) ? [...value] : value ? [value] : [];
