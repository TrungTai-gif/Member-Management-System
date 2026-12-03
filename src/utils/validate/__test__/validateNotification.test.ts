import { getExtraEmailError, isValidEmail } from "../validateCalendar";
import {
  isValidNotificationEmail,
  validateNotificationField,
} from "../validateNotification";

const SAMPLE_EMAILS = [
  "an@hca.vn",
  "  an@hca.vn  ",
  "an.nguyen+tag@mail.hca.org.vn",
  "o'brien@hca.vn",
  "abc",
  "a@",
  "@hca.vn",
  "a@hca",
  "a b@hca.vn",
  "a..b@hca.vn",
  "an@hca.vn, bình@hca.vn",
  "",
  "   ",
  "\t",
  "\u200b",
  "\ufeff",
];

describe("validateNotification.ts", () => {
  describe("1. isValidNotificationEmail", () => {
    test.each([
      "an@hca.vn",
      "an.nguyen@hca.vn",
      "an+tag@hca.vn",
      "an_nguyen@mail.hca.org.vn",
      "AN@HCA.VN",
      "  an@hca.vn  ",
      "a1@b2.co",
      "o'brien@hca.vn",
    ])("1.%# '%s' hợp lệ", (email) => {
      expect(isValidNotificationEmail(email)).toBe(true);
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
      "người@gmail.com",
      "an@hca.vn, bình@hca.vn",
      "an@hca.vn;bình@hca.vn",
    ])("1.x '%s' không hợp lệ", (email) => {
      expect(isValidNotificationEmail(email)).toBe(false);
    });

    test.each(["", " ", "   ", "\t", "\n", "\u200b", "\u200b\u200b", "\ufeff"])(
      "1.y chuỗi rỗng hoặc chỉ có ký tự trắng %j không phải email hợp lệ",
      (email) => {
        expect(isValidNotificationEmail(email)).toBe(false);
      },
    );

    test.each([undefined, null, 123, {}])(
      "1.z giá trị không phải chuỗi %j không phải email hợp lệ",
      (email) => {
        expect(isValidNotificationEmail(email as any)).toBe(false);
      },
    );

    test("1.w phần trước @ dài tối đa 64 ký tự", () => {
      expect(isValidNotificationEmail(`${"a".repeat(64)}@hca.vn`)).toBe(true);
      expect(isValidNotificationEmail(`${"a".repeat(65)}@hca.vn`)).toBe(false);
    });

    test("1.v mỗi nhãn tên miền dài tối đa 63 ký tự", () => {
      expect(isValidNotificationEmail(`an@${"b".repeat(63)}.com`)).toBe(true);
      expect(isValidNotificationEmail(`an@${"b".repeat(64)}.com`)).toBe(false);
    });

    test.each(SAMPLE_EMAILS)(
      "1.u kết quả giống isValidEmail của lịch họp với '%s'",
      (email) => {
        expect(isValidNotificationEmail(email)).toBe(isValidEmail(email));
      },
    );

    test("1.t dùng làm hàm kiểm tra cho getExtraEmailError: ô trống báo bắt buộc", () => {
      expect(
        getExtraEmailError(
          { value: "\u200b", checked: true },
          isValidNotificationEmail,
        ),
      ).toBe("Vui lòng nhập email");
    });

    test("1.s dùng làm hàm kiểm tra cho getExtraEmailError: sai định dạng và hợp lệ", () => {
      expect(
        getExtraEmailError(
          { value: "abc", checked: true },
          isValidNotificationEmail,
        ),
      ).toBe("Email không hợp lệ");
      expect(
        getExtraEmailError(
          { value: "an@hca.vn", checked: true },
          isValidNotificationEmail,
        ),
      ).toBeUndefined();
    });

    test("1.r người nhận không có email bị lọc ra khỏi danh sách hợp lệ", () => {
      const attendees = [
        { email: "an@hca.vn" },
        { email: "" },
        { email: "  " },
        { email: undefined as any },
        { email: "binh@hca.vn" },
      ];
      expect(
        attendees.filter((a) => isValidNotificationEmail(a.email)),
      ).toEqual([{ email: "an@hca.vn" }, { email: "binh@hca.vn" }]);
    });
  });

  describe("2. validateNotificationField - email", () => {
    test.each(["email", "extraEmail", "recipientEmail", "EMAIL", "Email"])(
      "2.%# trường '%s' được kiểm tra định dạng email",
      (field) => {
        expect(validateNotificationField(field, "abc")).toEqual(
          expect.any(String),
        );
        expect(validateNotificationField(field, "an@hca.vn")).toBeUndefined();
      },
    );

    test("2.x thông báo lỗi nhắc tới Email", () => {
      expect(validateNotificationField("email", "abc")).toContain("Email");
    });

    test.each(["", "   ", undefined, null])(
      "2.y giá trị rỗng %j không báo lỗi (để bước bắt buộc xử lý)",
      (value) => {
        expect(validateNotificationField("email", value)).toBeUndefined();
      },
    );

    test("2.z email có khoảng trắng đầu cuối vẫn hợp lệ", () => {
      expect(
        validateNotificationField("email", "  an@hca.vn  "),
      ).toBeUndefined();
    });

    test("2.w trường emailRegion không bị kiểm tra như email", () => {
      expect(validateNotificationField("emailRegion", "abc")).toBeUndefined();
    });

    test.each([123, {}, [], true])(
      "2.v giá trị không phải chuỗi %j không được làm hàm văng exception",
      (value) => {
        expect(() => validateNotificationField("email", value)).not.toThrow();
      },
    );
  });

  describe("3. validateNotificationField - số điện thoại", () => {
    test.each(["phone", "contactPhone", "PHONE"])(
      "3.%# trường '%s' được kiểm tra số điện thoại",
      (field) => {
        expect(validateNotificationField(field, "0903123456")).toBeUndefined();
        expect(validateNotificationField(field, "123")).toContain(
          "Số điện thoại",
        );
      },
    );

    test.each(["", "   ", undefined, null])(
      "3.x giá trị rỗng %j không báo lỗi",
      (value) => {
        expect(validateNotificationField("phone", value)).toBeUndefined();
      },
    );
  });

  describe("4. validateNotificationField - trường khác", () => {
    test.each(["title", "content", "subject", "description", "unknown", ""])(
      "4.%# trường '%s' không có luật",
      (field) => {
        expect(validateNotificationField(field, "")).toBeUndefined();
        expect(validateNotificationField(field, "bất kỳ")).toBeUndefined();
        expect(validateNotificationField(field, undefined)).toBeUndefined();
      },
    );
  });
});
