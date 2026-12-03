import type { Errors } from "../validateCommon";
import {
  checkCategoryCode,
  checkCategoryName,
  checkCategoryRequired,
  validateCategoryCode,
  validateCategoryField,
  validateCategoryName,
} from "../validateCategory";

const BLANK_VALUES = [
  "",
  " ",
  "   ",
  "\t",
  "\n",
  "\u200b",
  "\u200b\u200b",
  undefined,
  null,
];

describe("validateCategory.ts", () => {
  describe("1. validateCategoryName", () => {
    test.each(BLANK_VALUES)("1.%# giá trị rỗng %j báo bắt buộc", (value) => {
      expect(validateCategoryName(value)).toBe("Vui lòng nhập tên danh mục");
    });

    test.each(["Ngành công nghiệp", " Ngành ", "0", "123", "a"])(
      "1.x tên '%s' hợp lệ",
      (value) => {
        expect(validateCategoryName(value)).toBeUndefined();
      },
    );

    test("1.y thông báo dùng nhãn truyền vào và viết thường", () => {
      expect(validateCategoryName("", "Tên Ngành Nghề")).toBe(
        "Vui lòng nhập tên ngành nghề",
      );
    });

    test("1.z giá trị không phải chuỗi không được làm hàm văng exception", () => {
      expect(() => validateCategoryName(123 as any)).not.toThrow();
      expect(() => validateCategoryName({} as any)).not.toThrow();
      expect(() => validateCategoryName(true as any)).not.toThrow();
    });

    test("1.w số khác 0 được coi là có nội dung", () => {
      expect(validateCategoryName(123 as any)).toBeUndefined();
    });
  });

  describe("2. validateCategoryCode", () => {
    test.each(BLANK_VALUES)("2.%# giá trị rỗng %j báo bắt buộc", (value) => {
      expect(validateCategoryCode(value)).toBe("Vui lòng nhập mã danh mục");
    });

    test.each(["NGANH01", " NGANH01 ", "0", "123", "a-b_c"])(
      "2.x mã '%s' hợp lệ",
      (value) => {
        expect(validateCategoryCode(value)).toBeUndefined();
      },
    );

    test("2.y thông báo dùng nhãn truyền vào và viết thường", () => {
      expect(validateCategoryCode("", "Mã Ngành Nghề")).toBe(
        "Vui lòng nhập mã ngành nghề",
      );
    });

    test("2.z giá trị không phải chuỗi không được làm hàm văng exception", () => {
      expect(() => validateCategoryCode(123 as any)).not.toThrow();
      expect(() => validateCategoryCode({} as any)).not.toThrow();
    });

    test("2.w số khác 0 được coi là có nội dung", () => {
      expect(validateCategoryCode(123 as any)).toBeUndefined();
    });

    test("2.v mã chứa khoảng trắng ở giữa phải báo lỗi", () => {
      expect(validateCategoryCode("NGANH 01")).toEqual(expect.any(String));
    });
  });

  describe("3. validateCategoryField", () => {
    test("3.1 trường name dùng nhãn mặc định", () => {
      expect(validateCategoryField("name", "")).toBe(
        "Vui lòng nhập tên danh mục",
      );
    });

    test("3.2 trường code dùng nhãn mặc định", () => {
      expect(validateCategoryField("code", "")).toBe(
        "Vui lòng nhập mã danh mục",
      );
    });

    test("3.3 trường name và code dùng tên đối tượng truyền vào", () => {
      expect(validateCategoryField("name", "", "ngành nghề")).toBe(
        "Vui lòng nhập tên ngành nghề",
      );
      expect(validateCategoryField("code", "", "ngành nghề")).toBe(
        "Vui lòng nhập mã ngành nghề",
      );
    });

    test("3.4 tên đối tượng viết hoa vẫn được đưa về viết thường trong thông báo", () => {
      expect(validateCategoryField("name", "", "Chứng Chỉ")).toBe(
        "Vui lòng nhập tên chứng chỉ",
      );
    });

    test("3.5 giá trị hợp lệ không có lỗi", () => {
      expect(validateCategoryField("name", "Ngành A")).toBeUndefined();
      expect(validateCategoryField("code", "A01")).toBeUndefined();
    });

    test.each(["description", "unknown", ""])(
      "3.6.%# trường '%s' không có luật",
      (field) => {
        expect(validateCategoryField(field, "")).toBeUndefined();
        expect(validateCategoryField(field, undefined)).toBeUndefined();
      },
    );

    test.each(BLANK_VALUES)(
      "3.7.%# giá trị rỗng %j ở cả name và code đều báo lỗi",
      (value) => {
        expect(validateCategoryField("name", value)).toEqual(
          expect.any(String),
        );
        expect(validateCategoryField("code", value)).toEqual(
          expect.any(String),
        );
      },
    );
  });

  describe("4. checkCategoryName", () => {
    test("4.1 giá trị rỗng ghi lỗi vào key truyền vào", () => {
      const errors: Errors = {};
      checkCategoryName(errors, "tenNganh", "");
      expect(errors).toEqual({ tenNganh: "Vui lòng nhập tên danh mục" });
    });

    test("4.2 dùng nhãn truyền vào", () => {
      const errors: Errors = {};
      checkCategoryName(errors, "name", " ", "Tên Chứng Chỉ");
      expect(errors).toEqual({ name: "Vui lòng nhập tên chứng chỉ" });
    });

    test("4.3 giá trị hợp lệ không ghi gì", () => {
      const errors: Errors = {};
      checkCategoryName(errors, "name", "Ngành A");
      expect(errors).toEqual({});
    });

    test("4.4 không đụng tới các lỗi của key khác", () => {
      const errors: Errors = { email: "Email sai" };
      checkCategoryName(errors, "name", "");
      expect(errors).toEqual({
        email: "Email sai",
        name: "Vui lòng nhập tên danh mục",
      });
    });

    test("4.5 giá trị undefined và null đều báo bắt buộc", () => {
      const errors: Errors = {};
      checkCategoryName(errors, "a", undefined);
      checkCategoryName(errors, "b", null);
      expect(Object.keys(errors).sort()).toEqual(["a", "b"]);
    });
  });

  describe("5. checkCategoryCode", () => {
    test("5.1 giá trị rỗng ghi lỗi vào key truyền vào", () => {
      const errors: Errors = {};
      checkCategoryCode(errors, "maNganh", "");
      expect(errors).toEqual({ maNganh: "Vui lòng nhập mã danh mục" });
    });

    test("5.2 dùng nhãn truyền vào", () => {
      const errors: Errors = {};
      checkCategoryCode(errors, "code", "\t", "Mã Chứng Chỉ");
      expect(errors).toEqual({ code: "Vui lòng nhập mã chứng chỉ" });
    });

    test("5.3 giá trị hợp lệ không ghi gì", () => {
      const errors: Errors = {};
      checkCategoryCode(errors, "code", "A01");
      expect(errors).toEqual({});
    });

    test("5.4 không đụng tới các lỗi của key khác", () => {
      const errors: Errors = { name: "Tên sai" };
      checkCategoryCode(errors, "code", "");
      expect(errors).toEqual({
        name: "Tên sai",
        code: "Vui lòng nhập mã danh mục",
      });
    });
  });

  describe("6. checkCategoryRequired", () => {
    test("6.1 cả hai hợp lệ không có lỗi", () => {
      const errors: Errors = {};
      checkCategoryRequired(errors, { name: "Ngành A", code: "A01" });
      expect(errors).toEqual({});
    });

    test("6.2 cả hai để trống báo lỗi ở name và code", () => {
      const errors: Errors = {};
      checkCategoryRequired(errors, { name: "", code: "" });
      expect(errors).toEqual({
        name: "Vui lòng nhập tên danh mục",
        code: "Vui lòng nhập mã danh mục",
      });
    });

    test("6.3 chỉ thiếu name", () => {
      const errors: Errors = {};
      checkCategoryRequired(errors, { name: " ", code: "A01" });
      expect(Object.keys(errors)).toEqual(["name"]);
    });

    test("6.4 chỉ thiếu code", () => {
      const errors: Errors = {};
      checkCategoryRequired(errors, { name: "Ngành A", code: "\u200b" });
      expect(Object.keys(errors)).toEqual(["code"]);
    });

    test("6.5 dùng tên đối tượng truyền vào", () => {
      const errors: Errors = {};
      checkCategoryRequired(errors, { name: "", code: "" }, "Chứng Chỉ");
      expect(errors).toEqual({
        name: "Vui lòng nhập tên chứng chỉ",
        code: "Vui lòng nhập mã chứng chỉ",
      });
    });

    test("6.6 giữ nguyên các lỗi có sẵn của key khác", () => {
      const errors: Errors = { description: "Mô tả quá dài" };
      checkCategoryRequired(errors, { name: "", code: "A01" });
      expect(errors).toEqual({
        description: "Mô tả quá dài",
        name: "Vui lòng nhập tên danh mục",
      });
    });

    test("6.7 thiếu hẳn các trường (undefined) không được làm hàm văng exception", () => {
      expect(() => checkCategoryRequired({}, {} as any)).not.toThrow();
    });

    test("6.8 thiếu hẳn các trường (undefined) vẫn báo bắt buộc", () => {
      const errors: Errors = {};
      checkCategoryRequired(errors, {} as any);
      expect(Object.keys(errors).sort()).toEqual(["code", "name"]);
    });

    test("6.9 không làm thay đổi dữ liệu truyền vào", () => {
      const values = { name: "", code: " " };
      const snapshot = { ...values };
      checkCategoryRequired({}, values);
      expect(values).toEqual(snapshot);
    });

    test.each(BLANK_VALUES)(
      "6.10.%# thông báo khi submit giống thông báo real-time với giá trị %j",
      (value) => {
        const errors: Errors = {};
        checkCategoryRequired(
          errors,
          { name: value as any, code: value as any },
          "ngành",
        );
        expect(errors.name).toBe(validateCategoryField("name", value, "ngành"));
        expect(errors.code).toBe(validateCategoryField("code", value, "ngành"));
      },
    );
  });
});
