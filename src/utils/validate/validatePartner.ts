import type {
  ContactInfo,
  FormValues,
  PersonalInfoValues,
} from "../../types/typesPartner";
import type { Errors } from "./validateCommon";
import {
  checkRequired,
  checkLoginCode,
  checkPhone,
  checkEmail,
} from "./validateCommon";

const VALID_CATEGORIES = ["vn", "intl"];

/**
 * Validate toàn bộ form Đối tác khi submit.
 */
export const validatePartner = (
  values: FormValues,
  additionalContacts: ContactInfo[] | null = [],
): Errors => {
  const errors: Errors = {};
  const isIndividual = values.partnerType === "individual";
  const personal: Partial<PersonalInfoValues> = values.personalInfo ?? {};

  if (isIndividual) {
    checkRequired(
      errors,
      "personalInfo.loginCode",
      personal.loginCode,
      "Vui lòng nhập Mã đối tác",
    );
    checkRequired(
      errors,
      "personalInfo.fullName",
      personal.fullName,
      "Vui lòng nhập Họ và tên",
    );
    checkRequired(
      errors,
      "personalInfo.gender",
      personal.gender,
      "Vui lòng chọn giới tính",
    );
    checkRequired(
      errors,
      "personalInfo.email",
      personal.email,
      "Vui lòng nhập Email",
    );

    checkLoginCode(
      errors,
      "personalInfo.loginCode",
      personal.loginCode,
      "Mã đối tác",
    );
    checkPhone(errors, "personalInfo.phone", personal.phone);
    checkEmail(errors, "personalInfo.email", personal.email);
  } else {
    checkRequired(
      errors,
      "loginCode",
      values.loginCode,
      "Vui lòng nhập Mã đăng nhập",
    );

    checkRequired(
      errors,
      "companyNameVi",
      values.companyNameVi,
      "Vui lòng nhập Tên doanh nghiệp (Tiếng Việt)",
    );

    checkRequired(
      errors,
      "headquartersAddress",
      values.headquartersAddress,
      "Vui lòng nhập Địa chỉ trụ sở chính",
    );

    checkRequired(
      errors,
      "leaderEmail",
      values.leaderEmail,
      "Vui lòng nhập Email người đại diện",
    );
    checkRequired(
      errors,
      "contactGender",
      values.contactGender,
      "Vui lòng chọn giới tính",
    );
    checkRequired(
      errors,
      "contactEmail",
      values.contactEmail,
      "Vui lòng nhập Email liên hệ trực tiếp",
    );

    if (!values.category1 || !VALID_CATEGORIES.includes(values.category1)) {
      errors.category1 = "Vui lòng nhập Phân loại";
    }

    checkLoginCode(errors, "loginCode", values.loginCode, "Mã đăng nhập");
    checkPhone(errors, "companyPhone", values.companyPhone);
    checkPhone(errors, "leaderPhone", values.leaderPhone);
    checkEmail(errors, "leaderEmail", values.leaderEmail);
    checkPhone(errors, "contactPhone", values.contactPhone);
    checkEmail(errors, "contactEmail", values.contactEmail);

    (additionalContacts ?? []).forEach((contact, index) => {
      checkPhone(errors, `additionalContacts.${index}.phone`, contact.phone);
      checkEmail(errors, `additionalContacts.${index}.email`, contact.email);
    });
  }

  return errors;
};
