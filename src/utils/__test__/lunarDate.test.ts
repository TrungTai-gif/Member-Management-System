import { getLunarLabel } from "../lunarDate";

const date = (y: number, m: number, d: number, h = 0, min = 0, s = 0, ms = 0) =>
  new Date(y, m - 1, d, h, min, s, ms);

const MONTH_FIRST_DAYS: [number, number, number][] = [
  [2022, 2, 1],
  [2023, 1, 22],
  [2024, 2, 10],
  [2025, 1, 29],
  [2026, 2, 17],
  [2027, 2, 6],
];

describe("lunarDate.ts", () => {
  describe("1. các ngày âm lịch đã biết", () => {
    test.each(MONTH_FIRST_DAYS)(
      "1.%# mùng 1 Tết năm %s (dương lịch %s/%s) là ngày 1",
      (y, m, d) => {
        expect(getLunarLabel(date(y, m, d))).toBe("1");
      },
    );

    test.each([
      [2024, 2, 24],
      [2025, 2, 12],
      [2026, 3, 3],
    ])("1.x rằm tháng Giêng %s-%s-%s là ngày 15", (y, m, d) => {
      expect(getLunarLabel(date(y, m, d))).toBe("15");
    });

    test.each([
      [2023, 9, 29],
      [2024, 9, 17],
      [2025, 10, 6],
      [2026, 9, 25],
    ])("1.y Tết Trung thu %s-%s-%s (15/8 âm) là ngày 15", (y, m, d) => {
      expect(getLunarLabel(date(y, m, d))).toBe("15");
    });

    test.each([
      [2023, 4, 29],
      [2024, 4, 18],
      [2025, 4, 7],
      [2026, 4, 26],
    ])("1.z giỗ Tổ Hùng Vương %s-%s-%s (10/3 âm) là ngày 10", (y, m, d) => {
      expect(getLunarLabel(date(y, m, d))).toBe("10");
    });

    test.each([
      [2023, 6, 22],
      [2024, 6, 10],
      [2025, 5, 31],
    ])("1.w Tết Đoan Ngọ %s-%s-%s (5/5 âm) là ngày 5", (y, m, d) => {
      expect(getLunarLabel(date(y, m, d))).toBe("5");
    });

    test.each([
      [2024, 4, 11],
      [2025, 3, 31],
    ])("1.v Tết Hàn thực %s-%s-%s (3/3 âm) là ngày 3", (y, m, d) => {
      expect(getLunarLabel(date(y, m, d))).toBe("3");
    });

    test.each([
      [2024, 8, 18],
      [2025, 9, 6],
    ])("1.u Vu Lan %s-%s-%s (15/7 âm) là ngày 15", (y, m, d) => {
      expect(getLunarLabel(date(y, m, d))).toBe("15");
    });

    test.each([
      [2024, 2, 9, "30"],
      [2025, 1, 28, "29"],
      [2026, 2, 16, "29"],
      [2024, 2, 29, "20"],
      [2024, 12, 31, "1"],
      [2025, 1, 1, "2"],
      [2000, 1, 1, "25"],
      [2026, 2, 2, "15"],
    ])("1.t ngày dương lịch %s-%s-%s ra ngày âm '%s'", (y, m, d, expected) => {
      expect(getLunarLabel(date(y, m, d))).toBe(expected);
    });
  });

  describe("2. định dạng kết quả", () => {
    test("2.1 luôn là chuỗi số nguyên từ 1 đến 30, không có số 0 đứng đầu", () => {
      const cursor = date(2024, 1, 1);
      const end = date(2027, 12, 31);
      while (cursor <= end) {
        const label = getLunarLabel(cursor);
        expect(typeof label).toBe("string");
        expect(/^([1-9]|[12][0-9]|30)$/.test(label)).toBe(true);
        cursor.setDate(cursor.getDate() + 1);
      }
    });

    test("2.2 ngày một chữ số không bị thêm số 0", () => {
      expect(getLunarLabel(date(2026, 2, 17))).toBe("1");
      expect(getLunarLabel(date(2026, 2, 21))).toBe("5");
      expect(getLunarLabel(date(2026, 2, 25))).toBe("9");
    });
  });

  describe("3. tính liên tục của lịch", () => {
    test("3.1 hai ngày liên tiếp hơn kém nhau 1, hoặc về ngày 1 sau ngày 29 hoặc 30", () => {
      const cursor = date(2000, 1, 1);
      const end = date(2030, 12, 31);
      let previous = Number(getLunarLabel(cursor));
      const broken: string[] = [];
      cursor.setDate(cursor.getDate() + 1);
      while (cursor <= end) {
        const current = Number(getLunarLabel(cursor));
        const continues = current === previous + 1;
        const newMonth = current === 1 && (previous === 29 || previous === 30);
        if (!continues && !newMonth) {
          broken.push(`${cursor.toDateString()}: ${previous} -> ${current}`);
        }
        previous = current;
        cursor.setDate(cursor.getDate() + 1);
      }
      expect(broken).toEqual([]);
    });

    test.each([2022, 2023, 2024, 2025, 2026, 2027])(
      "3.2.%# năm dương lịch %s có từ 12 đến 13 ngày mùng 1",
      (year) => {
        let count = 0;
        const cursor = date(year, 1, 1);
        while (cursor.getFullYear() === year) {
          if (getLunarLabel(cursor) === "1") count += 1;
          cursor.setDate(cursor.getDate() + 1);
        }
        expect(count === 12 || count === 13).toBe(true);
      },
    );

    test.each([2022, 2023, 2024, 2025, 2026, 2027])(
      "3.3.%# mỗi tháng âm trong năm dương lịch %s dài 29 hoặc 30 ngày",
      (year) => {
        const lengths: number[] = [];
        let run = 0;
        const cursor = date(year, 1, 1);
        let started = false;
        while (cursor.getFullYear() === year) {
          if (getLunarLabel(cursor) === "1") {
            if (started) lengths.push(run);
            started = true;
            run = 0;
          }
          run += 1;
          cursor.setDate(cursor.getDate() + 1);
        }
        expect(lengths.every((length) => length === 29 || length === 30)).toBe(
          true,
        );
      },
    );
  });

  describe("4. giờ trong ngày và dữ liệu đầu vào", () => {
    test.each([
      [2026, 2, 17],
      [2026, 2, 16],
      [2024, 2, 29],
      [2025, 12, 31],
      [2026, 1, 1],
    ])("4.%# %s-%s-%s cho cùng kết quả ở mọi giờ trong ngày", (y, m, d) => {
      const expected = getLunarLabel(date(y, m, d));
      expect(getLunarLabel(date(y, m, d, 0, 0, 0, 0))).toBe(expected);
      expect(getLunarLabel(date(y, m, d, 6, 30))).toBe(expected);
      expect(getLunarLabel(date(y, m, d, 12))).toBe(expected);
      expect(getLunarLabel(date(y, m, d, 23, 59, 59, 999))).toBe(expected);
    });

    test("4.x không làm thay đổi đối tượng Date truyền vào", () => {
      const input = date(2026, 2, 17, 13, 45, 10, 500);
      const snapshot = input.getTime();
      getLunarLabel(input);
      expect(input.getTime()).toBe(snapshot);
    });

    test("4.y gọi hai lần cho cùng kết quả", () => {
      const input = date(2025, 6, 15);
      expect(getLunarLabel(input)).toBe(getLunarLabel(input));
    });

    test("4.z ngày không hợp lệ không được làm hàm văng exception", () => {
      expect(() => getLunarLabel(new Date(NaN))).not.toThrow();
    });

    test("4.w ngày không hợp lệ trả về chuỗi rỗng", () => {
      expect(getLunarLabel(new Date(NaN))).toBe("");
    });

    test.each([
      [1799, 12, 31],
      [2200, 1, 1],
      [1000, 6, 15],
      [3000, 6, 15],
    ])(
      "4.u năm %s-%s-%s ngoài phạm vi hỗ trợ của thư viện trả về chuỗi rỗng",
      (y, m, d) => {
        const input = new Date(2000, 0, 1);
        input.setFullYear(y, m - 1, d);
        expect(() => getLunarLabel(input)).not.toThrow();
        expect(getLunarLabel(input)).toBe("");
      },
    );

    test.each([
      [1950, 6, 15],
      [1999, 12, 31],
      [2050, 1, 1],
      [2099, 12, 31],
    ])("4.v năm xa %s-%s-%s vẫn ra ngày âm hợp lệ", (y, m, d) => {
      expect(/^([1-9]|[12][0-9]|30)$/.test(getLunarLabel(date(y, m, d)))).toBe(
        true,
      );
    });
  });
});
