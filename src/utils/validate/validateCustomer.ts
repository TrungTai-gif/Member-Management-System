import type {
  Contact,
  EnterpriseFormValues,
  Errors,
  FormMode,
  IndividualFormValues,
} from "../../types/typesCustomer";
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

// Re-export để đảm bảo tương thích ngược cho các component đang import từ validateCustomer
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

export const validateContact = (
  errors: Errors,
  prefix: string,
  contact: Contact,
  required: Array<keyof Contact>
) => {
  const messages: Partial<Record<keyof Contact, string>> = {
    fullName: "Vui lòng nhập họ và tên",
    position: "Vui lòng nhập chức vụ",
    phone: "Vui lòng nhập số điện thoại",
    email: "Vui lòng nhập email",
    gender: "Vui lòng chọn giới tính",
  };

  required.forEach((field) => {
    const message = messages[field];
    if (message)
      checkRequired(errors, `${prefix}.${field}`, contact[field], message);
  });

  checkPhone(errors, `${prefix}.phone`, contact.phone);
  checkEmail(errors, `${prefix}.email`, contact.email);
  checkDate(
    errors,
    `${prefix}.birthday`,
    contact.birthday,
    "Ngày sinh không được lớn hơn ngày hiện tại"
  );
};

/**
 * Validate regex cho từng trường của doanh nghiệp khi người dùng đang nhập liệu (Real-time).
 */
export const validateEnterpriseField = (
  key: keyof EnterpriseFormValues,
  value: any,
  _mode: FormMode = "create"
): string | undefined => {
  return validateCommonField(key as string, value);
};

/**
 * Validate regex cho từng trường thông tin người liên hệ (leader / contact) khi nhập liệu (Real-time).
 */
export const validateContactField = (
  field: keyof Contact,
  value: any
): string | undefined => {
  return validateCommonField(field as string, value);
};

/**
 * Validate regex cho từng trường của cá nhân khi người dùng đang nhập liệu (Real-time).
 */
export const validateIndividualField = (
  key: keyof IndividualFormValues,
  value: any,
  _mode: FormMode = "create"
): string | undefined => {
  return validateCommonField(key as string, value);
};

/**
 * Validate toàn bộ form doanh nghiệp khi submit.
 */
export const validateEnterprise = (
  values: EnterpriseFormValues,
  mode: FormMode = "create"
): Errors => {
  const errors: Errors = {};

  checkRequired(
    errors,
    "loginCode",
    values.loginCode,
    "Vui lòng nhập mã đăng nhập"
  );
  checkRequired(
    errors,
    "nameVi",
    values.nameVi,
    "Vui lòng nhập tên doanh nghiệp"
  );
  checkRequired(
    errors,
    "headOffice",
    values.headOffice,
    "Vui lòng nhập địa chỉ trụ sở chính"
  );
  checkRequired(errors, "phone", values.phone, "Vui lòng nhập số điện thoại");
  checkRequired(errors, "email", values.email, "Vui lòng nhập email");

  if (mode === "create") {
    checkRequired(
      errors,
      "password",
      values.password,
      "Vui lòng nhập mật khẩu"
    );
  }

  checkLoginCode(errors, "loginCode", values.loginCode);
  checkPhone(errors, "phone", values.phone);
  checkEmail(errors, "email", values.email);
  checkDate(
    errors,
    "foundedDate",
    values.foundedDate,
    "Ngày thành lập không được lớn hơn ngày hiện tại"
  );
  checkPassword(errors, "password", values.password, 6);

  validateContact(errors, "leader", values.leader, ["email"]);
  values.contacts.forEach((contact, index) =>
    validateContact(errors, `contacts.${index}`, contact, [
      "fullName",
      "position",
      "phone",
      "gender",
    ])
  );

  return errors;
};

/**
 * Validate form cá nhân khi submit.
 */
export const validateIndividual = (
  values: IndividualFormValues,
  mode: FormMode = "create"
): Errors => {
  const errors: Errors = {};

  checkRequired(
    errors,
    "loginCode",
    values.loginCode,
    "Vui lòng nhập mã đăng nhập"
  );
  checkRequired(errors, "fullName", values.fullName, "Vui lòng nhập họ và tên");
  checkRequired(errors, "birthday", values.birthday, "Vui lòng nhập ngày sinh");
  checkRequired(errors, "gender", values.gender, "Vui lòng chọn giới tính");
  checkRequired(errors, "phone", values.phone, "Vui lòng nhập số điện thoại");
  checkRequired(errors, "email", values.email, "Vui lòng nhập email");

  if (mode === "create") {
    checkRequired(
      errors,
      "password",
      values.password,
      "Vui lòng nhập mật khẩu"
    );
  }

  checkLoginCode(errors, "loginCode", values.loginCode);
  checkPhone(errors, "phone", values.phone);
  checkEmail(errors, "email", values.email);
  checkDate(
    errors,
    "birthday",
    values.birthday,
    "Ngày sinh không được lớn hơn ngày hiện tại"
  );
  checkPassword(errors, "password", values.password, 6);

  if (values.isBoard === "yes") {
    checkRequired(
      errors,
      "boardTitle",
      values.boardTitle,
      "Vui lòng chọn chức danh"
    );
    checkRequired(
      errors,
      "boardTerm",
      values.boardTerm,
      "Vui lòng chọn nhiệm kỳ"
    );
  }

  return errors;
};
