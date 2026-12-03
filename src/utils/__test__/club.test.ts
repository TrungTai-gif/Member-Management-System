import type { ClubValues } from "../../types/typesClub";
import type { Contact } from "../../types/typesCustomer";
import { clubLabel, updateClubErrors, validateClub } from "../club";

const contact = (overrides: Partial<Contact> = {}): Contact => ({
  fullName: "",
  position: "",
  phone: "",
  gender: "",
  email: "",
  birthday: "",
  ...overrides,
});

const validClub = (overrides: Partial<ClubValues> = {}): ClubValues => ({
  code: "CLB01",
  nameVi: "Câu lạc bộ Doanh nghiệp",
  nameEn: "",
  shortName: "",
  address: "",
  taxCode: "",
  phone: "",
  email: "",
  website: "",
  fanpage: "",
  foundedDate: "",
  decision: "",
  industry: "1",
  field: "2",
  market: "3",
  contacts: [contact()],
  isActive: true,
  ...overrides,
});

describe("updateClubErrors", () => {
  test("giữ lại lỗi cũ nếu trường vẫn còn lỗi ở lượt kiểm tra mới", () => {
    const result = updateClubErrors({ email: "cũ" }, { email: "mới" }, {});
    expect(result).toEqual({ email: "mới" });
  });

  test("bỏ lỗi cũ khi lượt kiểm tra mới không còn lỗi trường đó", () => {
    expect(updateClubErrors({ email: "cũ" }, {}, {})).toEqual({});
  });

  test("trường đang nhập dở và có lỗi định dạng thì hiện lỗi", () => {
    const result = updateClubErrors(
      {},
      { email: "Email sai" },
      { email: "abc" },
    );
    expect(result).toEqual({ email: "Email sai" });
  });

  test("trường vừa xóa trống thì không báo lỗi (chỉ báo bắt buộc khi submit)", () => {
    const result = updateClubErrors(
      { email: "Email sai" },
      { email: "Email sai" },
      { email: "" },
    );
    expect(result).toEqual({});
  });

  test("trường chỉ có khoảng trắng được coi là trống", () => {
    const result = updateClubErrors(
      {},
      { email: "Bắt buộc" },
      { email: "   " },
    );
    expect(result).toEqual({});
  });

  test("mảng rỗng được coi là trống, mảng có phần tử được coi là đã nhập", () => {
    const checked = { tags: "Sai" };
    expect(updateClubErrors({ tags: "Sai" }, checked, { tags: [] })).toEqual(
      {},
    );
    expect(updateClubErrors({}, checked, { tags: ["a"] })).toEqual({
      tags: "Sai",
    });
  });

  test("không báo lỗi cho trường đã nhập nhưng lượt kiểm tra không có lỗi", () => {
    expect(updateClubErrors({ email: "cũ" }, {}, { email: "a@b.com" })).toEqual(
      {},
    );
  });

  test("lỗi của trường khác không bị ảnh hưởng khi chỉ đổi một trường", () => {
    const result = updateClubErrors(
      { phone: "Sai SĐT", email: "Sai email" },
      { phone: "Sai SĐT", email: "Sai email" },
      { email: "" },
    );
    expect(result).toEqual({ phone: "Sai SĐT" });
  });

  test("không làm thay đổi object errors truyền vào", () => {
    const current = { email: "cũ" };
    updateClubErrors(current, {}, { email: "" });
    expect(current).toEqual({ email: "cũ" });
  });
});

describe("clubLabel", () => {
  const options = [
    { value: "1", label: "Một" },
    { value: "2", label: "Hai" },
  ];

  test("trả về nhãn đúng với giá trị", () => {
    expect(clubLabel(options, "2")).toBe("Hai");
  });

  test("không tìm thấy thì trả lại chính giá trị", () => {
    expect(clubLabel(options, "9")).toBe("9");
  });

  test("danh sách rỗng thì trả lại giá trị", () => {
    expect(clubLabel([], "1")).toBe("1");
  });

  test("option có nhãn rỗng vẫn trả về nhãn rỗng, không bị thay bằng value", () => {
    // Hiện tại `??` chỉ thay khi undefined, nhãn rỗng được giữ nguyên.
    expect(clubLabel([{ value: "1", label: "" }], "1")).toBe("");
  });
});

