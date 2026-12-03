import type {
  Contact,
  EnterpriseFormValues,
  Errors,
  IndividualFormState,
} from "../../../types/typesCustomer";
import {
  validateContact,
  validateContactField,
  validateEnterprise,
  validateEnterpriseField,
  validateIndividual,
  validateIndividualField,
} from "../validateCustomer";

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

const makeContact = (overrides: Partial<Contact> = {}): Contact => ({
  fullName: "Nguyễn Văn A",
  position: "Giám đốc",
  phone: "0903123456",
  gender: "male",
  email: "a@gmail.com",
  birthday: "1990-05-20",
  ...overrides,
});

const emptyContact = (): Contact => ({
  fullName: "",
  position: "",
  phone: "",
  gender: "",
  email: "",
  birthday: "",
});

const makeEnterprise = (
  overrides: Partial<EnterpriseFormValues> = {},
): EnterpriseFormValues => ({
  loginCode: "DN001",
  cardCode: "",
  nameVi: "Công ty ABC",
  nameEn: "",
  shortName: "",
  headOffice: "1 Lê Lợi, Quận 1",
  transactionOffice: "",
  taxCode: "",
  phone: "02838221234",
  website: "",
  fanpage: "",
  foundedDate: "2010-01-01",
  charterCapital: "",
  revenue2021: "",
  email: "info@abc.vn",
  industry: "",
  field: "",
  markets: [],
  targetCustomers: [],
  size: "",
  certificate: "",
  award: "",
  commendation: "",
  leaderEmail: "",
  leader: makeContact(),
  contacts: [makeContact({ fullName: "Trần Thị B", gender: "female" })],
  clubs: [],
  isActive: true,
  ...overrides,
});

const makeIndividual = (
  overrides: Partial<IndividualFormState> = {},
): IndividualFormState => ({
  loginCode: "CN001",
  cardCode: "",
  fullName: "Lê Văn C",
  position: "",
  birthday: "1995-03-10",
  gender: "male",
  phone: "0903123456",
  email: "c@gmail.com",
  unit: "",
  industry: "",
  field: "",
  isBoard: "no",
  boardTitle: "",
  boardTerm: "",
  isActive: true,
  ...overrides,
});

