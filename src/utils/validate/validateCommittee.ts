import type { CommitteeMemberFormState } from "../../types/typesComittee";
import type { FormMode, Errors } from "../../types/typesCustomer";
import {
  EMAIL_REGEX,
  PHONE_REGEX,
  LOGIN_CODE_REGEX,
  TODAY,
  isBlank,
  checkRequired,
  checkEmail,
  checkPhone,
  checkLoginCode,
  checkDate,
  checkPassword,
  validateCommonField,
} from "./validateCommon";

// Re-export để đảm bảo tương thích ngược
export {
  EMAIL_REGEX,
  PHONE_REGEX,
  LOGIN_CODE_REGEX,
  TODAY,
  isBlank,
  checkRequired,
  checkEmail,
  checkPhone,
  checkLoginCode,
  checkDate,
  checkPassword,
  validateCommonField,
};

/**
 * Validate regex cho từng trường Ban Chấp Hành khi nhập liệu (Real-time).
 */
export const validateCommitteeField = (
  key: keyof CommitteeMemberFormState,
  value: any,
  _mode: FormMode = "create"
): string | undefined => {
  // 1. Kiểm tra các trường dùng chung (phone, email, loginCode, password, dateOfBirth)
  const commonError = validateCommonField(key as string, value);
  if (commonError) return commonError;

  // 2. Kiểm tra trường riêng của Ban Chấp Hành
  if (key === "terms" && Array.isArray(value)) {
    if (value.length === 0) {
      return "Vui lòng chọn nhiệm kỳ";
    }
  }

  return undefined;
};

/**
 * Validate toàn bộ form Ban Chấp Hành khi submit.
 */
export const validateCommittee = (
  values: CommitteeMemberFormState,
  mode: FormMode = "create"
): Errors => {
  const errors: Errors = {};

  // 1. Kiểm tra các trường bắt buộc
  checkRequired(
    errors,
    "loginCode",
    values.loginCode,
    "Vui lòng nhập mã đăng nhập"
  );
  checkRequired(errors, "fullName", values.fullName, "Vui lòng nhập họ và tên");
  checkRequired(errors, "gender", values.gender, "Vui lòng chọn giới tính");
  checkRequired(errors, "email", values.email, "Vui lòng nhập địa chỉ email");
  checkRequired(errors, "phone", values.phone, "Vui lòng nhập số điện thoại");
  checkRequired(errors, "password", values.password, "Vui lòng nhập mật khẩu");
  checkRequired(
    errors,
    "position",
    values.position,
    mode === "create" ? "Vui lòng nhập chức danh" : "Vui lòng nhập chức vụ"
  );

  if (!values.terms || values.terms.length === 0) {
    errors.terms = "Vui lòng chọn nhiệm kỳ";
  }

  // 2. Kiểm tra Regex & Ngày tháng
  checkLoginCode(errors, "loginCode", values.loginCode);
  checkPhone(errors, "phone", values.phone);
  checkEmail(errors, "email", values.email);
  checkDate(
    errors,
    "dateOfBirth",
    values.dateOfBirth,
    "Ngày sinh không được lớn hơn ngày hiện tại"
  );
  checkPassword(errors, "password", values.password, 6);

  return errors;
};