describe("validateClub - dữ liệu hợp lệ", () => {
  test("form tối thiểu hợp lệ không có lỗi", () => {
    expect(validateClub(validClub())).toEqual({});
  });

  test("form điền đầy đủ hợp lệ không có lỗi", () => {
    const values = validClub({
      nameEn: "Enterprise Club",
      shortName: "EC",
      address: "Hà Nội",
      taxCode: "0101234567",
      phone: "0912345678",
      email: "clb@example.com",
      website: "https://clb.vn",
      fanpage: "https://facebook.com/clb",
      foundedDate: "2020-02-29",
      decision: "QĐ 01",
      contacts: [
        contact({
          fullName: "Nguyễn Văn An",
          position: "Trưởng ban",
          phone: "0912345678",
          gender: "male",
          email: "an@example.com",
          birthday: "1990-05-20",
        }),
      ],
    });
    expect(validateClub(values)).toEqual({});
  });
});

describe("validateClub - trường bắt buộc", () => {
  test.each(["code", "nameVi", "industry", "field", "market"])(
    "thiếu %s thì báo lỗi",
    (key) => {
      const errors = validateClub(validClub({ [key]: "" }));
      expect(errors[key]).toMatch(/^Vui lòng nhập hoặc chọn /);
    },
  );

  test.each(["code", "nameVi", "industry", "field", "market"])(
    "%s chỉ có khoảng trắng thì vẫn báo thiếu",
    (key) => {
      expect(validateClub(validClub({ [key]: "   " }))[key]).toBeDefined();
    },
  );

  test("code chỉ có ký tự zero-width thì vẫn báo thiếu", () => {
    expect(validateClub(validClub({ code: "​​" })).code).toBeDefined();
  });

  test("thông báo dùng tên trường viết thường", () => {
    expect(validateClub(validClub({ nameVi: "" })).nameVi).toBe(
      "Vui lòng nhập hoặc chọn tên tiếng việt.",
    );
  });

  test("để trống toàn bộ thì báo đủ 5 trường bắt buộc", () => {
    const errors = validateClub(
      validClub({ code: "", nameVi: "", industry: "", field: "", market: "" }),
    );
    expect(Object.keys(errors).sort()).toEqual(
      ["code", "field", "industry", "market", "nameVi"].sort(),
    );
  });

  test("trường không bắt buộc để trống thì không báo lỗi", () => {
    const errors = validateClub(validClub());
    [
      "nameEn",
      "address",
      "taxCode",
      "phone",
      "email",
      "website",
      "fanpage",
      "decision",
    ].forEach((key) => expect(errors[key]).toBeUndefined());
  });
});

describe("validateClub - giới hạn độ dài", () => {
  const limits: Record<string, number> = {
    code: 50,
    nameVi: 150,
    nameEn: 150,
    address: 150,
    taxCode: 20,
    website: 150,
    fanpage: 150,
    decision: 150,
    industry: 150,
    field: 150,
    market: 150,
  };

  test.each(Object.keys(limits))("%s đúng bằng giới hạn thì hợp lệ", (key) => {
    const errors = validateClub(validClub({ [key]: "a".repeat(limits[key]) }));
    expect(errors[key]).toBeUndefined();
  });

  test.each(Object.keys(limits))(
    "%s vượt giới hạn 1 ký tự thì báo lỗi",
    (key) => {
      const errors = validateClub(
        validClub({ [key]: "a".repeat(limits[key] + 1) }),
      );
      expect(errors[key]).toBe(`Nội dung tối đa ${limits[key]} ký tự.`);
    },
  );

  test("email dài hơn 150 ký tự bị báo lỗi", () => {
    const email = `${"a".repeat(145)}@x.com`;
    expect(validateClub(validClub({ email })).email).toBeDefined();
  });

  test("số điện thoại dài hơn 20 ký tự bị báo lỗi", () => {
    expect(
      validateClub(validClub({ phone: "0".repeat(21) })).phone,
    ).toBeDefined();
  });
});

