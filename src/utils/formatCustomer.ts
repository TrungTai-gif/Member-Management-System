/** dd/mm/yyyy: chỉ giữ số và tự chèn dấu "/". */
export const formatDateInput = (raw: string): string => {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)]
    .filter(Boolean)
    .join("/");
};

/** Chỉ giữ số, tối đa 11 ký tự. */
export const formatPhoneInput = (raw: string): string =>
  raw.replace(/\D/g, "").slice(0, 11);

/** 1000000 -> 1.000.000 */
export const formatMoneyInput = (raw: string): string =>
  raw
    .replace(/\D/g, "")
    .slice(0, 15)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Giá trị trả về của Select (string | string[]) -> string. */
export const asString = (value: string | string[]): string =>
  Array.isArray(value) ? (value[0] ?? "") : value;

/** Giá trị trả về của Select (string | string[]) -> string[]. */
export const asArray = (value: string | string[]): string[] =>
  Array.isArray(value) ? value : value ? [value] : [];
