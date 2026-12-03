import { LichTa } from "@lichta/core";

export const getLunarLabel = (date: Date): string => {
  try {
    const lunar = LichTa.toLunar(
      date.getDate(),
      date.getMonth() + 1,
      date.getFullYear(),
    );

    return `${lunar.day}`;
  } catch {
    return "";
  }
};
