import type {
  Contact,
  EnterpriseFormValues,
  Errors,
  FormMode,
  IndividualFormValues,
} from "../types/typesCustomer";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{9,10}$/;
const DATE_REGEX = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/;

const isBlank = (value: string) => value.trim() === "";

const checkRequired = (
  errors: Errors,
  key: string,
  value: string,
  message: string,
) => {
  if (isBlank(value)) errors[key] = message;
};

const checkEmail = (errors: Errors, key: string, value: string) => {
  if (!isBlank(value) && !EMAIL_REGEX.test(value.trim())) {
    errors[key] = "Email không hợp lệ";
  }
};

const checkPhone = (errors: Errors, key: string, value: string) => {
  if (!isBlank(value) && !PHONE_REGEX.test(value)) {
    errors[key] = "Số điện thoại không hợp lệ";
  }
};

const checkDate = (errors: Errors, key: string, value: string) => {
  if (!isBlank(value) && !DATE_REGEX.test(value)) {
    errors[key] = "Ngày không hợp lệ (dd/mm/yyyy)";
  }
};

const validateContact = (
  errors: Errors,
  prefix: string,
  contact: Contact,
  required: Array<keyof Contact>,
) => {
  const messages: Partial<Record<keyof Contact, string>> = {
    fullName: "Vui lòng nhập họ và tên",
    position: "Vui lòng nhập chức vụ",
    phone: "Vui lòng nhập số điện thoại",
    email: "Vui lòng nhập email",
  };

  required.forEach((field) => {
    const message = messages[field];
    if (message)
      checkRequired(errors, `${prefix}.${field}`, contact[field], message);
  });

  checkPhone(errors, `${prefix}.phone`, contact.phone);
  checkEmail(errors, `${prefix}.email`, contact.email);
  checkDate(errors, `${prefix}.birthday`, contact.birthday);
};

export const validateEnterprise = (values: EnterpriseFormValues): Errors => {
  const errors: Errors = {};

  checkRequired(
    errors,
    "loginCode",
    values.loginCode,
    "Vui lòng nhập mã đăng nhập",
  );
  checkRequired(
    errors,
    "nameVi",
    values.nameVi,
    "Vui lòng nhập tên doanh nghiệp",
  );
  checkRequired(
    errors,
    "headOffice",
    values.headOffice,
    "Vui lòng nhập địa chỉ trụ sở chính",
  );
  checkRequired(errors, "phone", values.phone, "Vui lòng nhập số điện thoại");
  checkRequired(errors, "email", values.email, "Vui lòng nhập email");

  checkPhone(errors, "phone", values.phone);
  checkEmail(errors, "email", values.email);
  checkDate(errors, "foundedDate", values.foundedDate);

  validateContact(errors, "leader", values.leader, ["email"]);
  values.contacts.forEach((contact, index) =>
    validateContact(errors, `contacts.${index}`, contact, [
      "fullName",
      "position",
      "phone",
    ]),
  );

  return errors;
};

export const validateIndividual = (
  values: IndividualFormValues,
  mode: FormMode = "create",
): Errors => {
  const errors: Errors = {};

  checkRequired(
    errors,
    "loginCode",
    values.loginCode,
    "Vui lòng nhập mã đăng nhập",
  );
  checkRequired(errors, "fullName", values.fullName, "Vui lòng nhập họ và tên");
  checkRequired(errors, "email", values.email, "Vui lòng nhập email");

  checkPhone(errors, "phone", values.phone);
  checkEmail(errors, "email", values.email);
  checkDate(errors, "birthday", values.birthday);

  if (mode !== "create") {
    checkRequired(
      errors,
      "birthday",
      values.birthday,
      "Vui lòng nhập ngày sinh",
    );
    checkRequired(errors, "phone", values.phone, "Vui lòng nhập số điện thoại");
  }

  if (values.isBoard === "yes") {
    checkRequired(
      errors,
      "boardTitle",
      values.boardTitle,
      "Vui lòng chọn chức danh",
    );
    checkRequired(
      errors,
      "boardTerm",
      values.boardTerm,
      "Vui lòng chọn nhiệm kỳ",
    );
  }

  return errors;
};
