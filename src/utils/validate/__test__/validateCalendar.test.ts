import {
  getExtraEmailError,
  isValidEmail,
  validateExtraEmails,
} from "../validateCalendar";

const REQUIRED_MESSAGE = "Vui lòng nhập email";
const INVALID_MESSAGE = "Email không hợp lệ";

describe("validateCalendar.ts", () => {
  describe("1. isValidEmail", () => {
    test.each([
      "an@hca.vn",
      "an.nguyen@hca.vn",
      "an+tag@hca.vn",
      "an_nguyen@mail.hca.org.vn",
      "AN@HCA.VN",
      "  an@hca.vn  ",
      "a1@b2.co",
    ])("1.%# '%s' hợp lệ", (email) => {
      expect(isValidEmail(email)).toBe(true);
    });

    test.each([
      "abc",
      "a@",
      "@hca.vn",
      "a@hca",
      "a b@hca.vn",
      "a@@hca.vn",
      "a@hca..vn",
      "a@.hca.vn",
      ".a@hca.vn",
      "a.@hca.vn",
      "a..b@hca.vn",
      "a@hca.v",
      "a@-hca.vn",
      "a@hca-.vn",
      "người@gmail.com",
      "an@hca.vn, bình@hca.vn",
      "an@hca.vn;bình@hca.vn",
    ])("1.x '%s' không hợp lệ", (email) => {
      expect(isValidEmail(email)).toBe(false);
    });

    test.each(["", "   ", "\t", "\n", "\u200b", "\ufeff"])(
      "1.y chuỗi rỗng hoặc chỉ có ký tự trắng %j không phải email hợp lệ",
      (email) => {
        expect(isValidEmail(email)).toBe(false);
      },
    );

    test.each([undefined, null, 123, {}])(
      "1.z giá trị không phải chuỗi %j không phải email hợp lệ",
      (email) => {
        expect(isValidEmail(email as any)).toBe(false);
      },
    );

    test("1.w phần trước @ dài tối đa 64 ký tự", () => {
      expect(isValidEmail(`${"a".repeat(64)}@hca.vn`)).toBe(true);
      expect(isValidEmail(`${"a".repeat(65)}@hca.vn`)).toBe(false);
    });

    test("1.v mỗi nhãn tên miền dài tối đa 63 ký tự", () => {
      expect(isValidEmail(`an@${"b".repeat(63)}.com`)).toBe(true);
      expect(isValidEmail(`an@${"b".repeat(64)}.com`)).toBe(false);
    });

    test("1.u email chứa dấu nháy đơn (o'brien@hca.vn) là email hợp lệ", () => {
      expect(isValidEmail("o'brien@hca.vn")).toBe(true);
    });
  });

  describe("2. getExtraEmailError", () => {
    test.each(["", "abc", "   ", "a@", "an@hca.vn"])(
      "2.%# không tick thì không kiểm tra, giá trị '%s' không có lỗi",
      (value) => {
        expect(getExtraEmailError({ value, checked: false })).toBeUndefined();
      },
    );

    test("2.1 không tick thì không gọi hàm kiểm tra", () => {
      const calls: string[] = [];
      getExtraEmailError({ value: "abc", checked: false }, (v) => {
        calls.push(v);
        return false;
      });
      expect(calls).toEqual([]);
    });

    test.each(["", " ", "   ", "\t", "\n"])(
      "2.2.%# tick nhưng để trống %j thì báo bắt buộc",
      (value) => {
        expect(getExtraEmailError({ value, checked: true })).toBe(
          REQUIRED_MESSAGE,
        );
      },
    );

    test.each(["\u200b", "\u200b\u200b", "\ufeff", " \u200b "])(
      "2.3.%# tick nhưng chỉ có ký tự zero-width %j thì báo bắt buộc",
      (value) => {
        expect(getExtraEmailError({ value, checked: true })).toBe(
          REQUIRED_MESSAGE,
        );
      },
    );

    test("2.4 để trống chỉ báo bắt buộc, không gọi hàm kiểm tra định dạng", () => {
      const calls: string[] = [];
      getExtraEmailError({ value: "  ", checked: true }, (v) => {
        calls.push(v);
        return false;
      });
      expect(calls).toEqual([]);
    });

    test.each(["abc", "a@", "@hca.vn", "a b@hca.vn", "an@hca"])(
      "2.5.%# tick và sai định dạng '%s' thì báo không hợp lệ",
      (value) => {
        expect(getExtraEmailError({ value, checked: true })).toBe(
          INVALID_MESSAGE,
        );
      },
    );

    test.each(["an@hca.vn", "  an@hca.vn  ", "an.nguyen@mail.hca.vn"])(
      "2.6.%# tick và hợp lệ '%s' thì không có lỗi",
      (value) => {
        expect(getExtraEmailError({ value, checked: true })).toBeUndefined();
      },
    );

    test("2.7 dùng hàm kiểm tra truyền vào thay cho hàm mặc định", () => {
      expect(
        getExtraEmailError({ value: "abc", checked: true }, () => true),
      ).toBeUndefined();
      expect(
        getExtraEmailError({ value: "an@hca.vn", checked: true }, () => false),
      ).toBe(INVALID_MESSAGE);
    });

    test("2.8 hàm kiểm tra truyền vào nhận được giá trị người dùng nhập", () => {
      const calls: string[] = [];
      getExtraEmailError({ value: "an@hca.vn", checked: true }, (v) => {
        calls.push(v);
        return true;
      });
      expect(calls.length).toBe(1);
      expect(calls[0].trim()).toBe("an@hca.vn");
    });

    test("2.9 giá trị undefined khi đã tick không được làm hàm văng exception", () => {
      expect(() =>
        getExtraEmailError({ value: undefined as any, checked: true }),
      ).not.toThrow();
    });

    test("2.10 giá trị undefined hoặc null khi đã tick được coi là để trống", () => {
      expect(
        getExtraEmailError({ value: undefined as any, checked: true }),
      ).toBe(REQUIRED_MESSAGE);
      expect(getExtraEmailError({ value: null as any, checked: true })).toBe(
        REQUIRED_MESSAGE,
      );
    });

    test("2.11 giá trị undefined khi không tick không được làm hàm văng exception", () => {
      expect(() =>
        getExtraEmailError({ value: undefined as any, checked: false }),
      ).not.toThrow();
    });
  });

  describe("3. validateExtraEmails", () => {
    test("3.1 danh sách rỗng không có lỗi", () => {
      expect(validateExtraEmails([])).toBeUndefined();
    });

    test("3.2 tất cả hợp lệ không có lỗi", () => {
      expect(
        validateExtraEmails([
          { value: "a@hca.vn", checked: true },
          { value: "b@hca.vn", checked: true },
        ]),
      ).toBeUndefined();
    });

    test("3.3 các ô không tick bị bỏ qua dù giá trị sai", () => {
      expect(
        validateExtraEmails([
          { value: "abc", checked: false },
          { value: "", checked: false },
          { value: "a@hca.vn", checked: true },
        ]),
      ).toBeUndefined();
    });

    test("3.4 trả về lỗi của ô đầu tiên bị lỗi", () => {
      expect(
        validateExtraEmails([
          { value: "a@hca.vn", checked: true },
          { value: "", checked: true },
          { value: "abc", checked: true },
        ]),
      ).toBe(REQUIRED_MESSAGE);
      expect(
        validateExtraEmails([
          { value: "a@hca.vn", checked: true },
          { value: "abc", checked: true },
          { value: "", checked: true },
        ]),
      ).toBe(INVALID_MESSAGE);
    });

    test("3.5 ô không tick lỗi nằm trước không che lỗi của ô đã tick phía sau", () => {
      expect(
        validateExtraEmails([
          { value: "abc", checked: false },
          { value: "", checked: true },
        ]),
      ).toBe(REQUIRED_MESSAGE);
    });

    test("3.6 chỉ một ô lỗi duy nhất ở cuối danh sách vẫn được phát hiện", () => {
      expect(
        validateExtraEmails([
          { value: "a@hca.vn", checked: true },
          { value: "b@hca.vn", checked: true },
          { value: "c@hca", checked: true },
        ]),
      ).toBe(INVALID_MESSAGE);
    });

    test("3.7 dùng hàm kiểm tra truyền vào cho mọi ô", () => {
      expect(
        validateExtraEmails(
          [
            { value: "x", checked: true },
            { value: "y", checked: true },
          ],
          () => true,
        ),
      ).toBeUndefined();
      expect(
        validateExtraEmails(
          [
            { value: "a@hca.vn", checked: true },
            { value: "b@hca.vn", checked: true },
          ],
          (v) => v !== "b@hca.vn",
        ),
      ).toBe(INVALID_MESSAGE);
    });

    test("3.8 ô chỉ có ký tự zero-width đã tick bị báo bắt buộc", () => {
      expect(validateExtraEmails([{ value: "\u200b", checked: true }])).toBe(
        REQUIRED_MESSAGE,
      );
    });

    test("3.9 danh sách undefined không được làm hàm văng exception", () => {
      expect(() => validateExtraEmails(undefined as any)).not.toThrow();
    });

    test("3.10 không làm thay đổi dữ liệu truyền vào", () => {
      const emails = [
        { value: "abc", checked: true },
        { value: "", checked: false },
      ];
      const snapshot = emails.map((e) => ({ ...e }));
      validateExtraEmails(emails);
      expect(emails).toEqual(snapshot);
    });
  });
});
