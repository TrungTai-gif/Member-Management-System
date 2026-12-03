import { isBlank, validateCommonField } from "./validateCommon";

/** Validate các trường của form Thông báo theo quy tắc dùng chung. */
export const validateNotificationField = (
  fieldName: string,
  value: unknown,
): string | undefined => validateCommonField(fieldName, value);

/** Kiểm tra email người nhận ngoài danh sách. */
export const isValidNotificationEmail = (email: string): boolean =>
  typeof email === "string" &&
  !isBlank(email) &&
  !validateNotificationField("email", email);
