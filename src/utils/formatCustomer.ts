export const formatDateForInput = (value: string): string =>
  value ? value.slice(0, 10) : "";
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
