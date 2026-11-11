import type { ContactInfo } from "../../pages/Contact/ContactEdit";
import type { Errors } from "./validateCommon";
import {
  checkRequired,
  checkPhone,
  checkEmail,
  validatePhone,
  validateEmail,
} from "./validateCommon";

const WEBSITE_REGEX =
  /^(https?:\/\/)?([\w-]+\.)+[a-zA-Z]{2,}(\/\S*)?$/;

/**
 * Validate tung truong thong tin lien he khi dang nhap lieu (Real-time).
 */
export const validateContactField = (
  fieldName: string,
  value: any
): string | undefined => {
  if (fieldName === "hotline") {
    return validatePhone(value);
  }

  if (fieldName === "email") {
    return validateEmail(value);
  }

  if (fieldName === "website") {
    if (value?.trim() && !WEBSITE_REGEX.test(value.trim())) {
      return "Website không hợp lệ";
    }
  }

  return undefined;
};

/**
 * Validate toan bo form thong tin lien he khi submit.
 */
export const validateContact = (values: ContactInfo): Errors => {
  const errors: Errors = {};

  // Kiem tra cac truong bat buoc.
  checkRequired(errors, "hotline", values.hotline, "Vui lòng nhập Tổng đài");
  checkRequired(errors, "website", values.website, "Vui lòng nhập Website");
  checkRequired(errors, "fanpage", values.fanpage, "Vui lòng nhập Fanpage");
  checkRequired(errors, "email", values.email, "Vui lòng nhập Email");
  checkRequired(errors, "address", values.address, "Vui lòng nhập Địa chỉ");

  // Kiem tra dinh dang tong dai.
  if (!errors.hotline) {
    checkPhone(errors, "hotline", values.hotline);
  }

  // Kiem tra dinh dang website.
  if (!errors.website) {
    const error = validateContactField("website", values.website);
    if (error) errors.website = error;
  }

  // Kiem tra dinh dang email.
  if (!errors.email) {
    checkEmail(errors, "email", values.email);
  }

  return errors;
};