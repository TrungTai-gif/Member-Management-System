import type { CommitteeMemberFormState } from "../../../types/typesCommittee";
import {
  validateCommittee,
  validateCommitteeField,
} from "../validateCommittee";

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

const makeForm = (
  overrides: Partial<CommitteeMemberFormState> = {},
): CommitteeMemberFormState => ({
  loginCode: "BCH001",
  cardCode: "",
  fullName: "Nguyễn Văn A",
  dateOfBirth: "1985-06-15",
  gender: "male",
  phone: "0903123456",
  email: "a@gmail.com",
  organisationName: "",
  organisationRole: "",
  position: "Chủ tịch",
  terms: ["2023-2028"],
  attendanceRight: "",
  activityStatus: "",
  avatar: "",
  ...overrides,
});

describe("validateCommittee.ts", () => {
  describe("1. validateCommitteeField", () => {
    test("1.1 loginCode không được chứa khoảng trắng", () => {
      expect(validateCommitteeField("loginCode", "BCH 001")).toBe(
        "Mã đăng nhập không được chứa khoảng trắng hoặc ký tự đặc biệt",
      );
      expect(validateCommitteeField("loginCode", "BCH001")).toBeUndefined();
    });

    test("1.2 phone và email được kiểm tra định dạng", () => {
      expect(validateCommitteeField("phone", "abc")).toEqual(
        expect.any(String),
      );
      expect(validateCommitteeField("email", "abc")).toEqual(
        expect.any(String),
      );
      expect(validateCommitteeField("phone", "0903123456")).toBeUndefined();
      expect(validateCommitteeField("email", "a@gmail.com")).toBeUndefined();
    });

    test("1.3 dateOfBirth trong tương lai báo lỗi với nhãn 'Ngày sinh'", () => {
      expect(validateCommitteeField("dateOfBirth", offsetDay(1))).toBe(
        "Ngày sinh không được lớn hơn ngày hiện tại",
      );
      expect(
        validateCommitteeField("dateOfBirth", offsetDay(0)),
      ).toBeUndefined();
      expect(
        validateCommitteeField("dateOfBirth", "1980-01-01"),
      ).toBeUndefined();
    });

    test("1.4 password ngắn hơn 6 ký tự báo lỗi", () => {
      expect(validateCommitteeField("password", "12345")).toBe(
        "Mật khẩu phải có ít nhất 6 ký tự",
      );
      expect(validateCommitteeField("password", "123456")).toBeUndefined();
    });

    describe("nhiệm kỳ (terms)", () => {
      test("1.5 danh sách rỗng báo lỗi", () => {
        expect(validateCommitteeField("terms", [])).toBe(
          "Vui lòng chọn nhiệm kỳ",
        );
      });

      test("1.6 có ít nhất một nhiệm kỳ thì hợp lệ", () => {
        expect(validateCommitteeField("terms", ["2023-2028"])).toBeUndefined();
        expect(
          validateCommitteeField("terms", ["2018-2023", "2023-2028"]),
        ).toBeUndefined();
      });

      test("1.7 danh sách chỉ chứa chuỗi rỗng phải báo lỗi", () => {
        expect(validateCommitteeField("terms", [""])).toBe(
          "Vui lòng chọn nhiệm kỳ",
        );
      });

      test("1.8 danh sách chỉ chứa khoảng trắng phải báo lỗi", () => {
        expect(validateCommitteeField("terms", ["   "])).toBe(
          "Vui lòng chọn nhiệm kỳ",
        );
      });

      test.each([undefined, null])(
        "1.9.%# terms là %j phải báo lỗi giống khi submit",
        (v) => {
          expect(validateCommitteeField("terms", v)).toBe(
            "Vui lòng chọn nhiệm kỳ",
          );
        },
      );
    });

    test.each([
      "fullName",
      "position",
      "gender",
      "organisationName",
      "organisationRole",
      "attendanceRight",
      "activityStatus",
      "cardCode",
    ] as Array<keyof CommitteeMemberFormState>)(
      "1.10.%# trường '%s' không có luật real-time",
      (key) => {
        expect(validateCommitteeField(key, "bất kỳ")).toBeUndefined();
      },
    );

    test("1.11 trường khác 'terms' nhận mảng rỗng không bị báo lỗi nhiệm kỳ", () => {
      expect(validateCommitteeField("fullName", [])).toBeUndefined();
    });

    test.each(["create", "edit", "view"] as const)(
      "1.12.%# kết quả không phụ thuộc mode '%s'",
      (mode) => {
        expect(validateCommitteeField("phone", "abc", mode)).toEqual(
          expect.any(String),
        );
        expect(validateCommitteeField("terms", [], mode)).toBe(
          "Vui lòng chọn nhiệm kỳ",
        );
      },
    );

    test("1.13 giá trị rỗng của các trường chung không báo lỗi", () => {
      expect(validateCommitteeField("phone", "")).toBeUndefined();
      expect(validateCommitteeField("email", "")).toBeUndefined();
      expect(validateCommitteeField("loginCode", "")).toBeUndefined();
      expect(validateCommitteeField("dateOfBirth", "")).toBeUndefined();
    });
  });

  describe("2. validateCommittee", () => {
    test("2.1 form hợp lệ không có lỗi", () => {
      expect(validateCommittee(makeForm())).toEqual({});
    });

    test("2.2 form trống ở chế độ create báo đúng thông báo, chức danh dùng chữ 'chức danh'", () => {
      const errors = validateCommittee(
        makeForm({
          loginCode: "",
          fullName: "",
          dateOfBirth: "",
          gender: "",
          email: "",
          phone: "",
          position: "",
          terms: [],
        }),
        "create",
      );
      expect(errors).toEqual({
        loginCode: "Vui lòng nhập mã đăng nhập",
        fullName: "Vui lòng nhập họ và tên",
        dateOfBirth: "Vui lòng nhập ngày sinh",
        gender: "Vui lòng chọn giới tính",
        email: "Vui lòng nhập địa chỉ email",
        phone: "Vui lòng nhập số điện thoại",
        position: "Vui lòng nhập chức danh",
        terms: "Vui lòng chọn nhiệm kỳ",
      });
    });

    test.each(["edit", "view"] as const)(
      "2.3.%# mode '%s' dùng thông báo 'chức vụ' cho position",
      (mode) => {
        const errors = validateCommittee(makeForm({ position: "" }), mode);
        expect(errors).toEqual({ position: "Vui lòng nhập chức vụ" });
      },
    );

    test("2.4 mode mặc định là create", () => {
      expect(validateCommittee(makeForm({ position: "" }))).toEqual({
        position: "Vui lòng nhập chức danh",
      });
    });

    test("2.5 trường chỉ có khoảng trắng bị coi là chưa nhập", () => {
      const errors = validateCommittee(
        makeForm({
          loginCode: "  ",
          fullName: " ",
          phone: "\t",
          email: "  ",
          position: " ",
          gender: " ",
        }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        [
          "email",
          "fullName",
          "gender",
          "loginCode",
          "phone",
          "position",
        ].sort(),
      );
    });

    test("2.6 mã đăng nhập sai định dạng báo lỗi", () => {
      expect(validateCommittee(makeForm({ loginCode: "BCH 1" }))).toEqual({
        loginCode:
          "Mã đăng nhập không được chứa khoảng trắng hoặc ký tự đặc biệt",
      });
    });

    test("2.7 số điện thoại và email sai định dạng báo lỗi", () => {
      const errors = validateCommittee(
        makeForm({ phone: "123", email: "abc" }),
      );
      expect(errors.phone).toContain("Số điện thoại");
      expect(errors.email).toContain("Email");
    });

    test("2.8 ngày sinh trong tương lai báo lỗi", () => {
      expect(
        validateCommittee(makeForm({ dateOfBirth: offsetDay(1) })),
      ).toEqual({ dateOfBirth: "Ngày sinh không được lớn hơn ngày hiện tại" });
    });

    test("2.9 ngày sinh hôm nay hợp lệ", () => {
      expect(
        validateCommittee(makeForm({ dateOfBirth: offsetDay(0) })),
      ).toEqual({});
    });

    test("2.10 ngày sinh để trống chỉ báo lỗi bắt buộc", () => {
      expect(validateCommittee(makeForm({ dateOfBirth: "" }))).toEqual({
        dateOfBirth: "Vui lòng nhập ngày sinh",
      });
    });

    test("2.11 các trường không bắt buộc để trống không báo lỗi", () => {
      expect(
        validateCommittee(
          makeForm({
            cardCode: "",
            organisationName: "",
            organisationRole: "",
            attendanceRight: "",
            activityStatus: "",
            avatar: "",
          }),
        ),
      ).toEqual({});
    });

    describe("nhiệm kỳ (terms)", () => {
      test("2.12 danh sách rỗng báo lỗi", () => {
        expect(validateCommittee(makeForm({ terms: [] }))).toEqual({
          terms: "Vui lòng chọn nhiệm kỳ",
        });
      });

      test("2.13 nhiều nhiệm kỳ hợp lệ", () => {
        expect(
          validateCommittee(makeForm({ terms: ["2018-2023", "2023-2028"] })),
        ).toEqual({});
      });

      test("2.14 terms là undefined báo lỗi, không văng exception", () => {
        expect(() =>
          validateCommittee(makeForm({ terms: undefined as any })),
        ).not.toThrow();
        expect(
          validateCommittee(makeForm({ terms: undefined as any })).terms,
        ).toBe("Vui lòng chọn nhiệm kỳ");
      });

      test("2.15 danh sách chỉ chứa chuỗi rỗng phải báo lỗi", () => {
        expect(validateCommittee(makeForm({ terms: [""] })).terms).toBe(
          "Vui lòng chọn nhiệm kỳ",
        );
      });

      test("2.16 danh sách chỉ chứa khoảng trắng phải báo lỗi", () => {
        expect(validateCommittee(makeForm({ terms: ["   "] })).terms).toBe(
          "Vui lòng chọn nhiệm kỳ",
        );
      });
    });

    test("2.17 lỗi bắt buộc và lỗi định dạng không xuất hiện đồng thời trên cùng một trường", () => {
      expect(validateCommittee(makeForm({ email: "" })).email).toBe(
        "Vui lòng nhập địa chỉ email",
      );
    });

    test.each(["create", "edit", "view"] as const)(
      "2.18.%# mode '%s' cho kết quả rỗng với dữ liệu hợp lệ",
      (mode) => {
        expect(validateCommittee(makeForm(), mode)).toEqual({});
      },
    );

    test("2.19 không làm thay đổi dữ liệu form truyền vào", () => {
      const form = makeForm({ fullName: "", terms: [] });
      const snapshot = JSON.parse(JSON.stringify(form));
      validateCommittee(form);
      expect(form).toEqual(snapshot);
    });

    test("2.20 hai lần gọi liên tiếp không ảnh hưởng lẫn nhau", () => {
      validateCommittee(makeForm({ fullName: "" }));
      expect(validateCommittee(makeForm())).toEqual({});
    });

    test("2.21 nhiều lỗi cùng lúc được báo đồng thời", () => {
      const errors = validateCommittee(
        makeForm({ fullName: "", phone: "123", terms: [] }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        ["fullName", "phone", "terms"].sort(),
      );
    });
  });
});
