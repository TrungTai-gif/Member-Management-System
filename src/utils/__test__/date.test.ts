import {
  buildDateTime,
  formatDate,
  formatDateTime,
  formatTime,
  formatVietnamDateTime,
  getMonthMatrix,
  getYearOptions,
  isDayInRange,
  isSameDay,
  pad2,
  splitDateTime,
  toDateKey,
} from "../date";

describe("date.ts", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  /* ======================================================================
     1. pad2
     ====================================================================== */
  describe("1. pad2", () => {
    test.each([
      [0, "00"],
      [5, "05"],
      [9, "09"],
      [10, "10"],
      [59, "59"],
      ["5", "05"],
      ["05", "05"],
    ] as Array<[number | string, string]>)(
      "1.1 pad2(%p) = '%s'",
      (input, expected) => {
        expect(pad2(input)).toBe(expected);
      },
    );

    test("1.2 số có nhiều hơn 2 chữ số được giữ nguyên, không bị cắt", () => {
      expect(pad2(123)).toBe("123");
      expect(pad2(2024)).toBe("2024");
    });
  });

  /* ======================================================================
     2. formatDate / formatTime / formatDateTime
     ====================================================================== */
  describe("2. formatDate / formatTime / formatDateTime", () => {
    test("2.1 formatDate định dạng dd/mm/yyyy và bù số 0", () => {
      expect(formatDate(new Date(2022, 7, 14))).toBe("14/08/2022");
      expect(formatDate(new Date(2022, 0, 1))).toBe("01/01/2022");
      expect(formatDate(new Date(2022, 11, 31))).toBe("31/12/2022");
    });

    test("2.2 formatDate đúng với ngày nhuận 29/02", () => {
      expect(formatDate(new Date(2024, 1, 29))).toBe("29/02/2024");
    });

    test("2.3 formatDate nhận chuỗi ISO không có múi giờ (giờ local)", () => {
      expect(formatDate("2022-08-14T09:32:00")).toBe("14/08/2022");
    });

    test("2.4 formatDate nhận số timestamp", () => {
      const ts = new Date(2022, 7, 14, 9, 32).getTime();
      expect(formatDate(ts)).toBe("14/08/2022");
    });

    test("2.5 formatTime định dạng HH:mm và bù số 0", () => {
      expect(formatTime(new Date(2022, 7, 14, 9, 5))).toBe("09:05");
      expect(formatTime(new Date(2022, 7, 14, 0, 0))).toBe("00:00");
      expect(formatTime(new Date(2022, 7, 14, 23, 59))).toBe("23:59");
    });

    test("2.6 formatDateTime ghép 'HH:mm - dd/mm/yyyy'", () => {
      expect(formatDateTime(new Date(2022, 7, 14, 9, 32))).toBe(
        "09:32 - 14/08/2022",
      );
    });

    test("2.7 không làm thay đổi đối tượng Date truyền vào", () => {
      const d = new Date(2022, 7, 14, 9, 32);
      const before = d.getTime();
      formatDate(d);
      formatTime(d);
      formatDateTime(d);
      toDateKey(d);
      expect(d.getTime()).toBe(before);
    });

    test("2.8 formatDate với ngày không hợp lệ không hiển thị 'NaN'", () => {
      expect(formatDate(new Date("abc"))).not.toContain("NaN");
      expect(formatDate("không phải ngày")).not.toContain("NaN");
    });

    test("2.9 formatDate với null/undefined (dữ liệu API thiếu ngày) không hiển thị 'NaN'", () => {
      expect(formatDate(undefined as unknown as string)).not.toContain("NaN");
      expect(formatDate(null as unknown as string)).not.toContain("NaN");
    });

    test("2.10 formatTime/formatDateTime với ngày không hợp lệ không hiển thị 'NaN'", () => {
      expect(formatTime(new Date("abc"))).not.toContain("NaN");
      expect(formatDateTime(new Date("abc"))).not.toContain("NaN");
    });
  });

  /* ======================================================================
     3. formatVietnamDateTime
     ====================================================================== */
  describe("3. formatVietnamDateTime", () => {
    test.each([null, undefined, ""])(
      "3.1 giá trị rỗng (%p) trả về chuỗi rỗng",
      (v) => {
        expect(formatVietnamDateTime(v as string | null | undefined)).toBe("");
      },
    );

    test("3.2 chuỗi đã ở dạng dd/mm/yyyy được giữ nguyên", () => {
      expect(formatVietnamDateTime("14/08/2022")).toBe("14/08/2022");
      expect(formatVietnamDateTime("14/08/2022 09:32:00")).toBe(
        "14/08/2022 09:32:00",
      );
    });

    test("3.3 chuỗi ISO UTC được đổi sang giờ Việt Nam (UTC+7)", () => {
      const out = formatVietnamDateTime("2022-08-14T02:32:00Z");
      expect(out).toMatch(/09:32/);
      expect(out).toMatch(/14\/0?8\/2022/);
    });

    test("3.4 chuyển giờ làm sang ngày hôm sau theo giờ Việt Nam", () => {
      const out = formatVietnamDateTime("2022-08-14T20:00:00Z");
      expect(out).toMatch(/03:00/);
      expect(out).toMatch(/15\/0?8\/2022/);
    });

    test("3.5 kết quả không phụ thuộc múi giờ của máy (Date và timestamp cùng kết quả)", () => {
      const ts = Date.UTC(2022, 7, 14, 2, 32);
      const a = formatVietnamDateTime(ts);
      const b = formatVietnamDateTime(new Date(ts));
      const c = formatVietnamDateTime("2022-08-14T02:32:00Z");
      expect(a).toBe(b);
      expect(b).toBe(c);
      expect(a).toMatch(/09:32/);
    });

    test("3.6 chuỗi không phải ngày được trả về nguyên văn, không văng exception", () => {
      expect(formatVietnamDateTime("abc")).toBe("abc");
    });

    test("3.7 đối tượng Date không hợp lệ không hiển thị 'Invalid Date' hay 'NaN'", () => {
      const out = formatVietnamDateTime(new Date("abc"));
      expect(out).not.toContain("NaN");
      expect(out).not.toContain("Invalid");
    });
  });

  /* ======================================================================
     4. toDateKey / isSameDay
     ====================================================================== */
  describe("4. toDateKey / isSameDay", () => {
    test("4.1 toDateKey trả về yyyy-mm-dd theo giờ local", () => {
      expect(toDateKey(new Date(2022, 7, 4))).toBe("2022-08-04");
      expect(toDateKey(new Date(2022, 11, 31, 23, 59, 59))).toBe("2022-12-31");
      expect(toDateKey(new Date(2022, 0, 1, 0, 0, 0))).toBe("2022-01-01");
    });

    test("4.2 toDateKey nhận chuỗi ISO không múi giờ", () => {
      expect(toDateKey("2022-08-14T23:30:00")).toBe("2022-08-14");
    });

    test("4.3 toDateKey đúng với ngày nhuận", () => {
      expect(toDateKey(new Date(2024, 1, 29))).toBe("2024-02-29");
      expect(toDateKey(new Date(2024, 2, 1))).toBe("2024-03-01");
    });

    test("4.4 toDateKey với ngày không hợp lệ không trả về 'NaN-NaN-NaN'", () => {
      expect(toDateKey(new Date("abc"))).not.toContain("NaN");
    });

    test("4.5 isSameDay: cùng ngày khác giờ là true", () => {
      expect(
        isSameDay(new Date(2022, 7, 14, 0, 0), new Date(2022, 7, 14, 23, 59)),
      ).toBe(true);
    });

    test("4.6 isSameDay: 23:59 và 00:00 của ngày kế tiếp là false", () => {
      expect(
        isSameDay(new Date(2022, 7, 14, 23, 59), new Date(2022, 7, 15, 0, 0)),
      ).toBe(false);
    });

    test("4.7 isSameDay: cùng ngày/tháng nhưng khác năm là false", () => {
      expect(isSameDay(new Date(2022, 7, 14), new Date(2023, 7, 14))).toBe(
        false,
      );
    });

    test("4.8 isSameDay: cùng ngày nhưng khác tháng là false", () => {
      expect(isSameDay(new Date(2022, 7, 14), new Date(2022, 8, 14))).toBe(
        false,
      );
    });

    test("4.9 isSameDay: hai giá trị không phải ngày không được coi là cùng ngày", () => {
      expect(isSameDay(new Date("abc"), new Date("xyz"))).toBe(false);
    });

    test("4.10 isSameDay: một giá trị không hợp lệ và một hợp lệ là false", () => {
      expect(isSameDay(new Date("abc"), new Date(2022, 7, 14))).toBe(false);
    });
  });

  /* ======================================================================
     5. getMonthMatrix
     ====================================================================== */
  describe("5. getMonthMatrix", () => {
    test("5.1 luôn là lưới 6 tuần x 7 ngày", () => {
      const m = getMonthMatrix(8, 2022);
      expect(m).toHaveLength(6);
      m.forEach((week) => expect(week).toHaveLength(7));
    });

    test("5.2 cột đầu tiên luôn là Thứ 2 với mọi tháng từ 2020 đến 2030", () => {
      for (let year = 2020; year <= 2030; year++) {
        for (let month = 1; month <= 12; month++) {
          getMonthMatrix(month, year).forEach((week) => {
            expect(week[0].getDay()).toBe(1);
            expect(week[6].getDay()).toBe(0);
          });
        }
      }
    });

    test("5.3 các ngày liên tiếp nhau, mỗi ô cách ô trước đúng 1 ngày (kể cả khi đổi giờ mùa hè)", () => {
      for (let year = 2020; year <= 2030; year++) {
        for (let month = 1; month <= 12; month++) {
          const days = getMonthMatrix(month, year).flat();
          for (let i = 1; i < days.length; i++) {
            const prev = days[i - 1];
            const next = new Date(
              prev.getFullYear(),
              prev.getMonth(),
              prev.getDate() + 1,
            );
            expect(toDateKey(days[i])).toBe(toDateKey(next));
          }
        }
      }
    });

    test("5.4 mọi ngày của tháng đều xuất hiện đúng 1 lần", () => {
      for (let month = 1; month <= 12; month++) {
        const keys = getMonthMatrix(month, 2024)
          .flat()
          .map(toDateKey)
          .filter((k) => k.startsWith(`2024-${pad2(month)}-`));
        const expectedDays = new Date(2024, month, 0).getDate();
        expect(keys).toHaveLength(expectedDays);
        expect(new Set(keys).size).toBe(expectedDays);
      }
    });

    test("5.5 tháng 2 năm nhuận 2024 có ngày 29, năm 2023 thì không", () => {
      const leap = getMonthMatrix(2, 2024).flat().map(toDateKey);
      const normal = getMonthMatrix(2, 2023).flat().map(toDateKey);
      expect(leap).toContain("2024-02-29");
      expect(normal).not.toContain("2023-02-29");
    });

    test("5.6 tháng bắt đầu vào Thứ 2 (01/2024) thì ô đầu tiên chính là ngày 1", () => {
      expect(toDateKey(getMonthMatrix(1, 2024)[0][0])).toBe("2024-01-01");
    });

    test("5.7 tháng bắt đầu vào Chủ nhật (02/2026) thì ô đầu tiên lùi 6 ngày", () => {
      const first = getMonthMatrix(2, 2026)[0][0];
      expect(toDateKey(first)).toBe("2026-01-26");
      expect(toDateKey(getMonthMatrix(2, 2026)[0][6])).toBe("2026-02-01");
    });

    test("5.8 tháng 12 tràn sang tháng 1 năm sau ở các tuần cuối", () => {
      const keys = getMonthMatrix(12, 2023).flat().map(toDateKey);
      expect(keys).toContain("2023-12-31");
      expect(keys[keys.length - 1].startsWith("2024-01-")).toBe(true);
    });

    test("5.9 tháng 1 lùi về tháng 12 năm trước ở tuần đầu", () => {
      const keys = getMonthMatrix(1, 2023).flat().map(toDateKey);
      expect(keys[0]).toBe("2022-12-26");
      expect(keys).toContain("2023-01-01");
    });
  });

  /* ======================================================================
     6. buildDateTime / splitDateTime
     ====================================================================== */
  describe("6. buildDateTime / splitDateTime", () => {
    test("6.1 buildDateTime ghép đúng ngày, giờ, phút", () => {
      const d = buildDateTime("2022-08-14", "09", "05");
      expect(d.getFullYear()).toBe(2022);
      expect(d.getMonth()).toBe(7);
      expect(d.getDate()).toBe(14);
      expect(d.getHours()).toBe(9);
      expect(d.getMinutes()).toBe(5);
    });

    test("6.2 giờ/phút không có số 0 đứng đầu vẫn hiểu đúng", () => {
      const d = buildDateTime("2022-08-04", "9", "5");
      expect(d.getHours()).toBe(9);
      expect(d.getMinutes()).toBe(5);
    });

    test("6.3 ngày dạng 'yyyy-m-d' (không bù số 0) vẫn hiểu đúng", () => {
      const d = buildDateTime("2022-8-4", "00", "00");
      expect(toDateKey(d)).toBe("2022-08-04");
    });

    test("6.4 giờ và phút rỗng được coi là 00:00", () => {
      const d = buildDateTime("2022-08-14", "", "");
      expect(d.getHours()).toBe(0);
      expect(d.getMinutes()).toBe(0);
    });

    test("6.5 ngày rỗng tạo ra ngày không hợp lệ chứ không phải một ngày bất kỳ", () => {
      expect(Number.isNaN(buildDateTime("", "09", "00").getTime())).toBe(true);
    });

    test("6.6 buildDateTime với giờ 24 trở lên không được tự nhảy sang ngày hôm sau", () => {
      const d = buildDateTime("2022-08-14", "25", "00");
      const sameDay = toDateKey(d) === "2022-08-14";
      const invalid = Number.isNaN(d.getTime());
      expect(sameDay || invalid).toBe(true);
    });

    test("6.7 buildDateTime với phút từ 60 trở lên không được tự nhảy sang giờ khác", () => {
      const d = buildDateTime("2022-08-14", "09", "75");
      const sameHour = d.getHours() === 9;
      const invalid = Number.isNaN(d.getTime());
      expect(sameHour || invalid).toBe(true);
    });

    test("6.8 splitDateTime tách ngày, giờ, phút có bù số 0", () => {
      expect(splitDateTime(new Date(2022, 7, 4, 9, 5))).toEqual({
        date: "2022-08-04",
        hour: "09",
        minute: "05",
      });
    });

    test("6.9 splitDateTime lúc nửa đêm", () => {
      expect(splitDateTime(new Date(2022, 7, 4, 0, 0))).toEqual({
        date: "2022-08-04",
        hour: "00",
        minute: "00",
      });
    });

    test("6.10 split rồi build lại cho ra đúng thời điểm ban đầu (chính xác đến phút)", () => {
      const samples = [
        new Date(2022, 7, 14, 9, 32),
        new Date(2024, 1, 29, 23, 59),
        new Date(2023, 0, 1, 0, 0),
        new Date(2023, 11, 31, 12, 0),
      ];
      samples.forEach((d) => {
        const { date, hour, minute } = splitDateTime(d);
        expect(buildDateTime(date, hour, minute).getTime()).toBe(d.getTime());
      });
    });
  });

  /* ======================================================================
     7. getYearOptions
     ====================================================================== */
  describe("7. getYearOptions", () => {
    test("7.1 mặc định trả về 11 năm quanh năm hiện tại", () => {
      jest.useFakeTimers("modern");
      jest.setSystemTime(new Date(2030, 5, 15));
      const opts = getYearOptions();
      expect(opts).toHaveLength(11);
      expect(opts[0].value).toBe("2025");
      expect(opts[5].value).toBe("2030");
      expect(opts[10].value).toBe("2035");
    });

    test("7.2 năm mặc định lấy tại thời điểm gọi, không bị cố định lúc nạp file", () => {
      jest.useFakeTimers("modern");
      jest.setSystemTime(new Date(2030, 5, 15));
      const a = getYearOptions()[5].value;
      jest.setSystemTime(new Date(2031, 5, 15));
      const b = getYearOptions()[5].value;
      expect(a).toBe("2030");
      expect(b).toBe("2031");
    });

    test("7.3 truyền center và range thì dùng đúng giá trị đó", () => {
      const opts = getYearOptions(2020, 2);
      expect(opts.map((o) => o.value)).toEqual([
        "2018",
        "2019",
        "2020",
        "2021",
        "2022",
      ]);
    });

    test("7.4 value và label đều là chuỗi và giống nhau", () => {
      getYearOptions(2020, 3).forEach((o) => {
        expect(typeof o.value).toBe("string");
        expect(o.label).toBe(o.value);
      });
    });

    test("7.5 range = 0 chỉ có đúng năm trung tâm", () => {
      expect(getYearOptions(2020, 0)).toEqual([
        { value: "2020", label: "2020" },
      ]);
    });

    test("7.6 danh sách tăng dần, không trùng lặp", () => {
      const values = getYearOptions(2020, 10).map((o) => Number(o.value));
      for (let i = 1; i < values.length; i++) {
        expect(values[i]).toBe(values[i - 1] + 1);
      }
    });
  });

  /* ======================================================================
     8. isDayInRange
     ====================================================================== */
  describe("8. isDayInRange", () => {
    const start = new Date(2022, 7, 10, 15, 0);
    const end = new Date(2022, 7, 12, 8, 0);

    test("8.1 ngày giữa khoảng là true", () => {
      expect(isDayInRange(new Date(2022, 7, 11), start, end)).toBe(true);
    });

    test("8.2 ngày bắt đầu và ngày kết thúc đều được tính (khoảng đóng)", () => {
      expect(isDayInRange(new Date(2022, 7, 10), start, end)).toBe(true);
      expect(isDayInRange(new Date(2022, 7, 12), start, end)).toBe(true);
    });

    test("8.3 chỉ so theo ngày, bỏ qua giờ phút", () => {
      expect(isDayInRange(new Date(2022, 7, 10, 0, 0), start, end)).toBe(true);
      expect(isDayInRange(new Date(2022, 7, 12, 23, 59), start, end)).toBe(
        true,
      );
    });

    test("8.4 ngày trước và sau khoảng là false", () => {
      expect(isDayInRange(new Date(2022, 7, 9, 23, 59), start, end)).toBe(
        false,
      );
      expect(isDayInRange(new Date(2022, 7, 13, 0, 0), start, end)).toBe(false);
    });

    test("8.5 không có end thì chỉ tính đúng ngày bắt đầu", () => {
      expect(isDayInRange(new Date(2022, 7, 10), start)).toBe(true);
      expect(isDayInRange(new Date(2022, 7, 11), start)).toBe(false);
      expect(isDayInRange(new Date(2022, 7, 9), start)).toBe(false);
    });

    test("8.6 end nhỏ hơn start thì coi như sự kiện 1 ngày tại start", () => {
      const badEnd = new Date(2022, 7, 5);
      expect(isDayInRange(new Date(2022, 7, 10), start, badEnd)).toBe(true);
      expect(isDayInRange(new Date(2022, 7, 7), start, badEnd)).toBe(false);
      expect(isDayInRange(new Date(2022, 7, 5), start, badEnd)).toBe(false);
    });

    test("8.7 khoảng đi qua cuối tháng và cuối năm", () => {
      const s = new Date(2022, 11, 30);
      const e = new Date(2023, 0, 2);
      expect(isDayInRange(new Date(2022, 11, 31), s, e)).toBe(true);
      expect(isDayInRange(new Date(2023, 0, 1), s, e)).toBe(true);
      expect(isDayInRange(new Date(2023, 0, 3), s, e)).toBe(false);
    });

    test("8.8 so sánh đúng giữa tháng 9 và tháng 10 (không so sánh theo chuỗi sai)", () => {
      const s = new Date(2022, 8, 25);
      const e = new Date(2022, 9, 5);
      expect(isDayInRange(new Date(2022, 9, 1), s, e)).toBe(true);
      expect(isDayInRange(new Date(2022, 8, 9), s, e)).toBe(false);
    });

    test("8.9 ngày không hợp lệ không được coi là nằm trong khoảng", () => {
      expect(isDayInRange(new Date("abc"), start, end)).toBe(false);
    });

    test("8.10 sự kiện có ngày bắt đầu không hợp lệ không khớp với bất kỳ ngày nào", () => {
      expect(isDayInRange(new Date(2022, 7, 11), new Date("abc"), end)).toBe(
        false,
      );
    });
  });
});
