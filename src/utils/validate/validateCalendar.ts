/** Các hàm kiểm tra dữ liệu dùng chung */
import { EMAIL_REGEX } from "./validateCommon";

/** Kiểm tra email hợp lệ */
export const isValidEmail = (email: string): boolean =>
  EMAIL_REGEX.test(email.trim());
