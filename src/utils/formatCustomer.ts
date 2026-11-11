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
    const parts = datePart.split("/");
    if (parts.length === 3) {
      // Trường hợp DD/MM/YYYY (phần tử thứ 3 là năm 4 chữ số)
      if (parts[2].length === 4) {
        const [day, month, year] = parts;
        return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
      }
      // Trường hợp YYYY/MM/DD (phần tử đầu tiên là năm 4 chữ số)
      if (parts[0].length === 4) {
        const [year, month, day] = parts;
        return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
      }
    }
  }
  // 2. Nếu là chuỗi ISO chuẩn (VD: "2026-11-03T00:00:00+00:00" hoặc "2026-11-03")
  return trimmed.slice(0, 10);
};
/** Chỉ giữ số, tối đa 11 ký tự. */
export const formatPhoneInput = (raw: string): string =>
  raw.replace(/\D/g, "").slice(0, 11);

/** 1000000 -> 1.000.000 */
export const formatMoneyInput = (raw: number | string): string =>
  String(raw)
    .replace(/\D/g, "")
    .slice(0, 15)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** 1.000.000 -> 1000000 */
export const unformatMoneyInput = (formatted: string): number =>
  Number(formatted.replace(/\./g, ""));

/** Giá trị trả về của Select (string | string[]) -> string. */
export const asString = (value: string | string[]): string =>
  Array.isArray(value) ? value[0] ?? "" : value;

/** Giá trị trả về của Select (string | string[]) -> string[]. */
export const asArray = (value: string | string[]): string[] =>
  Array.isArray(value) ? value : value ? [value] : [];
