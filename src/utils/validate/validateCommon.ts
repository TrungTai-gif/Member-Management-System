import { toDateKey } from "../date";

export type Errors = Record<string, string>;

export const EMAIL_REGEX =
  /^(?=[^@]{1,64}@)[a-zA-Z0-9_%+'-]+(?:\.[a-zA-Z0-9_%+'-]+)*@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
export const PHONE_REGEX = /^(?:0|\+?84)(?:[35789]\d{8}|2\d{9})$/;
export const LOGIN_CODE_REGEX = /^(?=.*[a-zA-Z0-9])[a-zA-Z0-9_.-]+$/;

const getToday = (): string => toDateKey(new Date());

/** Giữ lại cho các component dùng làm thuộc tính max của ô chọn ngày */
export const TODAY = getToday();

const INVISIBLE_CHARS = /[\s\u200b-\u200d\u2060\ufeff]/g;

export const isBlank = (value?: string | null): boolean =>
  !value ||
  (typeof value === "string" && value.replace(INVISIBLE_CHARS, "") === "");

const isFutureDate = (value: string): boolean =>
  value.trim().slice(0, 10) > getToday();

/* ==========================================================================
   1. VALIDATE REAL-TIME (Kiểm tra từng trường ngay khi người dùng đang gõ)
   Trả về thông báo lỗi dạng string nếu không hợp lệ, hoặc undefined nếu đúng.
   ========================================================================== */

/** Kiểm tra số điện thoại Việt Nam (10 số cho di động hoặc 11 số cho máy bàn) */
export const validatePhone = (value?: string | null): string | undefined => {
  if (typeof value !== "string" || isBlank(value)) return undefined;
  const normalized = value.trim().replace(/[\s.()-]/g, "");
  if (!PHONE_REGEX.test(normalized)) {
    return "Số điện thoại Việt Nam không hợp lệ (ví dụ: 0903123456 hoặc 02838221234)";
  }
  return undefined;
};

/** Kiểm tra định dạng email */
export const validateEmail = (value?: string | null): string | undefined => {
  if (typeof value !== "string" || isBlank(value)) return undefined;
  if (!EMAIL_REGEX.test(value.trim())) {
    return "Email không đúng định dạng (ví dụ: example@gmail.com)";
  }
  return undefined;
};

/** Kiểm tra mã đăng nhập / mã đối tác (không chứa khoảng trắng hoặc ký tự đặc biệt) */
const validateLoginCode = (
  value?: string | null,
  label: string = "Mã đăng nhập",
): string | undefined => {
  if (typeof value !== "string" || isBlank(value)) return undefined;
  if (!LOGIN_CODE_REGEX.test(value)) {
    return `${label} không được chứa khoảng trắng hoặc ký tự đặc biệt`;
  }
  return undefined;
};

/** Kiểm tra mật khẩu (tối thiểu minLength ký tự, mặc định 6) */
export const validatePassword = (
  value?: string | null,
  minLength: number = 6,
): string | undefined => {
  if (typeof value !== "string" || isBlank(value)) return undefined;
  if (value.length < minLength) {
    return `Mật khẩu phải có ít nhất ${minLength} ký tự`;
  }
  return undefined;
};

/** Kiểm tra ngày không được vượt quá ngày hiện tại */
const validateDateNotFuture = (
  value?: string | null,
  label: string = "Ngày",
): string | undefined => {
  if (typeof value !== "string" || isBlank(value)) return undefined;
  if (isFutureDate(value)) {
    return `${label} không được lớn hơn ngày hiện tại`;
  }
  return undefined;
};

/**
 * Hàm validate dùng chung thông minh:
 * Tự động nhận diện trường phone (companyPhone, leaderPhone, contactPhone...),
 * email (leaderEmail, contactEmail...), loginCode, partnerCode, password,
 * birthday, dateOfBirth, foundedDate.
 */
export const validateCommonField = (
  fieldName: string,
  value: any,
): string | undefined => {
  const lower = fieldName.toLowerCase();

  // 1. Số điện thoại: phone, companyPhone, leaderPhone, contactPhone, etc.
  if (lower === "phone" || lower.endsWith("phone")) {
    return validatePhone(value);
  }

  // 2. Email: email, leaderEmail, contactEmail (bỏ qua emailRegion)
  if (
    (lower === "email" || lower.endsWith("email")) &&
    !lower.includes("region")
  ) {
    return validateEmail(value);
  }

  // 3. Mã đăng nhập / Mã đối tác
  if (fieldName === "loginCode") {
    return validateLoginCode(value, "Mã đăng nhập");
  }
  if (fieldName === "partnerCode") {
    return validateLoginCode(value, "Mã đối tác");
  }

  // 4. Mật khẩu
  if (fieldName === "password") {
    return validatePassword(value);
  }

  // 5. Ngày tháng
  if (fieldName === "birthday" || fieldName === "dateOfBirth") {
    return validateDateNotFuture(value, "Ngày sinh");
  }
  if (fieldName === "foundedDate") {
    return validateDateNotFuture(value, "Ngày thành lập");
  }

  return undefined;
};

/* ==========================================================================
   2. HÀM CHECK KHI SUBMIT FORM (Kiểm tra và ghi vào object errors)
   ========================================================================== */

export const checkRequired = (
  errors: Errors,
  key: string,
  value?: string | null,
  message: string = "Trường này là bắt buộc",
) => {
  if (isBlank(value)) errors[key] = message;
};

export const checkPhone = (
  errors: Errors,
  key: string,
  value?: string | null,
) => {
  const err = validatePhone(value);
  if (err) errors[key] = err;
};

export const checkEmail = (
  errors: Errors,
  key: string,
  value?: string | null,
) => {
  const err = validateEmail(value);
  if (err) errors[key] = err;
};

export const checkLoginCode = (
  errors: Errors,
  key: string,
  value?: string | null,
  label: string = "Mã đăng nhập",
) => {
  const err = validateLoginCode(value, label);
  if (err) errors[key] = err;
};

export const checkPassword = (
  errors: Errors,
  key: string,
  value?: string | null,
  minLength: number = 6,
) => {
  const err = validatePassword(value, minLength);
  if (err) errors[key] = err;
};

export const checkDate = (
  errors: Errors,
  key: string,
  value?: string | null,
  message: string = "Ngày không được lớn hơn ngày hiện tại",
) => {
  if (typeof value === "string" && !isBlank(value) && isFutureDate(value)) {
    errors[key] = message;
  }
};
