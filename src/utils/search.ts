type Searchable = string | number | null | undefined;

// Chuẩn hóa chuỗi: chữ thường, bỏ dấu tiếng Việt, gộp khoảng trắng, cắt hai đầu.
export const normalizeText = (text: Searchable): string => {
  if (text === null || text === undefined) return "";
  return String(text)
    .toLowerCase()
    .normalize("NFD") //tách dấu
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
};

// Chỉ giữ lại các ký tự số trong giá trị (dùng để tìm theo số điện thoại, mã...).
const onlyDigits = (text: Searchable): string =>
  text === null || text === undefined ? "" : String(text).replace(/\D/g, "");

// Lọc danh sách theo từ khóa: giữ phần tử có mọi từ khóa xuất hiện trong các trường tìm kiếm.
export function searchItems<T>(
  items: T[],
  keyword: string,
  getFields: (item: T) => Searchable[],
): T[] {
  const normalizedKeyword = normalizeText(keyword);
  if (!normalizedKeyword) return items;

  const tokens = normalizedKeyword.split(" ");

  return items.filter((item) => {
    const fields = getFields(item);

    const haystack = fields
      .map((field) => {
        const text = normalizeText(field);
        const digits = onlyDigits(field);
        return digits ? `${text} ${digits}` : text;
      })
      .join(" ");

    return tokens.every((token) => haystack.includes(token));
  });
}

export const NO_DATA_MESSAGE = "Không tìm thấy dữ liệu";
