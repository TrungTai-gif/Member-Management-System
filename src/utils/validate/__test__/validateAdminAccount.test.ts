import {
  validateAdminAccount,
  validateAdminAccountField,
  type AdminAccountFormValues,
} from "../validateAdminAccount";

const makeForm = (
  overrides: Partial<AdminAccountFormValues> = {},
): AdminAccountFormValues => ({
  username: "admin01",
  fullName: "Nguyễn Văn An",
  email: "an.nguyen@hca.vn",
  phone: "0903123456",
  password: "Matkhau123",
  confirmPassword: "Matkhau123",
  roleId: "1",
  status: "1",
  ...overrides,
});

const FIELDS: (keyof AdminAccountFormValues)[] = [
  "username",
  "fullName",
  "email",
  "phone",
  "password",
  "confirmPassword",
  "roleId",
  "status",
];

describe("validateAdminAccount.ts", () => {
  describe("1. validateAdminAccount - tạo mới", () => {
    test("1.1 form hợp lệ không có lỗi", () => {
      expect(validateAdminAccount(makeForm(), true)).toEqual({});
    });

    test("1.2 để trống tất cả báo đúng thông báo bắt buộc", () => {
      const errors = validateAdminAccount(
        makeForm({
          username: "",
          fullName: "",
          email: "",
          phone: "",
          password: "",
          confirmPassword: "",
          roleId: "",
          status: "",
        }),
        true,
      );
      expect(errors).toEqual({
        username: "Vui lòng nhập tên đăng nhập.",
        fullName: "Vui lòng nhập tên người dùng.",
        email: "Vui lòng nhập email người dùng.",
        phone: "Vui lòng nhập số điện thoại.",
        password: "Vui lòng nhập mật khẩu.",
        confirmPassword: "Vui lòng xác nhận mật khẩu.",
        roleId: "Vui lòng chọn vai trò.",
        status: "Vui lòng chọn trạng thái.",
      });
    });

    test("1.3 chỉ có khoảng trắng / tab / xuống dòng bị coi là chưa nhập", () => {
      const errors = validateAdminAccount(
        makeForm({
          username: " ",
          fullName: "\t",
          email: "\n",
          phone: "  ",
          password: "        ",
          confirmPassword: "        ",
          roleId: " ",
          status: " ",
        }),
        true,
      );
      expect(Object.keys(errors).sort()).toEqual([...FIELDS].sort());
    });

    test("1.4 chỉ có ký tự zero-width bị coi là chưa nhập", () => {
      const errors = validateAdminAccount(
        makeForm({ fullName: "\u200b\u200b", username: "\ufeff" }),
        true,
      );
      expect(errors.fullName).toBe("Vui lòng nhập tên người dùng.");
      expect(errors.username).toBe("Vui lòng nhập tên đăng nhập.");
    });

    test.each(["abc", "a@", "@hca.vn", "a@hca", "a b@hca.vn"])(
      "1.5.%# email sai '%s' báo lỗi định dạng",
      (email) => {
        const errors = validateAdminAccount(makeForm({ email }), true);
        expect(Object.keys(errors)).toEqual(["email"]);
        expect(errors.email).not.toBe("Vui lòng nhập email người dùng.");
      },
    );

    test.each(["123", "0903abc456", "090312345", "1900636363"])(
      "1.6.%# số điện thoại sai '%s' báo lỗi định dạng",
      (phone) => {
        const errors = validateAdminAccount(makeForm({ phone }), true);
        expect(Object.keys(errors)).toEqual(["phone"]);
        expect(errors.phone).not.toBe("Vui lòng nhập số điện thoại.");
      },
    );

    test("1.7 email và số điện thoại có khoảng trắng đầu cuối vẫn hợp lệ", () => {
      expect(
        validateAdminAccount(
          makeForm({ email: "  an@hca.vn  ", phone: "  0903123456  " }),
          true,
        ),
      ).toEqual({});
    });

    test("1.8 mật khẩu đúng 8 ký tự hợp lệ, 7 ký tự báo lỗi", () => {
      expect(
        validateAdminAccount(
          makeForm({ password: "Abcdef12", confirmPassword: "Abcdef12" }),
          true,
        ),
      ).toEqual({});
      const errors = validateAdminAccount(
        makeForm({ password: "Abcde12", confirmPassword: "Abcde12" }),
        true,
      );
      expect(Object.keys(errors)).toEqual(["password"]);
      expect(errors.password).toContain("8");
    });

    test("1.9 mật khẩu xác nhận không khớp", () => {
      const errors = validateAdminAccount(
        makeForm({ confirmPassword: "Matkhau124" }),
        true,
      );
      expect(Object.keys(errors)).toEqual(["confirmPassword"]);
      expect(errors.confirmPassword).toContain("không khớp");
    });

    test("1.10 mật khẩu xác nhận phân biệt hoa thường", () => {
      const errors = validateAdminAccount(
        makeForm({ password: "Matkhau123", confirmPassword: "matkhau123" }),
        true,
      );
      expect(errors.confirmPassword).toContain("không khớp");
    });

    test("1.11 mật khẩu có khoảng trắng đầu/cuối và xác nhận giống hệt thì khớp", () => {
      expect(
        validateAdminAccount(
          makeForm({
            password: " Matkhau123 ",
            confirmPassword: " Matkhau123 ",
          }),
          true,
        ),
      ).toEqual({});
    });

    test("1.12 mật khẩu để trống chỉ báo lỗi bắt buộc, không báo thêm lỗi độ dài hoặc không khớp", () => {
      const errors = validateAdminAccount(
        makeForm({ password: "", confirmPassword: "Matkhau123" }),
        true,
      );
      expect(errors.password).toBe("Vui lòng nhập mật khẩu.");
      expect(errors.confirmPassword).toBeUndefined();
    });

    test("1.13 trạng thái '0' (ngưng hoạt động) là giá trị hợp lệ", () => {
      expect(validateAdminAccount(makeForm({ status: "0" }), true)).toEqual({});
    });

    test("1.14 tên đăng nhập chứa khoảng trắng ở giữa phải báo lỗi", () => {
      expect(
        validateAdminAccount(makeForm({ username: "admin 01" }), true).username,
      ).toEqual(expect.any(String));
    });
  });

  describe("2. validateAdminAccount - chỉnh sửa", () => {
    test("2.1 không đổi mật khẩu thì không cần nhập mật khẩu", () => {
      expect(
        validateAdminAccount(
          makeForm({ password: "", confirmPassword: "" }),
          false,
        ),
      ).toEqual({});
    });

    test("2.2 không bắt buộc tên đăng nhập khi chỉnh sửa", () => {
      expect(
        validateAdminAccount(
          makeForm({ username: "", password: "", confirmPassword: "" }),
          false,
        ).username,
      ).toBeUndefined();
    });

    test("2.3 các trường còn lại vẫn bắt buộc khi chỉnh sửa", () => {
      const errors = validateAdminAccount(
        makeForm({
          fullName: "",
          email: "",
          phone: "",
          roleId: "",
          status: "",
          password: "",
          confirmPassword: "",
        }),
        false,
      );
      expect(Object.keys(errors).sort()).toEqual(
        ["email", "fullName", "phone", "roleId", "status"].sort(),
      );
    });

    test("2.4 chỉ nhập mật khẩu mới, thiếu nhập lại thì báo lỗi ở confirmPassword", () => {
      const errors = validateAdminAccount(
        makeForm({ password: "Matkhau999", confirmPassword: "" }),
        false,
      );
      expect(Object.keys(errors)).toEqual(["confirmPassword"]);
      expect(errors.confirmPassword).toBe("Vui lòng nhập lại mật khẩu mới.");
    });

    test("2.5 chỉ nhập nhập lại, thiếu mật khẩu mới thì báo lỗi ở password", () => {
      const errors = validateAdminAccount(
        makeForm({ password: "", confirmPassword: "Matkhau999" }),
        false,
      );
      expect(errors.password).toBe("Vui lòng nhập mật khẩu mới.");
    });

    test("2.6 mật khẩu mới ngắn hơn 8 ký tự báo lỗi", () => {
      const errors = validateAdminAccount(
        makeForm({ password: "Abc1234", confirmPassword: "Abc1234" }),
        false,
      );
      expect(Object.keys(errors)).toEqual(["password"]);
      expect(errors.password).toContain("8");
    });

    test("2.7 mật khẩu nhập lại không khớp", () => {
      const errors = validateAdminAccount(
        makeForm({ password: "Matkhau999", confirmPassword: "Matkhau998" }),
        false,
      );
      expect(Object.keys(errors)).toEqual(["confirmPassword"]);
      expect(errors.confirmPassword).toContain("không khớp");
    });

    test("2.8 đổi mật khẩu hợp lệ không có lỗi", () => {
      expect(
        validateAdminAccount(
          makeForm({ password: "Matkhau999", confirmPassword: "Matkhau999" }),
          false,
        ),
      ).toEqual({});
    });

    test("2.9 mật khẩu mới chỉ có khoảng trắng bị coi là chưa nhập", () => {
      const errors = validateAdminAccount(
        makeForm({ password: "        ", confirmPassword: "" }),
        false,
      );
      expect(errors.password).toBe("Vui lòng nhập mật khẩu mới.");
    });
  });

  describe("3. validateAdminAccount - tính chất chung", () => {
    test("3.1 nhiều lỗi cùng lúc được báo đồng thời", () => {
      const errors = validateAdminAccount(
        makeForm({ fullName: "", email: "x", phone: "1", roleId: "" }),
        true,
      );
      expect(Object.keys(errors).sort()).toEqual(
        ["email", "fullName", "phone", "roleId"].sort(),
      );
    });

    test.each([true, false])(
      "3.2.%# form thiếu hẳn các trường (undefined) không được làm hàm văng exception (creating=%j)",
      (creating) => {
        expect(() => validateAdminAccount({} as any, creating)).not.toThrow();
      },
    );

    test("3.3 không làm thay đổi dữ liệu truyền vào", () => {
      const values = makeForm({ fullName: "", password: "1" });
      const snapshot = { ...values };
      validateAdminAccount(values, true);
      expect(values).toEqual(snapshot);
    });

    test("3.4 hai lần gọi liên tiếp không ảnh hưởng lẫn nhau", () => {
      validateAdminAccount(makeForm({ fullName: "" }), true);
      expect(validateAdminAccount(makeForm(), true)).toEqual({});
    });
  });

  describe("4. validateAdminAccountField - từng trường", () => {
    test("4.1 username: tạo mới bắt buộc, chỉnh sửa không bắt buộc", () => {
      expect(validateAdminAccountField("username", "", makeForm(), true)).toBe(
        "Vui lòng nhập tên đăng nhập.",
      );
      expect(
        validateAdminAccountField("username", "  ", makeForm(), true),
      ).toBe("Vui lòng nhập tên đăng nhập.");
      expect(
        validateAdminAccountField("username", "", makeForm(), false),
      ).toBeUndefined();
    });

    test.each([
      ["fullName", "Vui lòng nhập tên người dùng."],
      ["email", "Vui lòng nhập email người dùng."],
      ["phone", "Vui lòng nhập số điện thoại."],
      ["roleId", "Vui lòng chọn vai trò."],
      ["status", "Vui lòng chọn trạng thái."],
    ])("4.2.%# trường '%s' để trống báo bắt buộc", (field, message) => {
      expect(validateAdminAccountField(field, "", makeForm(), true)).toBe(
        message,
      );
      expect(validateAdminAccountField(field, "   ", makeForm(), false)).toBe(
        message,
      );
    });

    test("4.3 email đúng và sai định dạng", () => {
      expect(
        validateAdminAccountField("email", "an@hca.vn", makeForm(), true),
      ).toBeUndefined();
      expect(
        validateAdminAccountField("email", "abc", makeForm(), true),
      ).toEqual(expect.any(String));
    });

    test("4.4 phone đúng và sai định dạng", () => {
      expect(
        validateAdminAccountField("phone", "0903123456", makeForm(), true),
      ).toBeUndefined();
      expect(
        validateAdminAccountField("phone", "123", makeForm(), true),
      ).toEqual(expect.any(String));
    });

    test("4.5 password khi tạo mới: bắt buộc và tối thiểu 8 ký tự", () => {
      expect(validateAdminAccountField("password", "", makeForm(), true)).toBe(
        "Vui lòng nhập mật khẩu.",
      );
      expect(
        validateAdminAccountField("password", "Abc1234", makeForm(), true),
      ).toContain("8");
      expect(
        validateAdminAccountField("password", "Abcd1234", makeForm(), true),
      ).toBeUndefined();
    });

    test("4.6 password khi chỉnh sửa: để trống cả hai ô thì không báo lỗi", () => {
      expect(
        validateAdminAccountField(
          "password",
          "",
          makeForm({ password: "", confirmPassword: "" }),
          false,
        ),
      ).toBeUndefined();
    });

    test("4.7 password khi chỉnh sửa: đã nhập ô nhập lại mà để trống mật khẩu mới thì báo bắt buộc", () => {
      expect(
        validateAdminAccountField(
          "password",
          "",
          makeForm({ password: "", confirmPassword: "Matkhau999" }),
          false,
        ),
      ).toBe("Vui lòng nhập mật khẩu mới.");
    });

    test("4.8 password khi chỉnh sửa: nhập ngắn hơn 8 ký tự báo lỗi", () => {
      expect(
        validateAdminAccountField(
          "password",
          "Abc1234",
          makeForm({ password: "Abc1234", confirmPassword: "" }),
          false,
        ),
      ).toContain("8");
    });

    test("4.9 confirmPassword khi tạo mới: bắt buộc và phải khớp", () => {
      const values = makeForm({ password: "Matkhau123" });
      expect(
        validateAdminAccountField("confirmPassword", "", values, true),
      ).toBe("Vui lòng xác nhận mật khẩu.");
      expect(
        validateAdminAccountField(
          "confirmPassword",
          "Matkhau124",
          values,
          true,
        ),
      ).toContain("không khớp");
      expect(
        validateAdminAccountField(
          "confirmPassword",
          "Matkhau123",
          values,
          true,
        ),
      ).toBeUndefined();
    });

    test("4.10 confirmPassword khi tạo mới: mật khẩu có khoảng trắng cuối và xác nhận giống hệt thì khớp", () => {
      const values = makeForm({ password: "Matkhau123 " });
      expect(
        validateAdminAccountField(
          "confirmPassword",
          "Matkhau123 ",
          values,
          true,
        ),
      ).toBeUndefined();
    });

    test("4.11 confirmPassword khi tạo mới: mật khẩu chưa nhập thì chưa báo không khớp", () => {
      expect(
        validateAdminAccountField(
          "confirmPassword",
          "Matkhau123",
          makeForm({ password: "" }),
          true,
        ),
      ).toBeUndefined();
    });

    test("4.12 confirmPassword khi chỉnh sửa: để trống cả hai ô thì không báo lỗi", () => {
      expect(
        validateAdminAccountField(
          "confirmPassword",
          "",
          makeForm({ password: "", confirmPassword: "" }),
          false,
        ),
      ).toBeUndefined();
    });

    test("4.13 confirmPassword khi chỉnh sửa: đã nhập mật khẩu mới mà để trống ô nhập lại thì báo lỗi", () => {
      expect(
        validateAdminAccountField(
          "confirmPassword",
          "",
          makeForm({ password: "Matkhau999", confirmPassword: "" }),
          false,
        ),
      ).toBe("Vui lòng nhập lại mật khẩu mới.");
    });

    test("4.14 confirmPassword khi chỉnh sửa: không khớp", () => {
      expect(
        validateAdminAccountField(
          "confirmPassword",
          "Matkhau998",
          makeForm({ password: "Matkhau999" }),
          false,
        ),
      ).toContain("không khớp");
    });

    test.each(["unknown", "", "avatar"])(
      "4.15.%# trường '%s' không có luật",
      (field) => {
        expect(
          validateAdminAccountField(field, "bất kỳ", makeForm(), true),
        ).toBeUndefined();
      },
    );

    test.each([undefined, null])(
      "4.16.%# giá trị %j không được làm hàm văng exception",
      (value) => {
        FIELDS.forEach((field) => {
          expect(() =>
            validateAdminAccountField(field, value as any, makeForm(), true),
          ).not.toThrow();
        });
      },
    );
  });

  describe("5. Nhất quán giữa kiểm tra từng trường và kiểm tra khi submit", () => {
    const states: [string, Partial<AdminAccountFormValues>, boolean][] = [
      ["tạo mới, form hợp lệ", {}, true],
      [
        "tạo mới, để trống tất cả",
        {
          username: "",
          fullName: "",
          email: "",
          phone: "",
          password: "",
          confirmPassword: "",
          roleId: "",
          status: "",
        },
        true,
      ],
      [
        "tạo mới, mật khẩu ngắn và không khớp",
        { password: "Abc123", confirmPassword: "Abc124" },
        true,
      ],
      [
        "tạo mới, mật khẩu có khoảng trắng cuối giống hệt xác nhận",
        { password: "Matkhau123 ", confirmPassword: "Matkhau123 " },
        true,
      ],
      [
        "tạo mới, email và số điện thoại sai",
        { email: "abc", phone: "123" },
        true,
      ],
      [
        "chỉnh sửa, không đổi mật khẩu",
        { password: "", confirmPassword: "" },
        false,
      ],
      [
        "chỉnh sửa, chỉ nhập mật khẩu mới",
        { password: "Matkhau999", confirmPassword: "" },
        false,
      ],
      [
        "chỉnh sửa, chỉ nhập ô nhập lại",
        { password: "", confirmPassword: "Matkhau999" },
        false,
      ],
      [
        "chỉnh sửa, mật khẩu mới không khớp",
        { password: "Matkhau999", confirmPassword: "Matkhau998" },
        false,
      ],
      [
        "chỉnh sửa, mật khẩu mới ngắn",
        { password: "Abc123", confirmPassword: "Abc123" },
        false,
      ],
      [
        "chỉnh sửa, mật khẩu mới chỉ có khoảng trắng",
        { password: "        ", confirmPassword: "" },
        false,
      ],
    ];

    test.each(states)("5.%# %s", (_name, overrides, creating) => {
      const values = makeForm(overrides);
      const submitErrors = validateAdminAccount(values, creating);
      FIELDS.forEach((field) => {
        expect([
          field,
          validateAdminAccountField(field, values[field], values, creating),
        ]).toEqual([field, submitErrors[field]]);
      });
    });
  });
});
