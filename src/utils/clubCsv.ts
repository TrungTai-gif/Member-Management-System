import { emptyClub } from "../constants/initialValues";
import type { Option } from "../constants/options";
import type { FieldOption } from "../hooks/useCategoryOptions";
import type { ClubCsvRow, ClubValues } from "../types/typesClub";
import { validateClub } from "./club";
import { formatDateForInput } from "./formatCustomer";
import { parseCsvRecords } from "./parseCsvCustomer";
import { normalizeText } from "./search";

const columns: Record<string, keyof ClubValues | "stt"> = {
  STT: "stt",
  "Mã câu lạc bộ": "code",
  "Tên câu lạc bộ": "nameVi",
  "Tên Tiếng Việt": "nameVi",
  "Tên Tiếng Anh": "nameEn",
  "Tên viết tắt": "shortName",
  "Địa chỉ": "address",
  "Mã số thuế": "taxCode",
  "Số điện thoại": "phone",
  Email: "email",
  Website: "website",
  Fanpage: "fanpage",
  "Ngày thành lập": "foundedDate",
  "Quyết định thành lập": "decision",
  Ngành: "industry",
  "Lĩnh vực": "field",
  "Thị trường": "market",
  "Tình trạng hoạt động": "isActive",
};
const requiredColumns = ["code", "nameVi", "industry", "field", "market"];

// Dùng mã danh mục khi có; chỉ đổi tên sang mã nếu kết quả khớp duy nhất.
// Khi nhiều mục trùng tên, dùng thêm điều kiện narrow (ví dụ ngành của dòng) để chọn đúng một mục.
const categoryCode = (
  value: string,
  options: Option[],
  narrow?: (option: Option) => boolean,
): string | undefined => {
  const normalized = normalizeText(value);
  const code = options.find(
    (option) => normalizeText(option.value) === normalized,
  );
  if (code) return code.value;
  const matches = options.filter(
    (option) => normalizeText(option.label) === normalized,
  );
  if (matches.length === 1) return matches[0].value;
  if (matches.length > 1 && narrow) {
    const narrowed = matches.filter(narrow);
    if (narrowed.length === 1) return narrowed[0].value;
  }
  return undefined;
};

// Đọc CSV bằng parser chung, đối chiếu danh mục API và dùng cùng validation với form Club.
export const parseClubCsv = (
  text: string,
  categories: {
    industries: Option[];
    fields: FieldOption[];
    markets: Option[];
  },
  existingCodes: string[],
): ClubCsvRow[] => {
  const [headerRecord, ...dataRecords] = parseCsvRecords(text);
  if (!headerRecord || !dataRecords.length)
    throw new Error("File CSV không có dữ liệu.");
  const headers = headerRecord.cells;
  const records = dataRecords.map((item) => item.cells);
  const lookup = new Map(
    Object.entries(columns).map(([label, key]) => [normalizeText(label), key]),
  );
  const keys = headers.map((header) => lookup.get(normalizeText(header)));
  const missing = requiredColumns.filter(
    (key) => !keys.includes(key as keyof ClubValues),
  );
  if (missing.length) {
    const labels = missing.map(
      (key) => Object.entries(columns).find(([, field]) => field === key)?.[0],
    );
    throw new Error(`File CSV thiếu cột: ${labels.join(", ")}.`);
  }
  // Cột không có tiêu đề và không có dữ liệu (Excel hay thừa dấu phẩy ở cuối) được bỏ qua.
  const isEmptyColumn = (column: number) =>
    !normalizeText(headers[column]) &&
    records.every((record) => !(record[column] ?? "").trim());
  if (keys.some((key, column) => !key && !isEmptyColumn(column)))
    throw new Error(
      "File CSV có cột chưa được hỗ trợ. Vui lòng dùng tiêu đề từ file xuất của Club.",
    );
  const usedKeys = keys.filter(Boolean);
  if (new Set(usedKeys).size !== usedKeys.length)
    throw new Error("File CSV có cột bị lặp.");
  const existing = new Set(existingCodes.map(normalizeText));
  const rows: ClubCsvRow[] = records.map((record, index) => {
    const cells: Record<string, string> = {};
    keys.forEach((key, column) => {
      if (key && key !== "stt") cells[key] = (record[column] ?? "").trim();
    });
    const status = normalizeText(cells.isActive);
    const rawFoundedDate = cells.foundedDate ?? "";
    const values: ClubValues = {
      ...emptyClub(),
      ...cells,
      foundedDate: formatDateForInput(rawFoundedDate) || rawFoundedDate,
      isActive: status
        ? ["dang hoat dong", "active", "true", "1"].includes(status)
        : true,
    };
    const categoryErrors: Record<string, string> = {};
    const fields = {
      industry: categories.industries,
      field: categories.fields,
      market: categories.markets,
    };
    Object.entries(fields).forEach(([field, options]) => {
      const key = field as "industry" | "field" | "market";
      const raw = values[key];
      const industryCode = categories.industries.some(
        (item) => item.value === values.industry,
      )
        ? values.industry
        : undefined;
      const narrow =
        key === "field" && industryCode
          ? (option: Option) =>
              (option as FieldOption).industryCode === industryCode
          : undefined;
      const code = raw ? categoryCode(raw, options, narrow) : undefined;
      if (code) values[key] = code;
      else if (raw)
        categoryErrors[key] =
          `${Object.entries(columns).find(([, value]) => value === key)?.[0]} không tồn tại hoặc tên chưa đủ rõ; vui lòng nhập đúng mã danh mục.`;
    });
    const errors = { ...validateClub(values), ...categoryErrors };
    if (record.length !== headers.length)
      errors.columns = "Số cột không khớp dòng tiêu đề.";
    if (
      status &&
      ![
        "dang hoat dong",
        "ngung hoat dong",
        "active",
        "inactive",
        "true",
        "false",
        "1",
        "0",
      ].includes(status)
    )
      errors.isActive = "Tình trạng hoạt động không hợp lệ.";
    const parent = categories.fields.find(
      (field) => field.value === values.field,
    )?.industryCode;
    if (
      parent &&
      values.industry &&
      !categoryErrors.industry &&
      parent !== values.industry
    )
      errors.field = "Lĩnh vực không thuộc ngành đã chọn.";
    const codeKey = normalizeText(values.code);
    if (codeKey && existing.has(codeKey))
      errors.code = "Mã câu lạc bộ đã tồn tại.";
    return { line: dataRecords[index].line, values, errors };
  });
  const occurrences = new Map<string, number>();
  rows.forEach(({ values }) => {
    const code = normalizeText(values.code);
    occurrences.set(code, (occurrences.get(code) ?? 0) + 1);
  });
  rows.forEach((row) => {
    if (
      row.values.code &&
      (occurrences.get(normalizeText(row.values.code)) ?? 0) > 1
    )
      row.errors.code = "Mã câu lạc bộ bị trùng trong file CSV.";
  });
  return rows;
};
