import type { SystemContactInfo } from "../../../services/apiContact";
import { validateContact, validateContactField } from "../validateContact";

const makeContact = (
  overrides: Partial<SystemContactInfo> = {},
): SystemContactInfo => ({
  hotline: "02838221234",
  website: "https://hca.org.vn",
  fanpage: "https://facebook.com/hca",
  email: "info@hca.org.vn",
  address: "1 Lê Lợi, Quận 1, TP.HCM",
  coordinates: "10.782095, 106.688961",
  ...overrides,
});

describe("validateContact.ts", () => {
  describe("1. validateContactField - hotline (Tổng đài)", () => {
    test.each(["0903123456", "02838221234", "+84903123456", "0903 123 456"])(
      "1.%# số '%s' hợp lệ",
      (v) => {
        expect(validateContactField("hotline", v)).toBeUndefined();
      },
    );

    test.each(["1900636363", "19006363", "18001234", "1800 1234", "1900.6363"])(
      "1.x tổng đài 1800/1900 '%s' phải hợp lệ",
      (v) => {
        expect(validateContactField("hotline", v)).toBeUndefined();
      },
    );

    test.each(["abc", "123", "0903abc456", "090312345"])(
      "1.y số sai '%s' phải báo lỗi",
      (v) => {
        expect(validateContactField("hotline", v)).toEqual(expect.any(String));
      },
    );

    test.each([undefined, null, "", "   "])(
      "1.z giá trị rỗng %j không báo lỗi (để checkRequired lo)",
      (v) => {
        expect(validateContactField("hotline", v as any)).toBeUndefined();
      },
    );
  });

  describe("2. validateContactField - email", () => {
    test("2.1 email hợp lệ", () => {
      expect(validateContactField("email", "a@hca.vn")).toBeUndefined();
    });

    test.each(["abc", "a@", "@hca.vn", "a@hca", "a b@hca.vn"])(
      "2.2.%# email sai '%s' báo lỗi",
      (v) => {
        expect(validateContactField("email", v)).toEqual(expect.any(String));
      },
    );

    test("2.3 email có khoảng trắng đầu/cuối vẫn hợp lệ", () => {
      expect(validateContactField("email", "  a@hca.vn  ")).toBeUndefined();
    });

    test("2.4 rỗng không báo lỗi", () => {
      expect(validateContactField("email", "")).toBeUndefined();
      expect(validateContactField("email", undefined as any)).toBeUndefined();
    });
  });

  describe("3. validateContactField - website", () => {
    test.each([
      "https://hca.org.vn",
      "http://hca.org.vn",
      "hca.org.vn",
      "www.hca.org.vn",
      "https://hca.org.vn/gioi-thieu",
      "https://hca.org.vn/search?q=abc&page=2",
      "HTTPS://HCA.ORG.VN",
      "  https://hca.org.vn  ",
    ])("3.%# '%s' hợp lệ", (v) => {
      expect(validateContactField("website", v)).toBeUndefined();
    });

    test.each([
      "https://hca.org.vn:8080",
      "https://hca.org.vn?lang=vi",
      "https://hca.org.vn#top",
    ])("3.x URL hợp lệ có cổng / query / hash '%s' không được báo lỗi", (v) => {
      expect(validateContactField("website", v)).toBeUndefined();
    });

    test.each([
      "abc",
      "http://",
      "https://",
      "hca",
      "hca..vn",
      "https://hca .vn",
      "ftp://hca.vn",
      // eslint-disable-next-line no-script-url
      "javascript:alert(1)",
      "https://hca.org.vn/a b",
      "https://.vn",
    ])("3.y '%s' không hợp lệ phải báo lỗi", (v) => {
      expect(validateContactField("website", v)).toBe("Website không hợp lệ");
    });

    test.each(["-hca.vn", "hca-.vn", "https://-hca.vn", "h_ca.vn"])(
      "3.z tên miền sai chuẩn '%s' phải báo lỗi",
      (v) => {
        expect(validateContactField("website", v)).toEqual(expect.any(String));
      },
    );

    test("3.w rỗng / chỉ khoảng trắng không báo lỗi", () => {
      expect(validateContactField("website", "")).toBeUndefined();
      expect(validateContactField("website", "   ")).toBeUndefined();
      expect(validateContactField("website", undefined as any)).toBeUndefined();
      expect(validateContactField("website", null as any)).toBeUndefined();
    });

    test("3.v giá trị không phải chuỗi không được làm hàm văng exception", () => {
      expect(() => validateContactField("website", 123 as any)).not.toThrow();
    });
  });

  describe("4. validateContactField - coordinates (Tọa độ: vĩ độ, kinh độ)", () => {
    test.each([
      "10.782095, 106.688961",
      "10.782095,106.688961",
      "10, 106",
      "-33.8688, 151.2093",
      "0, 0",
      "90, 180",
      "-90, -180",
      "  10.78, 106.68  ",
    ])("4.%# '%s' hợp lệ", (v) => {
      expect(validateContactField("coordinates", v)).toBeUndefined();
    });

    test.each([
      "abc",
      "10.78",
      "10.78,",
      ",106.68",
      "10.78; 106.68",
      "10.78 106.68",
      "10.78, 106.68, 5",
      "a, b",
      "10.78., 106.68",
    ])("4.x định dạng sai '%s' phải báo lỗi", (v) => {
      expect(validateContactField("coordinates", v)).toBe(
        "Tọa độ không hợp lệ (ví dụ: 10.782095, 106.688961)",
      );
    });

    test.each(["91, 106", "-91, 106", "10, 181", "10, -181", "1000, 1000"])(
      "4.y tọa độ ngoài phạm vi '%s' phải báo lỗi",
      (v) => {
        expect(validateContactField("coordinates", v)).toEqual(
          expect.any(String),
        );
      },
    );

    test("4.z rỗng không báo lỗi (tọa độ không bắt buộc)", () => {
      expect(validateContactField("coordinates", "")).toBeUndefined();
      expect(validateContactField("coordinates", "  ")).toBeUndefined();
      expect(
        validateContactField("coordinates", undefined as any),
      ).toBeUndefined();
    });
  });

  describe("5. validateContactField - trường khác", () => {
    test.each(["address", "unknown", ""])(
      "5.%# trường '%s' không có luật real-time",
      (name) => {
        expect(validateContactField(name, "bất kỳ")).toBeUndefined();
      },
    );
  });

  describe("5b. validateContactField - fanpage", () => {
    test.each(["https://facebook.com/hca", "facebook.com/hca", "fb.com/hca"])(
      "5b.%# '%s' hợp lệ",
      (v) => {
        expect(validateContactField("fanpage", v)).toBeUndefined();
      },
    );

    test.each(["abc", "bất kỳ", "https://"])("5b.x '%s' báo lỗi", (v) => {
      expect(validateContactField("fanpage", v)).toBe("Fanpage không hợp lệ");
    });

    test("5b.y rỗng không báo lỗi", () => {
      expect(validateContactField("fanpage", "")).toBeUndefined();
    });
  });

  describe("6. validateContact - submit", () => {
    test("6.1 form hợp lệ không có lỗi", () => {
      expect(validateContact(makeContact())).toEqual({});
    });

    test("6.2 form hợp lệ với tổng đài 1900 không có lỗi", () => {
      expect(validateContact(makeContact({ hotline: "1900636363" }))).toEqual(
        {},
      );
    });

    test("6.3 các trường bắt buộc để trống báo đúng thông báo", () => {
      const errors = validateContact(
        makeContact({
          hotline: "",
          website: "",
          fanpage: "",
          email: "",
          address: "",
        }),
      );
      expect(errors).toEqual({
        hotline: "Vui lòng nhập Tổng đài",
        website: "Vui lòng nhập Website",
        fanpage: "Vui lòng nhập Fanpage",
        email: "Vui lòng nhập Email",
        address: "Vui lòng nhập Địa chỉ",
      });
    });

    test("6.4 chỉ có khoảng trắng / tab / xuống dòng bị coi là chưa nhập", () => {
      const errors = validateContact(
        makeContact({
          hotline: "  ",
          website: "\t",
          fanpage: " ",
          email: "\n",
          address: "   ",
        }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        ["address", "email", "fanpage", "hotline", "website"].sort(),
      );
    });

    test("6.5 tọa độ không bắt buộc: để trống hoặc thiếu vẫn hợp lệ", () => {
      expect(validateContact(makeContact({ coordinates: "" }))).toEqual({});
      expect(
        validateContact(makeContact({ coordinates: undefined as any })),
      ).toEqual({});
    });

    test("6.6 hotline sai định dạng chỉ báo lỗi định dạng, không báo lỗi bắt buộc", () => {
      const errors = validateContact(makeContact({ hotline: "123" }));
      expect(Object.keys(errors)).toEqual(["hotline"]);
      expect(errors.hotline).not.toBe("Vui lòng nhập Tổng đài");
    });

    test("6.7 website sai định dạng", () => {
      expect(validateContact(makeContact({ website: "abc" }))).toEqual({
        website: "Website không hợp lệ",
      });
    });

    test("6.8 email sai định dạng", () => {
      const errors = validateContact(makeContact({ email: "abc" }));
      expect(Object.keys(errors)).toEqual(["email"]);
      expect(errors.email).toContain("Email");
    });

    test("6.9 tọa độ sai định dạng", () => {
      expect(
        Object.keys(validateContact(makeContact({ coordinates: "abc" }))),
      ).toEqual(["coordinates"]);
    });

    test("6.10 tọa độ ngoài phạm vi phải báo lỗi", () => {
      expect(
        validateContact(makeContact({ coordinates: "200, 500" })).coordinates,
      ).toEqual(expect.any(String));
    });

    test("6.11 nhiều lỗi cùng lúc được báo đồng thời", () => {
      const errors = validateContact(
        makeContact({ hotline: "1", website: "x", email: "y", address: "" }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        ["address", "email", "hotline", "website"].sort(),
      );
    });

    test("6.12 website / email có khoảng trắng đầu cuối vẫn hợp lệ", () => {
      expect(
        validateContact(
          makeContact({
            website: "  https://hca.org.vn  ",
            email: "  info@hca.org.vn  ",
          }),
        ),
      ).toEqual({});
    });

    test("6.13 fanpage không phải đường dẫn thì phải báo lỗi", () => {
      expect(validateContact(makeContact({ fanpage: "abc" })).fanpage).toEqual(
        expect.any(String),
      );
    });

    test("6.14 không làm thay đổi dữ liệu truyền vào", () => {
      const values = makeContact({ hotline: "", website: "x" });
      const snapshot = { ...values };
      validateContact(values);
      expect(values).toEqual(snapshot);
    });

    test("6.15 hai lần gọi liên tiếp không ảnh hưởng lẫn nhau", () => {
      validateContact(makeContact({ hotline: "" }));
      expect(validateContact(makeContact())).toEqual({});
    });
  });
});
