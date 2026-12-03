import { isBlank } from "./validateCommon";
import type { Errors } from "./validateCommon";

/* ==========================================================================
   1. VALIDATE REAL-TIME (Kiểm tra từng trường khi người dùng đang gõ)
   Trả về thông báo lỗi dạng string nếu không hợp lệ, hoặc undefined nếu đúng.
   ========================================================================== */

/** Kiểm tra tên danh mục */
export const validateCategoryName = (
  value?: string | null,
  label: string = "Tên danh mục",
): string | undefined => {
  if (isBlank(value)) {
    return `Vui lòng nhập ${label.toLowerCase()}`;
  }

  return undefined;
};

/** Kiểm tra mã danh mục */
export const validateCategoryCode = (
  value?: string | null,
  label: string = "Mã danh mục",
): string | undefined => {
  if (isBlank(value)) {
    return `Vui lòng nhập ${label.toLowerCase()}`;
  }

  if (typeof value === "string" && /\s/.test(value.trim())) {
    return `${label} không được chứa khoảng trắng`;
  }

  return undefined;
};

/** Hàm validate chung cho các trường của danh mục */
export const validateCategoryField = (
  fieldName: string,
  value?: string | null,
  itemName: string = "danh mục",
): string | undefined => {
  if (fieldName === "name") {
    return validateCategoryName(value, `Tên ${itemName}`);
  }

  if (fieldName === "code") {
    return validateCategoryCode(value, `Mã ${itemName}`);
  }

  return undefined;
};

/* ==========================================================================
   2. HÀM CHECK KHI SUBMIT FORM (Kiểm tra và ghi vào object errors)
   ========================================================================== */

/** Kiểm tra tên danh mục khi submit */
export const checkCategoryName = (
  errors: Errors,
  key: string,
  value?: string | null,
  label: string = "Tên danh mục",
) => {
  const err = validateCategoryName(value, label);
  if (err) errors[key] = err;
};

/** Kiểm tra mã danh mục khi submit */
export const checkCategoryCode = (
  errors: Errors,
  key: string,
  value?: string | null,
  label: string = "Mã danh mục",
) => {
  const err = validateCategoryCode(value, label);
  if (err) errors[key] = err;
};

/** Kiểm tra các trường bắt buộc của danh mục */
export const checkCategoryRequired = (
  errors: Errors,
  values: {
    name: string;
    code: string;
  },
  itemName: string = "danh mục",
) => {
  checkCategoryName(errors, "name", values.name, `Tên ${itemName}`);

  checkCategoryCode(errors, "code", values.code, `Mã ${itemName}`);
};