describe("validateCustomer.ts", () => {
  describe("1. validateContact", () => {
    const allRequired: Array<keyof Contact> = [
      "fullName",
      "position",
      "phone",
      "gender",
      "email",
    ];

    test("1.1 liên hệ đầy đủ và hợp lệ không có lỗi", () => {
      const errors: Errors = {};
      validateContact(errors, "leader", makeContact(), allRequired);
      expect(errors).toEqual({});
    });

    test.each([
      ["fullName", "Vui lòng nhập họ và tên"],
      ["position", "Vui lòng nhập chức vụ"],
      ["phone", "Vui lòng nhập số điện thoại"],
      ["email", "Vui lòng nhập email"],
      ["gender", "Vui lòng chọn giới tính"],
    ])("1.2.%# trường bắt buộc '%s' để trống báo '%s'", (field, message) => {
      const errors: Errors = {};
      validateContact(
        errors,
        "leader",
        makeContact({ [field]: "" } as Partial<Contact>),
        allRequired,
      );
      expect(errors).toEqual({ [`leader.${field}`]: message });
    });

    test("1.3 liên hệ trống hoàn toàn báo đủ 5 lỗi bắt buộc", () => {
      const errors: Errors = {};
      validateContact(errors, "c", emptyContact(), allRequired);
      expect(Object.keys(errors).sort()).toEqual(
        ["c.email", "c.fullName", "c.gender", "c.phone", "c.position"].sort(),
      );
    });

    test("1.4 danh sách bắt buộc rỗng thì không báo lỗi bắt buộc nào", () => {
      const errors: Errors = {};
      validateContact(errors, "c", emptyContact(), []);
      expect(errors).toEqual({});
    });

    test("1.5 chỉ báo lỗi cho trường nằm trong danh sách bắt buộc", () => {
      const errors: Errors = {};
      validateContact(errors, "leader", emptyContact(), ["email"]);
      expect(errors).toEqual({ "leader.email": "Vui lòng nhập email" });
    });

    test("1.6 giá trị chỉ gồm khoảng trắng bị coi là chưa nhập", () => {
      const errors: Errors = {};
      validateContact(
        errors,
        "c",
        makeContact({ fullName: "   ", position: "\t" }),
        allRequired,
      );
      expect(errors["c.fullName"]).toBeDefined();
      expect(errors["c.position"]).toBeDefined();
    });

    test("1.7 prefix được dùng nguyên văn làm tiền tố của key lỗi", () => {
      const errors: Errors = {};
      validateContact(errors, "contacts.2", emptyContact(), ["fullName"]);
      expect(Object.keys(errors)).toEqual(["contacts.2.fullName"]);
    });

    test("1.8 số điện thoại sai định dạng báo lỗi định dạng kể cả khi không bắt buộc", () => {
      const errors: Errors = {};
      validateContact(errors, "c", makeContact({ phone: "123" }), []);
      expect(errors["c.phone"]).toContain("Số điện thoại");
    });

    test("1.9 email sai định dạng báo lỗi kể cả khi không bắt buộc", () => {
      const errors: Errors = {};
      validateContact(errors, "c", makeContact({ email: "abc" }), []);
      expect(errors["c.email"]).toContain("Email");
    });

    test("1.10 số điện thoại bắt buộc và sai định dạng thì hiện lỗi định dạng, không phải lỗi bắt buộc", () => {
      const errors: Errors = {};
      validateContact(errors, "c", makeContact({ phone: "123" }), ["phone"]);
      expect(errors["c.phone"]).not.toBe("Vui lòng nhập số điện thoại");
      expect(errors["c.phone"]).toContain("Số điện thoại");
    });

    test("1.11 ngày sinh trong tương lai báo lỗi", () => {
      const errors: Errors = {};
      validateContact(errors, "c", makeContact({ birthday: offsetDay(1) }), []);
      expect(errors["c.birthday"]).toBe(
        "Ngày sinh không được lớn hơn ngày hiện tại",
      );
    });

    test("1.12 ngày sinh hôm nay và quá khứ hợp lệ, để trống cũng hợp lệ", () => {
      const errors: Errors = {};
      validateContact(errors, "a", makeContact({ birthday: offsetDay(0) }), []);
      validateContact(errors, "b", makeContact({ birthday: "1900-01-01" }), []);
      validateContact(errors, "c", makeContact({ birthday: "" }), []);
      expect(errors).toEqual({});
    });

    test("1.13 giữ nguyên các lỗi đã có trong object errors", () => {
      const errors: Errors = { name: "lỗi cũ" };
      validateContact(errors, "c", emptyContact(), ["email"]);
      expect(errors).toEqual({
        name: "lỗi cũ",
        "c.email": "Vui lòng nhập email",
      });
    });

    test("1.14 không làm thay đổi dữ liệu liên hệ truyền vào", () => {
      const contact = emptyContact();
      const snapshot = { ...contact };
      validateContact({} as Errors, "c", contact, allRequired);
      expect(contact).toEqual(snapshot);
    });

    test("1.15 liên hệ thiếu hẳn các thuộc tính vẫn báo lỗi bắt buộc, không văng exception", () => {
      const errors: Errors = {};
      expect(() =>
        validateContact(errors, "c", {} as Contact, allRequired),
      ).not.toThrow();
      expect(errors["c.fullName"]).toBeDefined();
    });

    test("1.16 trường ngày sinh nằm trong danh sách bắt buộc thì phải báo lỗi khi để trống", () => {
      const errors: Errors = {};
      validateContact(errors, "c", emptyContact(), ["birthday"]);
      expect(errors["c.birthday"]).toBeDefined();
    });

    test("1.17 liên hệ là undefined không làm hàm văng exception", () => {
      const errors: Errors = {};
      expect(() =>
        validateContact(errors, "leader", undefined as any, ["email"]),
      ).not.toThrow();
    });
  });

  describe("2. validateContactField", () => {
    test("2.1 phone hợp lệ và không hợp lệ", () => {
      expect(validateContactField("phone", "0903123456")).toBeUndefined();
      expect(validateContactField("phone", "123")).toEqual(expect.any(String));
    });

    test("2.2 email hợp lệ và không hợp lệ", () => {
      expect(validateContactField("email", "a@gmail.com")).toBeUndefined();
      expect(validateContactField("email", "abc")).toEqual(expect.any(String));
    });

    test("2.3 birthday trong tương lai báo lỗi với nhãn 'Ngày sinh'", () => {
      expect(validateContactField("birthday", offsetDay(5))).toBe(
        "Ngày sinh không được lớn hơn ngày hiện tại",
      );
      expect(validateContactField("birthday", offsetDay(-5))).toBeUndefined();
    });

    test.each(["fullName", "position", "gender"] as Array<keyof Contact>)(
      "2.4.%# trường '%s' không có luật real-time nên luôn trả về undefined",
      (field) => {
        expect(validateContactField(field, "!!! bất kỳ")).toBeUndefined();
      },
    );

    test("2.5 giá trị rỗng không báo lỗi", () => {
      expect(validateContactField("phone", "")).toBeUndefined();
      expect(validateContactField("email", "")).toBeUndefined();
      expect(validateContactField("birthday", "")).toBeUndefined();
    });
  });

  describe("3. validateEnterpriseField", () => {
    test("3.1 loginCode không được chứa khoảng trắng", () => {
      expect(validateEnterpriseField("loginCode", "DN 001")).toBe(
        "Mã đăng nhập không được chứa khoảng trắng hoặc ký tự đặc biệt",
      );
      expect(validateEnterpriseField("loginCode", "DN001")).toBeUndefined();
    });

    test("3.2 phone và email được kiểm tra định dạng", () => {
      expect(validateEnterpriseField("phone", "abc")).toEqual(
        expect.any(String),
      );
      expect(validateEnterpriseField("email", "abc")).toEqual(
        expect.any(String),
      );
      expect(validateEnterpriseField("phone", "02838221234")).toBeUndefined();
      expect(validateEnterpriseField("email", "a@b.vn")).toBeUndefined();
    });

    test("3.3 foundedDate trong tương lai báo lỗi với nhãn 'Ngày thành lập'", () => {
      expect(validateEnterpriseField("foundedDate", offsetDay(1))).toBe(
        "Ngày thành lập không được lớn hơn ngày hiện tại",
      );
      expect(
        validateEnterpriseField("foundedDate", offsetDay(0)),
      ).toBeUndefined();
    });

    test("3.4 leaderEmail được kiểm tra như email", () => {
      expect(validateEnterpriseField("leaderEmail", "abc")).toEqual(
        expect.any(String),
      );
    });

    test.each(["nameVi", "headOffice", "taxCode", "website"] as Array<
      keyof EnterpriseFormValues
    >)("3.5.%# trường '%s' không có luật real-time", (key) => {
      expect(validateEnterpriseField(key, "bất kỳ")).toBeUndefined();
    });

    test.each(["create", "edit", "view"] as const)(
      "3.6.%# kết quả không phụ thuộc mode '%s'",
      (mode) => {
        expect(validateEnterpriseField("phone", "abc", mode)).toEqual(
          expect.any(String),
        );
      },
    );
  });

  describe("4. validateIndividualField", () => {
    test("4.1 loginCode, phone, email được kiểm tra định dạng", () => {
      expect(validateIndividualField("loginCode", "CN 1")).toEqual(
        expect.any(String),
      );
      expect(validateIndividualField("phone", "abc")).toEqual(
        expect.any(String),
      );
      expect(validateIndividualField("email", "abc")).toEqual(
        expect.any(String),
      );
      expect(validateIndividualField("loginCode", "CN001")).toBeUndefined();
      expect(validateIndividualField("phone", "0903123456")).toBeUndefined();
      expect(validateIndividualField("email", "c@gmail.com")).toBeUndefined();
    });

    test("4.2 birthday trong tương lai báo lỗi", () => {
      expect(validateIndividualField("birthday", offsetDay(1))).toBe(
        "Ngày sinh không được lớn hơn ngày hiện tại",
      );
      expect(validateIndividualField("birthday", "1990-01-01")).toBeUndefined();
    });

    test.each(["fullName", "position", "unit", "boardTitle"] as Array<
      keyof IndividualFormState
    >)("4.3.%# trường '%s' không có luật real-time", (key) => {
      expect(validateIndividualField(key, "bất kỳ")).toBeUndefined();
    });
  });

  describe("5. validateEnterprise", () => {
    test("5.1 form hợp lệ không có lỗi", () => {
      expect(validateEnterprise(makeEnterprise())).toEqual({});
    });

    test("5.2 các trường bắt buộc ở cấp doanh nghiệp để trống báo đúng thông báo", () => {
      const errors = validateEnterprise(
        makeEnterprise({
          loginCode: "",
          nameVi: "",
          headOffice: "",
          phone: "",
          email: "",
        }),
      );
      expect(errors).toEqual({
        loginCode: "Vui lòng nhập mã đăng nhập",
        nameVi: "Vui lòng nhập tên doanh nghiệp",
        headOffice: "Vui lòng nhập địa chỉ trụ sở chính",
        phone: "Vui lòng nhập số điện thoại",
        email: "Vui lòng nhập email",
      });
    });

    test("5.3 trường chỉ có khoảng trắng bị coi là chưa nhập", () => {
      const errors = validateEnterprise(
        makeEnterprise({
          loginCode: "   ",
          nameVi: " ",
          headOffice: "\t",
          phone: "  ",
          email: " ",
        }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        ["email", "headOffice", "loginCode", "nameVi", "phone"].sort(),
      );
    });

    test("5.4 mã đăng nhập sai định dạng báo lỗi định dạng", () => {
      expect(
        validateEnterprise(makeEnterprise({ loginCode: "DN 001" })),
      ).toEqual({
        loginCode:
          "Mã đăng nhập không được chứa khoảng trắng hoặc ký tự đặc biệt",
      });
    });

    test("5.5 số điện thoại và email sai định dạng báo lỗi", () => {
      const errors = validateEnterprise(
        makeEnterprise({ phone: "123", email: "abc" }),
      );
      expect(errors.phone).toContain("Số điện thoại");
      expect(errors.email).toContain("Email");
    });

    test("5.6 ngày thành lập trong tương lai báo lỗi", () => {
      expect(
        validateEnterprise(makeEnterprise({ foundedDate: offsetDay(1) })),
      ).toEqual({
        foundedDate: "Ngày thành lập không được lớn hơn ngày hiện tại",
      });
    });

    test("5.7 ngày thành lập hôm nay hoặc để trống đều hợp lệ", () => {
      expect(
        validateEnterprise(makeEnterprise({ foundedDate: offsetDay(0) })),
      ).toEqual({});
      expect(validateEnterprise(makeEnterprise({ foundedDate: "" }))).toEqual(
        {},
      );
    });

    test("5.8 các trường không bắt buộc để trống không báo lỗi", () => {
      expect(
        validateEnterprise(
          makeEnterprise({
            cardCode: "",
            nameEn: "",
            shortName: "",
            transactionOffice: "",
            taxCode: "",
            website: "",
            fanpage: "",
          }),
        ),
      ).toEqual({});
    });

    describe("người đại diện (leader)", () => {
      test("5.9 chỉ email của leader là bắt buộc", () => {
        const errors = validateEnterprise(
          makeEnterprise({ leader: emptyContact() }),
        );
        expect(errors).toEqual({ "leader.email": "Vui lòng nhập email" });
      });

      test("5.10 phone của leader sai định dạng báo lỗi với key 'leader.phone'", () => {
        const errors = validateEnterprise(
          makeEnterprise({ leader: makeContact({ phone: "123" }) }),
        );
        expect(errors["leader.phone"]).toContain("Số điện thoại");
      });

      test("5.11 email của leader sai định dạng báo lỗi với key 'leader.email'", () => {
        const errors = validateEnterprise(
          makeEnterprise({ leader: makeContact({ email: "abc" }) }),
        );
        expect(errors["leader.email"]).toContain("Email");
      });

      test("5.12 ngày sinh của leader trong tương lai báo lỗi", () => {
        const errors = validateEnterprise(
          makeEnterprise({ leader: makeContact({ birthday: offsetDay(1) }) }),
        );
        expect(errors["leader.birthday"]).toBe(
          "Ngày sinh không được lớn hơn ngày hiện tại",
        );
      });
    });

    describe("danh sách liên hệ (contacts)", () => {
      test("5.13 danh sách liên hệ rỗng không báo lỗi", () => {
        expect(validateEnterprise(makeEnterprise({ contacts: [] }))).toEqual(
          {},
        );
      });

      test("5.14 liên hệ trống báo đủ 5 lỗi bắt buộc với key 'contacts.0.*'", () => {
        const errors = validateEnterprise(
          makeEnterprise({ contacts: [emptyContact()] }),
        );
        expect(Object.keys(errors).sort()).toEqual(
          [
            "contacts.0.email",
            "contacts.0.fullName",
            "contacts.0.gender",
            "contacts.0.phone",
            "contacts.0.position",
          ].sort(),
        );
      });

      test("5.15 chỉ liên hệ sai mới bị báo lỗi, key theo đúng chỉ số", () => {
        const errors = validateEnterprise(
          makeEnterprise({
            contacts: [
              makeContact(),
              makeContact({ email: "abc" }),
              makeContact(),
            ],
          }),
        );
        expect(Object.keys(errors)).toEqual(["contacts.1.email"]);
      });

      test("5.16 nhiều liên hệ sai thì mỗi liên hệ có lỗi riêng", () => {
        const errors = validateEnterprise(
          makeEnterprise({
            contacts: [
              makeContact({ fullName: "" }),
              makeContact({ position: "" }),
            ],
          }),
        );
        expect(errors).toEqual({
          "contacts.0.fullName": "Vui lòng nhập họ và tên",
          "contacts.1.position": "Vui lòng nhập chức vụ",
        });
      });

      test("5.17 ngày sinh của liên hệ trong tương lai báo lỗi", () => {
        const errors = validateEnterprise(
          makeEnterprise({
            contacts: [makeContact({ birthday: offsetDay(2) })],
          }),
        );
        expect(errors["contacts.0.birthday"]).toBeDefined();
      });
    });

    test("5.18 lỗi của doanh nghiệp, leader và liên hệ cùng xuất hiện trong một lần validate", () => {
      const errors = validateEnterprise(
        makeEnterprise({
          nameVi: "",
          leader: makeContact({ email: "" }),
          contacts: [makeContact({ phone: "" })],
        }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        ["contacts.0.phone", "leader.email", "nameVi"].sort(),
      );
    });

    test.each(["create", "edit", "view"] as const)(
      "5.19.%# mode '%s' cho cùng kết quả với dữ liệu hợp lệ",
      (mode) => {
        expect(validateEnterprise(makeEnterprise(), mode)).toEqual({});
      },
    );

    test("5.20 không làm thay đổi dữ liệu form truyền vào", () => {
      const values = makeEnterprise({ nameVi: "" });
      const snapshot = JSON.parse(JSON.stringify(values));
      validateEnterprise(values);
      expect(values).toEqual(snapshot);
    });

    test("5.21 hai lần gọi liên tiếp không ảnh hưởng lẫn nhau", () => {
      validateEnterprise(makeEnterprise({ nameVi: "" }));
      expect(validateEnterprise(makeEnterprise())).toEqual({});
    });

    test("5.22 leader bị thiếu (undefined) không làm hàm văng exception", () => {
      expect(() =>
        validateEnterprise(makeEnterprise({ leader: undefined as any })),
      ).not.toThrow();
    });

    test("5.23 contacts bị thiếu (undefined) không làm hàm văng exception", () => {
      expect(() =>
        validateEnterprise(makeEnterprise({ contacts: undefined as any })),
      ).not.toThrow();
    });
  });

  describe("6. validateIndividual", () => {
    test("6.1 form hợp lệ không có lỗi", () => {
      expect(validateIndividual(makeIndividual())).toEqual({});
    });

    test("6.2 các trường bắt buộc để trống báo đúng thông báo", () => {
      const errors = validateIndividual(
        makeIndividual({
          loginCode: "",
          fullName: "",
          birthday: "",
          gender: "",
          phone: "",
          email: "",
        }),
      );
      expect(errors).toEqual({
        loginCode: "Vui lòng nhập mã đăng nhập",
        fullName: "Vui lòng nhập họ và tên",
        birthday: "Vui lòng nhập ngày sinh",
        gender: "Vui lòng chọn giới tính",
        phone: "Vui lòng nhập số điện thoại",
        email: "Vui lòng nhập email",
      });
    });

    test("6.3 trường chỉ có khoảng trắng bị coi là chưa nhập", () => {
      const errors = validateIndividual(
        makeIndividual({
          loginCode: "  ",
          fullName: " ",
          phone: "\t",
          email: "  ",
        }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        ["email", "fullName", "loginCode", "phone"].sort(),
      );
    });

    test("6.4 mã đăng nhập sai định dạng báo lỗi", () => {
      expect(validateIndividual(makeIndividual({ loginCode: "a b" }))).toEqual({
        loginCode:
          "Mã đăng nhập không được chứa khoảng trắng hoặc ký tự đặc biệt",
      });
    });

    test("6.5 số điện thoại và email sai định dạng báo lỗi", () => {
      const errors = validateIndividual(
        makeIndividual({ phone: "123", email: "abc" }),
      );
      expect(errors.phone).toContain("Số điện thoại");
      expect(errors.email).toContain("Email");
    });

    test("6.6 ngày sinh trong tương lai báo lỗi", () => {
      expect(
        validateIndividual(makeIndividual({ birthday: offsetDay(1) })),
      ).toEqual({ birthday: "Ngày sinh không được lớn hơn ngày hiện tại" });
    });

    test("6.7 ngày sinh hôm nay hợp lệ", () => {
      expect(
        validateIndividual(makeIndividual({ birthday: offsetDay(0) })),
      ).toEqual({});
    });

    test("6.8 các trường không bắt buộc để trống không báo lỗi", () => {
      expect(
        validateIndividual(
          makeIndividual({ cardCode: "", position: "", unit: "" }),
        ),
      ).toEqual({});
    });

    describe("thành viên ban (isBoard)", () => {
      test("6.9 isBoard = 'yes' mà thiếu chức danh và nhiệm kỳ thì báo lỗi", () => {
        const errors = validateIndividual(
          makeIndividual({ isBoard: "yes", boardTitle: "", boardTerm: "" }),
        );
        expect(errors).toEqual({
          boardTitle: "Vui lòng chọn chức danh",
          boardTerm: "Vui lòng chọn nhiệm kỳ",
        });
      });

      test("6.10 isBoard = 'yes' chỉ thiếu nhiệm kỳ thì chỉ báo lỗi nhiệm kỳ", () => {
        const errors = validateIndividual(
          makeIndividual({
            isBoard: "yes",
            boardTitle: "Chủ tịch",
            boardTerm: "",
          }),
        );
        expect(errors).toEqual({ boardTerm: "Vui lòng chọn nhiệm kỳ" });
      });

      test("6.11 isBoard = 'yes' và đủ thông tin thì hợp lệ", () => {
        expect(
          validateIndividual(
            makeIndividual({
              isBoard: "yes",
              boardTitle: "Chủ tịch",
              boardTerm: "2023-2028",
            }),
          ),
        ).toEqual({});
      });

      test("6.12 isBoard = 'no' thì không yêu cầu chức danh và nhiệm kỳ", () => {
        expect(
          validateIndividual(
            makeIndividual({ isBoard: "no", boardTitle: "", boardTerm: "" }),
          ),
        ).toEqual({});
      });

      test("6.13 chức danh chỉ có khoảng trắng bị coi là chưa chọn", () => {
        const errors = validateIndividual(
          makeIndividual({
            isBoard: "yes",
            boardTitle: "  ",
            boardTerm: "2023-2028",
          }),
        );
        expect(errors.boardTitle).toBeDefined();
      });
    });

    test("6.14 lỗi bắt buộc và lỗi định dạng không xuất hiện đồng thời trên cùng một trường", () => {
      const errors = validateIndividual(makeIndividual({ email: "" }));
      expect(errors.email).toBe("Vui lòng nhập email");
    });

    test.each(["create", "edit", "view"] as const)(
      "6.15.%# mode '%s' cho cùng kết quả với dữ liệu hợp lệ",
      (mode) => {
        expect(validateIndividual(makeIndividual(), mode)).toEqual({});
      },
    );

    test("6.16 không làm thay đổi dữ liệu form truyền vào", () => {
      const values = makeIndividual({ fullName: "" });
      const snapshot = { ...values };
      validateIndividual(values);
      expect(values).toEqual(snapshot);
    });

    test("6.17 hai lần gọi liên tiếp không ảnh hưởng lẫn nhau", () => {
      validateIndividual(makeIndividual({ fullName: "" }));
      expect(validateIndividual(makeIndividual())).toEqual({});
    });
  });
});
