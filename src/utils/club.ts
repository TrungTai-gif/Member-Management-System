import type { ClubValues } from "../types/typesClub";
import type { Errors } from "../types/typesCustomer";
import { checkRequired, validateCommonField } from "./validate/validateCommon";

// Báo lỗi định dạng khi nhập; trường vừa xóa trống chỉ được báo bắt buộc khi submit.
export const updateClubErrors = (
  current: Errors,
  checked: Errors,
  changes: Record<string, string | string[]>,
): Errors => {
  const next = Object.fromEntries(
    Object.keys(current)
      .filter((key) => checked[key])
      .map((key) => [key, checked[key]]),
  );
  Object.entries(changes).forEach(([key, value]) => {
    const filled = Array.isArray(value)
      ? value.length > 0
      : Boolean(value.trim());
    if (filled && checked[key]) next[key] = checked[key];
    else delete next[key];
  });
  return next;
};

// Đọc nhãn option dùng chung mà không làm thay đổi giá trị được lưu.
export const clubLabel = (
  options: Array<{ value: string; label: string }>,
  value: string,
) => options.find((option) => option.value === value)?.label ?? value;

// Kiểm tra ngày ISO có thật trước khi lưu thông tin câu lạc bộ.
const validClubDate = (value: string): boolean => {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return (
    year > 0 &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};
// Dùng quy tắc chung cho các trường đơn và kiểm tra thêm lựa chọn, ngày thực tế của Club.
const checkClubFields = (
  values: object,
  required: Record<string, string>,
): Errors => {
  const errors: Errors = {};
  const fields = values as Record<string, unknown>;
  Object.entries(required).forEach(([key, label]) => {
    const value = fields[key];
    const message = `Vui lòng nhập hoặc chọn ${label.toLowerCase()}.`;
    if (Array.isArray(value)) {
      if (!value.length) errors[key] = message;
    } else {
      checkRequired(
        errors,
        key,
        typeof value === "string" ? value : undefined,
        message,
      );
    }
  });
  Object.entries(fields).forEach(([key, value]) => {
    if (typeof value !== "string" || !value.trim()) return;
    const commonError = validateCommonField(key, value);
    if (commonError) errors[key] = commonError;
    if (/(?:birthday|foundedDate)$/.test(key) && !validClubDate(value))
      errors[key] =
        key === "birthday"
          ? "Ngày sinh không hợp lệ."
          : "Ngày thành lập không hợp lệ.";
  });
  const choices = { gender: ["male", "female"] };
  Object.entries(choices).forEach(([key, options]) => {
    const value = fields[key];
    const selected = Array.isArray(value)
      ? value
      : typeof value === "string" && value
        ? [value]
        : [];
    if (selected.some((item) => !options.includes(String(item))))
      errors[key] = "Giá trị lựa chọn không hợp lệ.";
  });
  return errors;
};
// Kiểm tra cả các liên hệ lồng nhau theo danh sách trường bắt buộc của từng màn hình.
const checkContacts = (
  values: ClubValues,
  required: Record<string, string> = {},
): Errors =>
  Object.assign(
    {},
    ...values.contacts.map((contact, index) =>
      Object.fromEntries(
        Object.entries(checkClubFields(contact, required)).map(
          ([key, error]) => [`contacts.${index}.${key}`, error],
        ),
      ),
    ),
  );
// Kiểm tra thông tin câu lạc bộ và các liên hệ.
export const validateClub = (values: ClubValues): Errors => {
  const errors: Errors = {
    ...checkClubFields(values, {
      code: "Mã câu lạc bộ",
      nameVi: "Tên tiếng Việt",
      industry: "Ngành",
      field: "Lĩnh vực",
      market: "Thị trường",
    }),
    ...checkContacts(values),
  };
  const limits: Partial<Record<keyof ClubValues, number>> = {
    code: 50,
    nameVi: 150,
    nameEn: 150,
    address: 150,
    taxCode: 20,
    phone: 20,
    email: 150,
    website: 150,
    fanpage: 150,
    decision: 150,
    industry: 150,
    field: 150,
    market: 150,
  };
  Object.entries(limits).forEach(([key, limit]) => {
    const value = values[key as keyof ClubValues];
    if (typeof value === "string" && value.length > limit) {
      errors[key] = `Nội dung tối đa ${limit} ký tự.`;
    }
  });
  values.contacts.forEach((contact, index) => {
    const text = (value: unknown): string =>
      typeof value === "string" ? value : "";
    if (!Object.values(contact).some((value) => text(value).trim())) return;
    checkRequired(
      errors,
      `contacts.${index}.email`,
      text(contact.email),
      "Vui lòng nhập email người phụ trách.",
    );
    const contactLimits = {
      fullName: 150,
      position: 150,
      phone: 20,
      email: 254,
    };
    Object.entries(contactLimits).forEach(([key, limit]) => {
      if (text(contact[key as keyof typeof contact]).length > limit) {
        errors[`contacts.${index}.${key}`] = `Nội dung tối đa ${limit} ký tự.`;
      }
    });
  });
  return errors;
};
