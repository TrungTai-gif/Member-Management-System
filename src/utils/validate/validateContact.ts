import type { SystemContactInfo } from "../../services/apiContact";
import type { Errors } from "./validateCommon";
import {
  PHONE_REGEX,
  checkRequired,
  checkEmail,
  validateEmail,
} from "./validateCommon";

const WEBSITE_REGEX =
  /^(?:https?:\/\/)?(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?::\d{1,5})?(?:[/?#]\S*)?$/i;
const COORDINATES_REGEX = /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/;
const SERVICE_HOTLINE_REGEX = /^1[89]00\d{4,6}$/;

/** Chuyển giá trị bất kỳ về chuỗi đã cắt khoảng trắng. */
const toText = (value: unknown): string => String(value ?? "").trim();

/** Kiểm tra tổng đài: số di động, máy bàn hoặc đầu số 1800/1900. */
const validateHotline = (value: unknown): string | undefined => {
  const text = toText(value);
  if (!text) return undefined;
  const normalized = text.replace(/[\s.()-]/g, "");
  if (PHONE_REGEX.test(normalized) || SERVICE_HOTLINE_REGEX.test(normalized))
    return undefined;
  return "Tổng đài không hợp lệ (ví dụ: 02838221234 hoặc 19006363)";
};

/** Kiểm tra đường dẫn (website, fanpage), bỏ qua nếu để trống. */
const validateUrl = (value: unknown, label: string): string | undefined => {
  const text = toText(value);
  if (text && !WEBSITE_REGEX.test(text)) return `${label} không hợp lệ`;
  return undefined;
};

/** Kiểm tra tọa độ "vĩ độ, kinh độ" đúng định dạng và nằm trong phạm vi hợp lệ. */
const validateCoordinates = (value: unknown): string | undefined => {
  const text = toText(value);
  if (!text) return undefined;
  if (!COORDINATES_REGEX.test(text))
    return "Tọa độ không hợp lệ (ví dụ: 10.782095, 106.688961)";
  const [lat, lng] = text.split(",").map((part) => Number(part.trim()));
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180)
    return "Vĩ độ phải từ -90 đến 90, kinh độ phải từ -180 đến 180";
  return undefined;
};

/**
 * Validate tung truong thong tin lien he khi dang nhap lieu (Real-time).
 */
export const validateContactField = (
  fieldName: string,
  value: any,
): string | undefined => {
  if (fieldName === "hotline") return validateHotline(value);
  if (fieldName === "email") return validateEmail(value);
  if (fieldName === "website") return validateUrl(value, "Website");
  if (fieldName === "fanpage") return validateUrl(value, "Fanpage");
  if (fieldName === "coordinates") return validateCoordinates(value);
  return undefined;
};

/**
 * Validate toan bo form thong tin lien he khi submit.
 */
export const validateContact = (values: SystemContactInfo): Errors => {
  const errors: Errors = {};

  // Kiem tra cac truong bat buoc.
  checkRequired(errors, "hotline", values.hotline, "Vui lòng nhập Tổng đài");
  checkRequired(errors, "website", values.website, "Vui lòng nhập Website");
  checkRequired(errors, "fanpage", values.fanpage, "Vui lòng nhập Fanpage");
  checkRequired(errors, "email", values.email, "Vui lòng nhập Email");
  checkRequired(errors, "address", values.address, "Vui lòng nhập Địa chỉ");

  // Kiem tra dinh dang tong dai, website, fanpage.
  (["hotline", "website", "fanpage"] as const).forEach((key) => {
    if (errors[key]) return;
    const error = validateContactField(key, values[key]);
    if (error) errors[key] = error;
  });

  // Kiem tra dinh dang email.
  if (!errors.email) checkEmail(errors, "email", values.email);

  // Kiem tra dinh dang toa do neu co nhap.
  const coordinatesError = validateContactField(
    "coordinates",
    values.coordinates,
  );
  if (coordinatesError) errors.coordinates = coordinatesError;

  return errors;
};
