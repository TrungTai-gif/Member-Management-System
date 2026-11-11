export const WILDCARD = "___@_@___";

// Chuyển giá trị lọc rỗng thành chuỗi wildcard cho API.
export const toWildcard = (val?: string) => {
  const value = val?.trim();
  return !value ? WILDCARD : value;
};
