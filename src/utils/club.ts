import type {
  BoardValues,
  ClubCustomerValues,
  ClubValues,
  CustomerKind,
  PartnerKind,
} from "../types/typesClub";
import type { Errors } from "../types/typesCustomer";
import { normalizeText } from "./search";
import { getClubSnapshot } from "../data/clubs.mock";
import {
  certificateOptions,
  fieldOptions,
  industryOptions,
  marketOptions,
  sizeOptions,
  targetCustomerOptions,
} from "../data/options.mock";

// Đọc nhãn option dùng chung mà không làm thay đổi giá trị được lưu.
export const clubLabel = (options: Array<{ value: string; label: string }>, value: string) =>
  options.find((option) => option.value === value)?.label ?? value;
// Hiển thị ngày ISO của Club bằng dd/MM/yyyy, không chuyển qua UTC.
export const clubDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split("-").reverse().join("/") : value;
// Kiểm tra ngày thực tế và giới hạn ngày sinh; không chấp nhận 31/02 hoặc ngày tương lai.
export const validClubDate = (value: string, pastOnly = false) => {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return (
    year > 0 &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    (!pastOnly || date <= today)
  );
};
// Dùng cùng thông báo khi nhập trực tiếp và nhập CSV.
export const checkClubFields = (values: object, required: Record<string, string>): Errors => {
  const errors: Errors = {};
  const fields = values as Record<string, unknown>;
  Object.entries(required).forEach(([key, label]) => {
    const value = fields[key];
    if (Array.isArray(value) ? !value.length : typeof value !== "string" || !value.trim())
      errors[key] = `Vui lòng nhập hoặc chọn ${label.toLowerCase()}.`;
  });
  Object.entries(fields).forEach(([key, value]) => {
    if (typeof value !== "string" || !value.trim()) return;
    if (/email$/i.test(key) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
      errors[key] = "Email không hợp lệ.";
    if (
      /phone$/i.test(key) &&
      !/^(?:0|\+?84)(?:[35789]\d{8}|2\d{9})$/.test(value.replace(/[\s.()-]/g, ""))
    )
      errors[key] = "Số điện thoại Việt Nam không hợp lệ.";
    if (/(?:birthday|foundedDate)$/.test(key) && !validClubDate(value, key === "birthday"))
      errors[key] =
        key === "birthday"
          ? "Ngày sinh không hợp lệ hoặc ở tương lai."
          : "Ngày thành lập không hợp lệ.";
  });
  const choices: Record<string, string[]> = {
    gender: ["male", "female"],
    emailRegion: ["vn", "intl"],
    category: ["vn", "intl"],
    customerType: ["unit", "linked"],
    organisationType: ["organisation", "company"],
    hasClub: ["yes", "no"],
    industry: industryOptions.map((item) => item.value),
    field: fieldOptions.map((item) => item.value),
    market: marketOptions.map((item) => item.value),
    markets: marketOptions.map((item) => item.value),
    targetCustomers: targetCustomerOptions.map((item) => item.value),
    size: sizeOptions.map((item) => item.value),
    certificate: certificateOptions.map((item) => item.value),
  };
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
  values: ClubValues | ClubCustomerValues,
  required: Record<string, string> = {},
): Errors =>
  Object.assign(
    {},
    ...values.contacts.map((contact, index) =>
      Object.fromEntries(
        Object.entries(checkClubFields(contact, required)).map(([key, error]) => [
          `contacts.${index}.${key}`,
          error,
        ]),
      ),
    ),
  );
// Form Club: chỉ bắt buộc những trường được đánh dấu trong frame 1:7647.
export const validateClub = (values: ClubValues): Errors => ({
  ...checkClubFields(values, {
    code: "Mã câu lạc bộ",
    nameVi: "Tên tiếng Việt",
    industry: "Ngành",
    field: "Lĩnh vực",
    market: "Thị trường",
  }),
  ...checkContacts(values),
});
// Chặn bản ghi trống khi thêm, sửa hoặc nhập CSV; không tính ID là nội dung form.
export const validateBoard = (values: BoardValues): Errors => {
  const errors = checkClubFields(values, {});
  const fields = [
    values.code, values.fullName, values.gender, values.birthday, values.phone,
    values.unit, values.position, values.clubTitle, values.terms,
  ];
  if (fields.every((value) => !value.trim()))
    errors.submit = "Vui lòng nhập thông tin ban điều hành.";
  return errors;
};
// Cùng schema cho khách hàng/đối tác, phân biệt đúng các trường và trạng thái trong Figma.
export const validateClubCustomer = (
  values: ClubCustomerValues,
  kind: CustomerKind,
  partnerType: PartnerKind,
  clubId: string,
): Errors => {
  const required: Record<string, string> = { loginCode: "Mã đăng nhập", cardCode: "Mã thẻ" };
  if (kind === "enterprise" || partnerType === "company") required.nameVi = "Tên doanh nghiệp";
  else required.fullName = "Họ và tên";
  if (kind !== "partner") Object.assign(required, { industry: "Ngành", field: "Lĩnh vực" });
  if (kind === "individual")
    Object.assign(required, {
      birthday: "Ngày sinh",
      gender: "Giới tính",
      phone: "Số điện thoại",
      email: "Email",
    });
  if (kind === "enterprise")
    Object.assign(required, {
      headOffice: "Địa chỉ trụ sở chính",
      phone: "Số điện thoại",
      markets: "Thị trường",
      targetCustomers: "Khách hàng mục tiêu",
    });
  if (kind === "partner" && partnerType === "individual")
    Object.assign(required, {
      industry: "Ngành",
      field: "Lĩnh vực",
      emailRegion: "Phân loại email",
    });
  if (kind === "partner" && partnerType === "company")
    Object.assign(required, { category: "Phân loại", organisationId: "Doanh nghiệp" });
  if (kind === "enterprise" && values.hasClub === "yes") required.clubs = "Câu lạc bộ";
  const leaderRequired: Record<string, string> =
    kind === "enterprise"
      ? {
          fullName: "Họ và tên",
          position: "Chức vụ",
          phone: "Số điện thoại",
          gender: "Giới tính",
          email: "Email",
        }
      : { fullName: "Họ và tên", phone: "Số điện thoại", gender: "Giới tính", email: "Email" };
  const leaderErrors =
    kind === "enterprise" || partnerType === "company"
      ? Object.fromEntries(
          Object.entries(checkClubFields(values.leader, leaderRequired)).map(([key, error]) => [
            `leader.${key}`,
            error,
          ]),
        )
      : {};
  const snapshot = getClubSnapshot();
  if (
    kind === "enterprise" &&
    values.clubs.some((id) => !snapshot.clubs.some((club) => club.id === id))
  )
    leaderErrors.clubs = "Câu lạc bộ được chọn không còn tồn tại.";
  if (
    kind === "partner" &&
    partnerType === "company" &&
    values.organisationId &&
    !snapshot.customers.some(
      (customer) =>
        customer.clubId === clubId &&
        customer.kind === "enterprise" &&
        customer.id === values.organisationId,
    )
  )
    leaderErrors.organisationId =
      "Doanh nghiệp không thuộc câu lạc bộ hiện tại hoặc không còn tồn tại.";
  return {
    ...checkClubFields(values, required),
    ...leaderErrors,
    ...checkContacts(values, kind === "enterprise" ? leaderRequired : {}),
  };
};
// Kiểm tra header CSV theo tên cột; bỏ cột STT khi đối chiếu dữ liệu.
export const clubCsvRows = (rows: string[][], headers: string[]): Record<string, string>[] => {
  if (rows.length < 2) throw new Error("File CSV không có dữ liệu.");
  const normalized = rows[0].map(normalizeText);
  const indexes = headers.map((header) => normalized.indexOf(normalizeText(header)));
  const missing = headers.filter((_header, index) => indexes[index] < 0);
  if (missing.length) throw new Error(`File thiếu cột: ${missing.join(", ")}.`);
  return rows.slice(1).map((row, index) => {
    if (indexes.some((column) => column >= row.length))
      throw new Error(`Dòng ${index + 2} thiếu cột dữ liệu.`);
    return Object.fromEntries(
      headers.map((header, column) => [header, row[indexes[column]].trim()]),
    );
  });
};