describe("validateClub - định dạng", () => {
  test.each(["abc", "a@", "@b.com", "a b@c.com"])(
    "email CLB sai '%s' bị báo lỗi",
    (email) => {
      expect(validateClub(validClub({ email })).email).toBeDefined();
    },
  );

  test.each(["abc", "123", "09123"])("SĐT CLB sai '%s' bị báo lỗi", (phone) => {
    expect(validateClub(validClub({ phone })).phone).toBeDefined();
  });

  test("ngày thành lập ở tương lai bị báo lỗi", () => {
    expect(
      validateClub(validClub({ foundedDate: "2999-01-01" })).foundedDate,
    ).toBe("Ngày thành lập không được lớn hơn ngày hiện tại");
  });

  test.each([
    "2023-02-30",
    "2023-13-01",
    "2023-00-10",
    "2023-04-31",
    "2023-02-29",
  ])("ngày thành lập không có thật '%s' bị báo lỗi", (foundedDate) => {
    expect(validateClub(validClub({ foundedDate })).foundedDate).toBe(
      "Ngày thành lập không hợp lệ.",
    );
  });

  test.each(["01/02/2020", "2020-1-2", "abc", "20200102"])(
    "ngày thành lập sai định dạng '%s' bị báo lỗi",
    (foundedDate) => {
      expect(
        validateClub(validClub({ foundedDate })).foundedDate,
      ).toBeDefined();
    },
  );

  test("năm nhuận 29/02 hợp lệ", () => {
    expect(
      validateClub(validClub({ foundedDate: "2024-02-29" })).foundedDate,
    ).toBeUndefined();
  });

  test("ngày thành lập rỗng thì không báo lỗi", () => {
    expect(
      validateClub(validClub({ foundedDate: "" })).foundedDate,
    ).toBeUndefined();
  });
});

