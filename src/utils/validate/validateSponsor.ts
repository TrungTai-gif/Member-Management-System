import type { SponsorFormValues } from "../../types/typesDonation";
import { checkRequired, isBlank, type Errors } from "./validateCommon";

export const SPONSOR_FILE_ACCEPT = ".pdf,.png,.jpg,.docx";

// Chỉ nhận bốn định dạng tệp mà API tài trợ cho phép.
export const validateSponsorFiles = (files: File[]): string | undefined =>
  (files ?? []).some((file) => !/\.(pdf|png|jpg|docx)$/i.test(file.name))
    ? "Chỉ chấp nhận tệp .pdf, .png, .jpg, .docx."
    : undefined;

const textLength = (value?: string): number => (value ?? "").trim().length;

// Kiểm tra dữ liệu nhập của form thêm tài trợ.
export const validateSponsorForm = (values: SponsorFormValues): Errors => {
  const errors: Errors = {};
  checkRequired(
    errors,
    "loginCode",
    values.loginCode,
    "Vui lòng chọn người tài trợ.",
  );
  checkRequired(
    errors,
    "product",
    values.product,
    "Vui lòng nhập sản phẩm tài trợ.",
  );
  checkRequired(errors, "unit", values.unit, "Vui lòng nhập đơn vị.");
  checkRequired(
    errors,
    "sponsorContent",
    values.sponsorContent,
    "Vui lòng nhập nội dung tài trợ.",
  );
  checkRequired(errors, "quantity", values.quantity, "Vui lòng nhập số lượng.");
  checkRequired(
    errors,
    "unitPrice",
    values.unitPrice,
    "Vui lòng nhập đơn giá.",
  );

  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(values.sponsorDate)
    ? new Date(`${values.sponsorDate}T00:00:00Z`)
    : new Date(NaN);
  if (
    !Number.isFinite(parsedDate.getTime()) ||
    Number(values.sponsorDate.slice(0, 4)) < 1 ||
    parsedDate.toISOString().slice(0, 10) !== values.sponsorDate
  ) {
    errors.sponsorDate = "Vui lòng chọn ngày tài trợ hợp lệ.";
  }
  const quantityText = (values.quantity ?? "").trim();
  const unitPriceText = (values.unitPrice ?? "").trim();
  const quantity = Number(quantityText);
  const unitPrice = Number(unitPriceText);
  if (
    !isBlank(values.quantity) &&
    (!/^\d+$/.test(quantityText) || quantity <= 0 || quantity > 2147483647)
  ) {
    errors.quantity = "Số lượng phải là số nguyên từ 1 đến 2.147.483.647.";
  }
  if (
    !isBlank(values.unitPrice) &&
    (!/^\d+(\.\d+)?$/.test(unitPriceText) ||
      !Number.isFinite(unitPrice) ||
      unitPrice <= 0)
  ) {
    errors.unitPrice = "Đơn giá phải lớn hơn 0.";
  }
  if (textLength(values.sponsorContent) > 200)
    errors.sponsorContent = "Nội dung tối đa 200 ký tự.";
  if (textLength(values.product) > 100)
    errors.product = "Sản phẩm tài trợ tối đa 100 ký tự.";
  if (textLength(values.unit) > 50) errors.unit = "Đơn vị tối đa 50 ký tự.";
  const fileError = validateSponsorFiles(values.attachments);
  if (fileError) errors.attachments = fileError;
  return errors;
};
