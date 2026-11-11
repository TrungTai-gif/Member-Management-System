import type { Option } from "../constants/options";

// Thêm lựa chọn Tất cả với giá trị rỗng vào đầu danh sách options.
export const withAllOption = (
  options: Option[],
  allLabel = "Tất cả"
): Option[] => [{ label: allLabel, value: "" }, ...options];

// Tìm nhãn hiển thị tương ứng với mã giá trị.
export const labelOf = (options: Option[], value: string): string =>
  options.find((option) => option.value === value)?.label ?? "";