describe("validateClub - người phụ trách", () => {
  test("liên hệ để trống hoàn toàn thì bỏ qua", () => {
    expect(validateClub(validClub({ contacts: [contact()] }))).toEqual({});
  });

  test("liên hệ để trống toàn khoảng trắng thì vẫn bị bỏ qua", () => {
    const errors = validateClub(
      validClub({ contacts: [contact({ fullName: "   ", position: " " })] }),
    );
    expect(errors).toEqual({});
  });

  test("liên hệ chỉ có họ tên thì bắt buộc nhập email", () => {
    const errors = validateClub(
      validClub({ contacts: [contact({ fullName: "An" })] }),
    );
    expect(errors["contacts.0.email"]).toBe(
      "Vui lòng nhập email người phụ trách.",
    );
  });

  test("liên hệ chỉ có SĐT hợp lệ thì vẫn bắt buộc email", () => {
    const errors = validateClub(
      validClub({ contacts: [contact({ phone: "0912345678" })] }),
    );
    expect(errors["contacts.0.email"]).toBeDefined();
  });

  test("email người phụ trách toàn khoảng trắng vẫn báo thiếu", () => {
    const errors = validateClub(
      validClub({ contacts: [contact({ fullName: "An", email: "   " })] }),
    );
    expect(errors["contacts.0.email"]).toBe(
      "Vui lòng nhập email người phụ trách.",
    );
  });

  test("email người phụ trách sai định dạng bị báo lỗi", () => {
    const errors = validateClub(
      validClub({ contacts: [contact({ fullName: "An", email: "abc" })] }),
    );
    expect(errors["contacts.0.email"]).toBeDefined();
    expect(errors["contacts.0.email"]).not.toBe(
      "Vui lòng nhập email người phụ trách.",
    );
  });

  test("SĐT người phụ trách sai bị báo lỗi theo đúng chỉ số", () => {
    const errors = validateClub(
      validClub({
        contacts: [
          contact({ fullName: "An", email: "an@x.com", phone: "0912345678" }),
          contact({ fullName: "Bình", email: "binh@x.com", phone: "12" }),
        ],
      }),
    );
    expect(errors["contacts.0.phone"]).toBeUndefined();
    expect(errors["contacts.1.phone"]).toBeDefined();
  });

  test("ngày sinh người phụ trách ở tương lai bị báo lỗi", () => {
    const errors = validateClub(
      validClub({
        contacts: [
          contact({
            fullName: "An",
            email: "an@x.com",
            birthday: "2999-01-01",
          }),
        ],
      }),
    );
    expect(errors["contacts.0.birthday"]).toBe(
      "Ngày sinh không được lớn hơn ngày hiện tại",
    );
  });

  test("ngày sinh không có thật bị báo 'Ngày sinh không hợp lệ.'", () => {
    const errors = validateClub(
      validClub({
        contacts: [
          contact({
            fullName: "An",
            email: "an@x.com",
            birthday: "2001-02-30",
          }),
        ],
      }),
    );
    expect(errors["contacts.0.birthday"]).toBe("Ngày sinh không hợp lệ.");
  });

  test.each(["male", "female"])("giới tính '%s' hợp lệ", (gender) => {
    const errors = validateClub(
      validClub({
        contacts: [
          contact({
            fullName: "An",
            email: "an@x.com",
            gender: gender as Contact["gender"],
          }),
        ],
      }),
    );
    expect(errors["contacts.0.gender"]).toBeUndefined();
  });

  test("giới tính ngoài danh sách bị báo lỗi", () => {
    const errors = validateClub(
      validClub({
        contacts: [
          contact({
            fullName: "An",
            email: "an@x.com",
            gender: "other" as Contact["gender"],
          }),
        ],
      }),
    );
    expect(errors["contacts.0.gender"]).toBe("Giá trị lựa chọn không hợp lệ.");
  });

  test.each(["fullName", "position"])(
    "%s dài 150 ký tự hợp lệ, 151 ký tự báo lỗi",
    (key) => {
      const base = { fullName: "An", email: "an@x.com" };
      const ok = validateClub(
        validClub({ contacts: [contact({ ...base, [key]: "a".repeat(150) })] }),
      );
      const bad = validateClub(
        validClub({ contacts: [contact({ ...base, [key]: "a".repeat(151) })] }),
      );
      expect(ok[`contacts.0.${key}`]).toBeUndefined();
      expect(bad[`contacts.0.${key}`]).toBe("Nội dung tối đa 150 ký tự.");
    },
  );

  test("SĐT người phụ trách dài hơn 20 ký tự bị báo lỗi", () => {
    const errors = validateClub(
      validClub({
        contacts: [
          contact({ fullName: "An", email: "an@x.com", phone: "0".repeat(21) }),
        ],
      }),
    );
    expect(errors["contacts.0.phone"]).toBeDefined();
  });

  test("email người phụ trách dài hơn giới hạn bị báo lỗi", () => {
    const errors = validateClub(
      validClub({
        contacts: [
          contact({ fullName: "An", email: `${"a".repeat(250)}@x.com` }),
        ],
      }),
    );
    expect(errors["contacts.0.email"]).toBeDefined();
  });

  test("lỗi của liên hệ thứ hai không lẫn vào liên hệ thứ nhất", () => {
    const errors = validateClub(
      validClub({
        contacts: [
          contact({ fullName: "An", email: "an@x.com" }),
          contact({ fullName: "Bình" }),
        ],
      }),
    );
    expect(errors["contacts.0.email"]).toBeUndefined();
    expect(errors["contacts.1.email"]).toBeDefined();
  });

  test("không có liên hệ nào thì vẫn hợp lệ", () => {
    expect(validateClub(validClub({ contacts: [] }))).toEqual({});
  });

  test("liên hệ thiếu một số trường (dữ liệu từ API) không làm hàm bị crash", () => {
    const partial = { fullName: "An", email: "an@x.com" } as unknown as Contact;
    expect(() =>
      validateClub(validClub({ contacts: [partial] })),
    ).not.toThrow();
  });

  test("liên hệ có trường null (dữ liệu từ API) không làm hàm bị crash", () => {
    const withNull = {
      ...contact({ fullName: "An" }),
      position: null,
    } as unknown as Contact;
    expect(() =>
      validateClub(validClub({ contacts: [withNull] })),
    ).not.toThrow();
  });
});

describe("validateClub - không làm đổi dữ liệu vào", () => {
  test("không sửa object values", () => {
    const values = validClub({ code: "" });
    const snapshot = JSON.stringify(values);
    validateClub(values);
    expect(JSON.stringify(values)).toBe(snapshot);
  });
});
