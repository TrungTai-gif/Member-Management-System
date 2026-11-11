/** Các hàm kiểm tra dữ liệu dùng chung */
import { validateEmail } from "./validateCommon";

/** Kiểm tra email hợp lệ */
export const isValidEmail = (email: string): boolean => !validateEmail(email);

/**
 * Lỗi của 1 ô "Thêm email khác":
 * - Không tick → không kiểm tra, không lỗi
 * - Tick nhưng để trống → "Vui lòng nhập email"
 * - Tick và sai định dạng → "Email không hợp lệ"
 */
export const getExtraEmailError = (
  e: { value: string; checked: boolean },
  isValid: (email: string) => boolean = isValidEmail,
): string | undefined => {
  if (!e.checked) return undefined;
  if (!e.value.trim()) return "Vui lòng nhập email";
  if (!isValid(e.value)) return "Email không hợp lệ";
  return undefined;
};

/** Lỗi đầu tiên trong danh sách email khác (undefined nếu hợp lệ hết) */
export const validateExtraEmails = (
  emails: { value: string; checked: boolean }[],
  isValid: (email: string) => boolean = isValidEmail,
): string | undefined =>
  emails.map((e) => getExtraEmailError(e, isValid)).find(Boolean);
