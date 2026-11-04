import type { Level, LevelValues } from "../types/typesLevel";

// Dữ liệu mẫu theo Figma; thay đổi chỉ tồn tại trong phiên chạy hiện tại.
const levels: Level[] = [
  {
    id: "1",
    name: "Thành viên",
    description: "",
    monthlyFee: 1500000,
    minimumContribution: 0,
  },
];

// Lấy danh sách từ cùng nguồn dữ liệu với trang chi tiết và chỉnh sửa.
export const getLevels = (): Level[] => levels.map((level) => ({ ...level }));

// Tìm đúng hạng theo ID; không thay bằng một hạng khác khi ID không tồn tại.
export const getLevel = (id?: string): Level | undefined => {
  const level = levels.find((item) => item.id === id);
  return level ? { ...level } : undefined;
};

// Cập nhật bản ghi hiện có và giữ nguyên ID của hạng thành viên.
export const updateLevel = (id: string, values: LevelValues): boolean => {
  const index = levels.findIndex((level) => level.id === id);
  if (index < 0) return false;

  levels[index] = { ...values, name: values.name.trim(), id };
  return true;
};
