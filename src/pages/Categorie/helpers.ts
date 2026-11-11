// Tạo ID cho dữ liệu mẫu, kể cả khi mở bằng HTTP trên điện thoại.
export const createCategoryId = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `category-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
