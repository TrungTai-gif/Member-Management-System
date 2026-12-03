/** Các hàm kiểm tra dữ liệu dùng chung */
import { isBlank, validateEmail } from "./validateCommon";

/** Kiểm tra email hợp lệ */
export const isValidEmail = (email: string): boolean =>
  typeof email === "string" && !isBlank(email) && !validateEmail(email);

/** Lỗi của ô "Thêm email khác"*/
export const getExtraEmailError = (
  e: { value: string; checked: boolean },
  isValid: (email: string) => boolean = isValidEmail,
): string | undefined => {
  if (!e.checked) return undefined;
  const value = typeof e.value === "string" ? e.value : "";
  if (isBlank(value)) return "Vui lòng nhập email";
  if (!isValid(value)) return "Email không hợp lệ";
  return undefined;
};

/** Lỗi đầu tiên trong danh sách email khác (undefined nếu hợp lệ hết) */
export const validateExtraEmails = (
  emails: { value: string; checked: boolean }[],
  isValid: (email: string) => boolean = isValidEmail,
): string | undefined =>
  (emails ?? []).map((e) => getExtraEmailError(e, isValid)).find(Boolean);
