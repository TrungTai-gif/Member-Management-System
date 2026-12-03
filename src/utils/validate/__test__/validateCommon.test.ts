import {
  Errors,
  isBlank,
  validatePhone,
  validateEmail,
  validatePassword,
  validateCommonField,
  checkRequired,
  checkPhone,
  checkEmail,
  checkLoginCode,
  checkPassword,
  checkDate,
  TODAY,
} from "../validateCommon";

const dateKey = (d: Date): string => {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

const offsetDay = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return dateKey(d);
};

describe("validateCommon.ts", () => {
  describe("1. isBlank", () => {
    test.each([
      [undefined, true],
      [null, true],
      ["", true],
      ["   ", true],
      ["\t\n", true],
      [" ", true],
      ["a", false],
      ["0", false],
      [" a ", false],
    ])("1.%# isBlank(%j) trả về %s", (value, expected) => {
      expect(isBlank(value as any)).toBe(expected);
    });

    test("1.9 chuỗi chỉ gồm ký tự zero-width không được coi là có nội dung", () => {
      expect(isBlank("​​")).toBe(true);
    });
  });

  describe("2. validatePhone", () => {
    test.each([
      "0903123456",
      "0383123456",
      "0583123456",
      "0703123456",
      "0803123456",
      "0903 123 456",
      "0903.123.456",
      "090-312-3456",
      "(090) 312 3456",
      "+84903123456",
      "84903123456",
      "+84 903 123 456",
      "02838221234",
      "(028) 3822 1234",
      "+842838221234",
      "  0903123456  ",
    ])("2.%# số hợp lệ '%s' không có lỗi", (phone) => {
      expect(validatePhone(phone)).toBeUndefined();
    });

    test.each([
      ["0123456789", "đầu 01 đã bỏ"],
      ["0403123456", "đầu 04 không tồn tại"],
      ["0603123456", "đầu 06 không tồn tại"],
      ["090312345", "thiếu 1 số (9 số)"],
      ["09031234567", "thừa 1 số (11 số, đầu di động)"],
      ["0283822123", "máy bàn thiếu số"],
      ["028382212345", "máy bàn thừa số"],
      ["903123456", "thiếu số 0 đầu"],
      ["+840903123456", "có cả 84 và 0"],
      ["+85903123456", "sai mã quốc gia"],
      ["0903abc456", "chứa chữ"],
      ["090+3123456", "dấu + nằm giữa"],
      ["0903_123_456", "dấu gạch dưới"],
      ["0903/123/456", "dấu gạch chéo"],
      ["０９０３１２３４５６", "chữ số full-width"],
      ["abcdefghij", "toàn chữ"],
      ["-", "chỉ có dấu gạch"],
      ["...", "chỉ có dấu chấm"],
      ["()", "chỉ có ngoặc"],
    ])("2.%# số không hợp lệ '%s' (%s) phải có lỗi", (phone) => {
      expect(validatePhone(phone)).toEqual(expect.any(String));
    });

    test.each([undefined, null, "", "   "])(
      "2.%# giá trị rỗng %j không báo lỗi (để checkRequired lo)",
      (v) => {
        expect(validatePhone(v as any)).toBeUndefined();
      },
    );

    test("2.x thông báo lỗi có ví dụ số hợp lệ", () => {
      expect(validatePhone("123")).toContain("0903123456");
    });
  });

  describe("3. validateEmail", () => {
    test.each([
      "abc@gmail.com",
      "ABC@GMAIL.COM",
      "a.b@gmail.com",
      "a_b-c@gmail.com",
      "user+tag@gmail.com",
      "user@sub.domain.co.uk",
      "user123@domain123.vn",
      "  abc@gmail.com  ",
    ])("3.%# email hợp lệ '%s' không có lỗi", (email) => {
      expect(validateEmail(email)).toBeUndefined();
    });

    test.each([
      ["abc", "không có @"],
      ["abc@", "thiếu domain"],
      ["@gmail.com", "thiếu phần tên"],
      ["abc@gmail", "thiếu TLD"],
      ["abc@gmail.c", "TLD 1 ký tự"],
      ["abc@@gmail.com", "hai dấu @"],
      ["a@b@gmail.com", "nhiều dấu @"],
      ["ab c@gmail.com", "có khoảng trắng trong tên"],
      ["abc@gm ail.com", "có khoảng trắng trong domain"],
      ["abc@gmail.com.", "kết thúc bằng dấu chấm"],
      ["abc@.com", "domain bắt đầu bằng dấu chấm"],
      ["abc@gmail.123", "TLD là số"],
      ["người@gmail.com", "ký tự có dấu"],
      ["abc,def@gmail.com", "dấu phẩy"],
      ["abc@gmail.com abc@gmail.com", "hai email dính nhau"],
    ])("3.%# email sai '%s' (%s) phải có lỗi", (email) => {
      expect(validateEmail(email)).toEqual(expect.any(String));
    });

    test.each([
      ["a..b@gmail.com", "hai dấu chấm liên tiếp ở phần tên"],
      [".abc@gmail.com", "phần tên bắt đầu bằng dấu chấm"],
      ["abc.@gmail.com", "phần tên kết thúc bằng dấu chấm"],
      ["abc@gmail..com", "hai dấu chấm liên tiếp ở domain"],
      ["abc@-gmail.com", "domain bắt đầu bằng dấu gạch"],
      ["abc@gmail-.com", "nhãn domain kết thúc bằng dấu gạch"],
    ])("3.%# email sai chuẩn '%s' (%s) phải có lỗi", (email) => {
      expect(validateEmail(email)).toEqual(expect.any(String));
    });

    test("3.x phần tên dài quá 64 ký tự phải có lỗi", () => {
      expect(validateEmail(`${"a".repeat(65)}@gmail.com`)).toEqual(
        expect.any(String),
      );
    });

    test.each([undefined, null, "", "   "])(
      "3.%# giá trị rỗng %j không báo lỗi",
      (v) => {
        expect(validateEmail(v as any)).toBeUndefined();
      },
    );
  });

  describe("4. validatePassword", () => {
    test("4.1 đúng 6 ký tự hợp lệ (biên dưới)", () => {
      expect(validatePassword("abcdef")).toBeUndefined();
    });

    test("4.2 5 ký tự báo lỗi (sát biên)", () => {
      expect(validatePassword("abcde")).toBe(
        "Mật khẩu phải có ít nhất 6 ký tự",
      );
    });

    test("4.3 minLength tùy chỉnh được áp dụng vào thông báo", () => {
      expect(validatePassword("abcdefg", 8)).toBe(
        "Mật khẩu phải có ít nhất 8 ký tự",
      );
      expect(validatePassword("abcdefgh", 8)).toBeUndefined();
    });

    test("4.4 không trim: mật khẩu có khoảng trắng ở đầu và cuối vẫn tính độ dài", () => {
      expect(validatePassword(" abcd ")).toBeUndefined();
    });

    test.each([undefined, null, ""])(
      "4.%# giá trị rỗng %j không báo lỗi",
      (v) => {
        expect(validatePassword(v as any)).toBeUndefined();
      },
    );
  });

  describe("5. TODAY", () => {
    test("5.1 TODAY có định dạng YYYY-MM-DD", () => {
      expect(TODAY).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    test("5.2 TODAY bằng ngày hiện tại theo giờ máy", () => {
      expect(TODAY).toBe(dateKey(new Date()));
    });
  });

  describe("6. validateCommonField - nhận diện theo tên trường", () => {
    describe("6.1 số điện thoại", () => {
      test.each([
        "phone",
        "Phone",
        "companyPhone",
        "leaderPhone",
        "contactPhone",
        "PHONE",
      ])("6.1.%# trường '%s' được kiểm tra như số điện thoại", (name) => {
        expect(validateCommonField(name, "123")).toEqual(expect.any(String));
        expect(validateCommonField(name, "0903123456")).toBeUndefined();
      });
    });

    describe("6.2 email", () => {
      test.each(["email", "Email", "leaderEmail", "contactEmail"])(
        "6.2.%# trường '%s' được kiểm tra như email",
        (name) => {
          expect(validateCommonField(name, "abc")).toEqual(expect.any(String));
          expect(validateCommonField(name, "abc@gmail.com")).toBeUndefined();
        },
      );

      test("6.2.x trường emailRegion không bị kiểm tra như email", () => {
        expect(validateCommonField("emailRegion", "abc")).toBeUndefined();
      });
    });

    describe("6.3 mã đăng nhập / mã đối tác", () => {
      test.each([
        ["loginCode", "Mã đăng nhập"],
        ["partnerCode", "Mã đối tác"],
      ])("6.3.%# %s báo lỗi với nhãn '%s'", (name, label) => {
        expect(validateCommonField(name, "ab cd")).toBe(
          `${label} không được chứa khoảng trắng hoặc ký tự đặc biệt`,
        );
        expect(validateCommonField(name, "ab_cd-01.x")).toBeUndefined();
      });

      test.each(["ab cd", "ab@cd", "ab#cd", "ab/cd", "người", "ab\tcd", "a,b"])(
        "6.3.x mã '%s' không hợp lệ",
        (code) => {
          expect(validateCommonField("loginCode", code)).toEqual(
            expect.any(String),
          );
        },
      );

      test.each([".", "..", "-", "---", "._-"])(
        "6.3.y mã chỉ gồm ký tự đặc biệt '%s' phải có lỗi",
        (code) => {
          expect(validateCommonField("loginCode", code)).toEqual(
            expect.any(String),
          );
        },
      );

      test("6.3.z mã có khoảng trắng ở đầu hoặc cuối phải có lỗi", () => {
        expect(validateCommonField("loginCode", " abc")).toEqual(
          expect.any(String),
        );
        expect(validateCommonField("loginCode", "abc ")).toEqual(
          expect.any(String),
        );
      });
    });

    describe("6.4 mật khẩu", () => {
      test("6.4.1 trường password dùng minLength mặc định 6", () => {
        expect(validateCommonField("password", "12345")).toEqual(
          expect.any(String),
        );
        expect(validateCommonField("password", "123456")).toBeUndefined();
      });
    });

    describe("6.5 ngày tháng", () => {
      test.each([
        ["birthday", "Ngày sinh"],
        ["dateOfBirth", "Ngày sinh"],
        ["foundedDate", "Ngày thành lập"],
      ])("6.5.%# %s dùng nhãn '%s'", (name, label) => {
        expect(validateCommonField(name, offsetDay(1))).toBe(
          `${label} không được lớn hơn ngày hiện tại`,
        );
        expect(validateCommonField(name, offsetDay(0))).toBeUndefined();
        expect(validateCommonField(name, offsetDay(-1))).toBeUndefined();
      });

      test("6.5.x ngày quá xa trong tương lai vẫn báo lỗi", () => {
        expect(validateCommonField("birthday", "9999-12-31")).toEqual(
          expect.any(String),
        );
      });

      test("6.5.y ngày cách đây rất lâu hợp lệ", () => {
        expect(validateCommonField("birthday", "1900-01-01")).toBeUndefined();
      });

      test("6.5.z ngày hôm nay kèm giờ (ISO datetime) không bị coi là tương lai", () => {
        const todayWithTime = `${dateKey(new Date())}T00:00:00.000Z`;
        expect(validateCommonField("birthday", todayWithTime)).toBeUndefined();
      });

      test("6.5.v chuỗi không phải ngày không được coi là hợp lệ", () => {
        expect(validateCommonField("birthday", "abc")).toEqual(
          expect.any(String),
        );
      });
    });

    describe("6.6 trường không được nhận diện", () => {
      test.each(["name", "address", "taxCode", "website", "", "random"])(
        "6.6.%# trường '%s' luôn trả về undefined",
        (name) => {
          expect(
            validateCommonField(name, "bất kỳ giá trị nào"),
          ).toBeUndefined();
        },
      );
    });

    test("6.7 giá trị null hoặc undefined không làm hàm bị lỗi", () => {
      ["phone", "email", "loginCode", "password", "birthday"].forEach((n) => {
        expect(() => validateCommonField(n, null)).not.toThrow();
        expect(() => validateCommonField(n, undefined)).not.toThrow();
        expect(validateCommonField(n, null)).toBeUndefined();
      });
    });

    test("6.8 giá trị không phải chuỗi (số) không làm hàm bị lỗi", () => {
      expect(() => validateCommonField("phone", 903123456)).not.toThrow();
    });
  });

  describe("7. checkRequired", () => {
    test("7.1 giá trị rỗng ghi lỗi mặc định", () => {
      const errors: Errors = {};
      checkRequired(errors, "name", "");
      expect(errors).toEqual({ name: "Trường này là bắt buộc" });
    });

    test.each([undefined, null, "   ", "\n"])(
      "7.%# giá trị %j bị coi là rỗng",
      (v) => {
        const errors: Errors = {};
        checkRequired(errors, "name", v as any);
        expect(errors.name).toBeDefined();
      },
    );

    test("7.5 có giá trị thì không ghi lỗi", () => {
      const errors: Errors = {};
      checkRequired(errors, "name", "abc");
      expect(errors).toEqual({});
    });

    test("7.6 chuỗi '0' là giá trị hợp lệ", () => {
      const errors: Errors = {};
      checkRequired(errors, "qty", "0");
      expect(errors).toEqual({});
    });

    test("7.7 thông báo tùy chỉnh được dùng", () => {
      const errors: Errors = {};
      checkRequired(errors, "name", "", "Vui lòng nhập tên");
      expect(errors.name).toBe("Vui lòng nhập tên");
    });

    test("7.8 chỉ ghi vào đúng key, không đụng key khác", () => {
      const errors: Errors = { other: "lỗi cũ" };
      checkRequired(errors, "name", "");
      expect(errors).toEqual({
        other: "lỗi cũ",
        name: "Trường này là bắt buộc",
      });
    });

    test("7.9 giá trị hợp lệ không xóa lỗi đã có ở key đó", () => {
      const errors: Errors = { name: "lỗi cũ" };
      checkRequired(errors, "name", "abc");
      expect(errors.name).toBe("lỗi cũ");
    });
  });

  describe("8. checkPhone / checkEmail / checkLoginCode / checkPassword", () => {
    test("8.1 checkPhone ghi lỗi vào đúng key khi sai", () => {
      const errors: Errors = {};
      checkPhone(errors, "phone", "123");
      expect(errors.phone).toContain("Số điện thoại");
    });

    test("8.2 checkPhone không ghi gì khi hợp lệ hoặc rỗng", () => {
      const errors: Errors = {};
      checkPhone(errors, "phone", "0903123456");
      checkPhone(errors, "phone2", "");
      checkPhone(errors, "phone3", null);
      expect(errors).toEqual({});
    });

    test("8.3 checkEmail ghi lỗi khi sai", () => {
      const errors: Errors = {};
      checkEmail(errors, "email", "abc");
      expect(errors.email).toContain("Email");
    });

    test("8.4 checkEmail không ghi gì khi hợp lệ hoặc rỗng", () => {
      const errors: Errors = {};
      checkEmail(errors, "email", "abc@gmail.com");
      checkEmail(errors, "email2", undefined);
      expect(errors).toEqual({});
    });

    test("8.5 checkLoginCode dùng nhãn mặc định", () => {
      const errors: Errors = {};
      checkLoginCode(errors, "loginCode", "a b");
      expect(errors.loginCode).toBe(
        "Mã đăng nhập không được chứa khoảng trắng hoặc ký tự đặc biệt",
      );
    });

    test("8.6 checkLoginCode dùng nhãn tùy chỉnh", () => {
      const errors: Errors = {};
      checkLoginCode(errors, "code", "a b", "Mã đối tác");
      expect(errors.code).toBe(
        "Mã đối tác không được chứa khoảng trắng hoặc ký tự đặc biệt",
      );
    });

    test("8.7 checkPassword dùng minLength mặc định và tùy chỉnh", () => {
      const errors: Errors = {};
      checkPassword(errors, "p1", "12345");
      checkPassword(errors, "p2", "1234567", 8);
      checkPassword(errors, "p3", "123456");
      expect(Object.keys(errors).sort()).toEqual(["p1", "p2"]);
      expect(errors.p2).toBe("Mật khẩu phải có ít nhất 8 ký tự");
    });
  });

  describe("9. checkDate", () => {
    test("9.1 ngày tương lai ghi lỗi mặc định", () => {
      const errors: Errors = {};
      checkDate(errors, "birthday", offsetDay(1));
      expect(errors.birthday).toBe("Ngày không được lớn hơn ngày hiện tại");
    });

    test("9.2 ngày hôm nay và quá khứ hợp lệ", () => {
      const errors: Errors = {};
      checkDate(errors, "a", offsetDay(0));
      checkDate(errors, "b", offsetDay(-1));
      checkDate(errors, "c", "2000-01-01");
      expect(errors).toEqual({});
    });

    test("9.3 thông báo tùy chỉnh được dùng", () => {
      const errors: Errors = {};
      checkDate(errors, "d", "9999-01-01", "Ngày sai");
      expect(errors.d).toBe("Ngày sai");
    });

    test.each([undefined, null, "", "   "])(
      "9.%# giá trị rỗng %j không ghi lỗi",
      (v) => {
        const errors: Errors = {};
        checkDate(errors, "d", v as any);
        expect(errors).toEqual({});
      },
    );

    test("9.8 ngày hôm nay kèm giờ không bị coi là tương lai", () => {
      const errors: Errors = {};
      checkDate(errors, "d", `${dateKey(new Date())}T08:30:00`);
      expect(errors).toEqual({});
    });

    test("9.9 chuỗi không phải ngày phải ghi lỗi", () => {
      const errors: Errors = {};
      checkDate(errors, "d", "không phải ngày");
      expect(errors.d).toBeDefined();
    });
  });

  describe("10. Kết hợp nhiều check trên cùng một form", () => {
    test("10.1 trường bắt buộc để trống chỉ có lỗi bắt buộc, không thêm lỗi định dạng", () => {
      const errors: Errors = {};
      checkRequired(errors, "email", "");
      checkEmail(errors, "email", "");
      expect(errors).toEqual({ email: "Trường này là bắt buộc" });
    });

    test("10.2 lỗi định dạng ghi đè lỗi bắt buộc khi giá trị sai và không rỗng", () => {
      const errors: Errors = {};
      checkRequired(errors, "email", "abc");
      checkEmail(errors, "email", "abc");
      expect(errors.email).toContain("Email");
    });
  });

  describe("11. TODAY khi ứng dụng mở qua nửa đêm", () => {
    beforeEach(() => {
      jest.useFakeTimers("modern");
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test("11.1 sang ngày mới thì ngày mới được coi là hôm nay, không phải tương lai", () => {
      jest.setSystemTime(new Date(2030, 0, 1, 23, 59, 0));
      let mod: typeof import("../validateCommon");
      jest.isolateModules(() => {
        mod = require("../validateCommon");
      });
      jest.setSystemTime(new Date(2030, 0, 2, 0, 1, 0));
      expect(
        mod!.validateCommonField("birthday", "2030-01-02"),
      ).toBeUndefined();
    });

    test("11.2 sang ngày mới thì checkDate cũng không coi hôm nay là tương lai", () => {
      jest.setSystemTime(new Date(2030, 0, 1, 23, 59, 0));
      let mod: typeof import("../validateCommon");
      jest.isolateModules(() => {
        mod = require("../validateCommon");
      });
      jest.setSystemTime(new Date(2030, 0, 2, 0, 1, 0));
      const errors: Errors = {};
      mod!.checkDate(errors, "d", "2030-01-02");
      expect(errors).toEqual({});
    });
  });
});
