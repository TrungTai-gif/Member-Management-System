import { PHONE_REGEX } from "../validate/validateCommon";
import {
  asArray,
  asString,
  formatDateForInput,
  formatMoneyInput,
  formatPhoneInput,
  unformatMoneyInput,
} from "../formatCustomer";

const DATE_INPUT_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

describe("formatCustomer.ts", () => {
  describe("1. formatDateForInput", () => {
    test.each([null, undefined, ""])(
      "1.%# giá trị %j thành chuỗi rỗng",
      (value) => {
        expect(formatDateForInput(value as any)).toBe("");
      },
    );

    test.each([
      ["2026-11-03", "2026-11-03"],
      ["2026-11-03T00:00:00+00:00", "2026-11-03"],
      ["2026-11-03T00:00:00Z", "2026-11-03"],
      ["2026-11-03T00:00:00.000Z", "2026-11-03"],
      ["2026-11-03T23:59:59", "2026-11-03"],
      ["2026-11-03 00:00:00", "2026-11-03"],
      ["  2026-11-03  ", "2026-11-03"],
    ])("1.x dạng ISO '%s' thành '%s'", (input, expected) => {
      expect(formatDateForInput(input)).toBe(expected);
    });

    test.each([
      ["03/11/2026", "2026-11-03"],
      ["3/1/2026", "2026-01-03"],
      ["03/1/2026", "2026-01-03"],
      ["3/11/2026", "2026-11-03"],
      ["31/12/2026", "2026-12-31"],
      ["03/11/2026 00:00:00", "2026-11-03"],
      ["03/11/2026 14:30", "2026-11-03"],
      ["  03/11/2026  ", "2026-11-03"],
    ])("1.y dạng DD/MM/YYYY '%s' thành '%s'", (input, expected) => {
      expect(formatDateForInput(input)).toBe(expected);
    });

    test.each([
      ["2026/11/03", "2026-11-03"],
      ["2026/1/3", "2026-01-03"],
      ["2026/11/03 08:00:00", "2026-11-03"],
    ])("1.z dạng YYYY/MM/DD '%s' thành '%s'", (input, expected) => {
      expect(formatDateForInput(input)).toBe(expected);
    });

    test("1.w ngày 01/02/2026 hiểu là ngày 1 tháng 2", () => {
      expect(formatDateForInput("01/02/2026")).toBe("2026-02-01");
    });

    test.each([
      "abc",
      "không phải ngày",
      "03/11",
      "03/11/20266",
      "03 / 11 / 2026",
      "20261103",
      "2026-11",
      "2026",
      "////",
      "a/b/cccc",
      "13/45/2026",
      "00/00/2026",
      "31/02/2026",
    ])("1.v giá trị sai '%s' phải ra chuỗi rỗng", (input) => {
      expect(formatDateForInput(input)).toBe("");
    });

    test.each([
      "abc",
      "03/11",
      "03/11/26",
      "2026-1-3",
      "2026-11-3",
      "03-11-2026",
      "03.11.2026",
      "20261103",
      "2026-11",
      "13/45/2026",
    ])(
      "1.u kết quả của '%s' không bao giờ sai định dạng của ô nhập ngày",
      (input) => {
        const result = formatDateForInput(input);
        expect(result === "" || DATE_INPUT_FORMAT.test(result)).toBe(true);
      },
    );

    test("1.t dạng DD-MM-YYYY được chuyển đúng hoặc bỏ đi, không trả về chuỗi sai", () => {
      expect(["", "2026-11-03"]).toContain(formatDateForInput("03-11-2026"));
    });

    test("1.s ngày ISO thiếu số 0 được bổ sung", () => {
      expect(["", "2026-01-03"]).toContain(formatDateForInput("2026-1-3"));
    });

    test("1.r kết quả chuyển từ DD/MM/YYYY khớp với dạng ISO của cùng ngày", () => {
      expect(formatDateForInput("15/08/2026")).toBe(
        formatDateForInput("2026-08-15T00:00:00.000Z"),
      );
    });

    test("1.q gọi hai lần cho cùng kết quả như một lần", () => {
      ["03/11/2026", "2026-11-03T00:00:00Z", "2026/1/3"].forEach((value) => {
        expect(formatDateForInput(formatDateForInput(value))).toBe(
          formatDateForInput(value),
        );
      });
    });
  });

  describe("2. formatPhoneInput", () => {
    test.each([
      ["0903123456", "0903123456"],
      ["0903 123 456", "0903123456"],
      ["0903-123-456", "0903123456"],
      ["0903.123.456", "0903123456"],
      ["(028) 3822-1234", "02838221234"],
      ["abc0903xyz123", "0903123"],
      ["abc", ""],
      ["", ""],
      ["   ", ""],
      ["+", ""],
    ])("2.%# '%s' thành '%s'", (input, expected) => {
      expect(formatPhoneInput(input)).toBe(expected);
    });

    test("2.x chỉ giữ chữ số, bỏ dấu cộng ở đầu", () => {
      expect(formatPhoneInput("+84903123456")).toBe("84903123456");
    });

    test("2.y số điện thoại di động nhập thừa chữ số bị cắt bớt", () => {
      expect(formatPhoneInput("0903123456789").length).toBeLessThanOrEqual(12);
      expect(formatPhoneInput("0903123456789").startsWith("0903123456")).toBe(
        true,
      );
    });

    test.each([
      "0903123456",
      "02838221234",
      "84903123456",
      "842838221234",
      "+84903123456",
      "+842838221234",
    ])("2.z số hợp lệ '%s' vẫn hợp lệ sau khi định dạng", (input) => {
      expect(PHONE_REGEX.test(formatPhoneInput(input))).toBe(true);
    });

    test("2.w định dạng hai lần cho cùng kết quả như một lần", () => {
      ["0903 123 456", "+84 903 123 456", "abc 028-3822-1234"].forEach((v) => {
        expect(formatPhoneInput(formatPhoneInput(v))).toBe(formatPhoneInput(v));
      });
    });

    test("2.v giá trị undefined hoặc null không được làm hàm văng exception", () => {
      expect(() => formatPhoneInput(undefined as any)).not.toThrow();
      expect(() => formatPhoneInput(null as any)).not.toThrow();
      expect(formatPhoneInput(undefined as any)).toBe("");
      expect(formatPhoneInput(null as any)).toBe("");
    });

    test("2.u chữ số không phải ASCII bị bỏ", () => {
      expect(formatPhoneInput("٠٩٠٣١٢٣٤٥٦")).toBe("");
    });
  });

  describe("3. formatMoneyInput", () => {
    test.each([
      [0, "0"],
      [5, "5"],
      [999, "999"],
      [1000, "1.000"],
      [12345, "12.345"],
      [123456, "123.456"],
      [1000000, "1.000.000"],
      [123456789, "123.456.789"],
      ["1000000", "1.000.000"],
      ["1.000.000", "1.000.000"],
      ["12abc34", "1.234"],
      ["abc", ""],
      ["", ""],
      ["   ", ""],
    ])("3.%# '%s' thành '%s'", (input, expected) => {
      expect(formatMoneyInput(input)).toBe(expected);
    });

    test("3.x tối đa 15 chữ số", () => {
      expect(formatMoneyInput("1234567890123456")).toBe("123.456.789.012.345");
      expect(formatMoneyInput("999999999999999")).toBe("999.999.999.999.999");
    });

    test.each([
      ["0", "0"],
      ["00", "0"],
      ["000", "0"],
      ["05", "5"],
      ["05000", "5.000"],
      ["0001234", "1.234"],
    ])("3.y số 0 ở đầu '%s' được bỏ, thành '%s'", (input, expected) => {
      expect(formatMoneyInput(input)).toBe(expected);
    });

    test("3.z số thập phân không bị nhân lên 100 lần", () => {
      expect(["1.500", "1.501"]).toContain(formatMoneyInput(1500.5));
      expect(["1.000.000", "1.000.001"]).toContain(
        formatMoneyInput(1000000.25),
      );
    });

    test("3.w số âm không tạo ra giá trị âm", () => {
      expect(formatMoneyInput(-5000)).not.toContain("-");
    });

    test("3.v giá trị undefined hoặc null không được làm hàm văng exception", () => {
      expect(() => formatMoneyInput(undefined as any)).not.toThrow();
      expect(() => formatMoneyInput(null as any)).not.toThrow();
      expect(formatMoneyInput(undefined as any)).toBe("");
      expect(formatMoneyInput(null as any)).toBe("");
    });

    test("3.u định dạng hai lần cho cùng kết quả như một lần", () => {
      [0, 1000, "1234567", "05000", "12abc34"].forEach((v) => {
        expect(formatMoneyInput(formatMoneyInput(v))).toBe(formatMoneyInput(v));
      });
    });

    test("3.t chữ số hiển thị luôn nhóm đúng ba số từ bên phải", () => {
      expect(formatMoneyInput("1234567")).toBe("1.234.567");
      expect(formatMoneyInput("12345678")).toBe("12.345.678");
      expect(formatMoneyInput("100000")).toBe("100.000");
    });
  });

  describe("4. unformatMoneyInput", () => {
    test.each([
      ["1.000.000", 1000000],
      ["1.000", 1000],
      ["999", 999],
      ["0", 0],
      ["123.456.789", 123456789],
      ["999.999.999.999.999", 999999999999999],
    ])("4.%# '%s' thành %j", (input, expected) => {
      expect(unformatMoneyInput(input)).toBe(expected);
    });

    test.each(["abc", "1,000,000", "1.000abc", "12 34", "-", "1.000,50"])(
      "4.x giá trị sai '%s' không được trả về NaN",
      (input) => {
        expect(Number.isFinite(unformatMoneyInput(input))).toBe(true);
      },
    );

    test("4.y chuỗi rỗng thành số hữu hạn", () => {
      expect(Number.isFinite(unformatMoneyInput(""))).toBe(true);
    });

    test("4.z giá trị undefined hoặc null không được làm hàm văng exception", () => {
      expect(() => unformatMoneyInput(undefined as any)).not.toThrow();
      expect(() => unformatMoneyInput(null as any)).not.toThrow();
    });

    test("4.w định dạng rồi bỏ định dạng ra đúng số ban đầu", () => {
      [0, 1, 999, 1000, 12345, 1000000, 123456789, 999999999999999].forEach(
        (n) => {
          expect(unformatMoneyInput(formatMoneyInput(n))).toBe(n);
        },
      );
    });

    test("4.v bỏ định dạng rồi định dạng lại ra đúng chuỗi ban đầu", () => {
      ["1.000", "12.345.678", "999.999.999.999.999"].forEach((s) => {
        expect(formatMoneyInput(unformatMoneyInput(s))).toBe(s);
      });
    });

    test("4.u chuỗi có khoảng trắng đầu cuối vẫn đọc được", () => {
      expect(unformatMoneyInput(" 1.000 ")).toBe(1000);
    });
  });

  describe("5. asString", () => {
    test.each([
      ["abc", "abc"],
      ["", ""],
      [["a", "b"], "a"],
      [["a"], "a"],
      [[], ""],
      [[""], ""],
    ])("5.%# %j thành '%s'", (input, expected) => {
      expect(asString(input as any)).toBe(expected);
    });

    test.each([undefined, null])("5.x giá trị %j thành chuỗi rỗng", (value) => {
      expect(asString(value as any)).toBe("");
    });

    test("5.y mảng có phần tử đầu undefined thành chuỗi rỗng", () => {
      expect(asString([undefined] as any)).toBe("");
    });
  });

  describe("6. asArray", () => {
    test.each([
      ["abc", ["abc"]],
      [
        ["a", "b"],
        ["a", "b"],
      ],
      [["a"], ["a"]],
      [[], []],
      ["", []],
    ])("6.%# %j thành %j", (input, expected) => {
      expect(asArray(input as any)).toEqual(expected);
    });

    test.each([undefined, null])("6.x giá trị %j thành mảng rỗng", (value) => {
      expect(asArray(value as any)).toEqual([]);
    });

    test("6.y thay đổi kết quả không làm thay đổi mảng truyền vào", () => {
      const input = ["a", "b"];
      const result = asArray(input);
      result.push("c");
      expect(input).toEqual(["a", "b"]);
    });

    test("6.z asString và asArray nhất quán với nhau", () => {
      expect(asString(asArray("abc"))).toBe("abc");
      expect(asArray(asString(["x", "y"]))).toEqual(["x"]);
    });
  });
});
