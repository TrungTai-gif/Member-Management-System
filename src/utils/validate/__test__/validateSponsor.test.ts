import type { SponsorFormValues } from "../../../types/typesDonation";
import {
  SPONSOR_FILE_ACCEPT,
  validateSponsorFiles,
  validateSponsorForm,
} from "../validateSponsor";

const makeFile = (name: string): File => new File(["x"], name);

const makeForm = (
  overrides: Partial<SponsorFormValues> = {},
): SponsorFormValues => ({
  loginCode: "DN001",
  quantity: "5",
  unitPrice: "20000000",
  sponsorContent: "Tài trợ máy chiếu cho hội nghị",
  sponsorDate: "2026-01-20",
  product: "Máy chiếu Sony",
  unit: "Bộ",
  attachments: [],
  ...overrides,
});

describe("validateSponsor.ts", () => {
  describe("1. validateSponsorFiles", () => {
    test.each(["a.pdf", "a.png", "a.jpg", "a.docx", "ảnh tài trợ.png"])(
      "1.%# tệp '%s' hợp lệ",
      (name) => {
        expect(validateSponsorFiles([makeFile(name)])).toBeUndefined();
      },
    );

    test.each(["A.PDF", "a.Png", "a.JPG", "a.DOCX"])(
      "1.x đuôi viết hoa '%s' hợp lệ",
      (name) => {
        expect(validateSponsorFiles([makeFile(name)])).toBeUndefined();
      },
    );

    test.each([
      "a.exe",
      "a.doc",
      "a.xlsx",
      "a.jpeg",
      "a.gif",
      "a.txt",
      "a.pdf.exe",
      "a.docx.js",
      "a",
      "pdf",
      "a.",
      "a.pdfx",
      "a.png.",
    ])("1.y tệp '%s' không hợp lệ", (name) => {
      expect(validateSponsorFiles([makeFile(name)])).toBe(
        "Chỉ chấp nhận tệp .pdf, .png, .jpg, .docx.",
      );
    });

    test("1.z danh sách rỗng hợp lệ", () => {
      expect(validateSponsorFiles([])).toBeUndefined();
    });

    test("1.w chỉ cần một tệp sai trong nhiều tệp là báo lỗi", () => {
      expect(
        validateSponsorFiles([makeFile("a.pdf"), makeFile("b.exe")]),
      ).toEqual(expect.any(String));
      expect(
        validateSponsorFiles([makeFile("a.pdf"), makeFile("b.png")]),
      ).toBeUndefined();
    });

    test("1.v mọi đuôi trong SPONSOR_FILE_ACCEPT đều được validate chấp nhận", () => {
      SPONSOR_FILE_ACCEPT.split(",").forEach((ext) => {
        expect(validateSponsorFiles([makeFile(`tep${ext}`)])).toBeUndefined();
      });
    });

    test("1.u danh sách undefined không được làm hàm văng exception", () => {
      expect(() => validateSponsorFiles(undefined as any)).not.toThrow();
    });
  });

  describe("2. validateSponsorForm - trường bắt buộc", () => {
    test("2.1 form hợp lệ không có lỗi", () => {
      expect(validateSponsorForm(makeForm())).toEqual({});
    });

    test("2.2 để trống báo đúng thông báo", () => {
      const errors = validateSponsorForm(
        makeForm({
          loginCode: "",
          product: "",
          unit: "",
          sponsorContent: "",
          quantity: "",
          unitPrice: "",
        }),
      );
      expect(errors).toEqual({
        loginCode: "Vui lòng chọn người tài trợ.",
        product: "Vui lòng nhập sản phẩm tài trợ.",
        unit: "Vui lòng nhập đơn vị.",
        sponsorContent: "Vui lòng nhập nội dung tài trợ.",
        quantity: "Vui lòng nhập số lượng.",
        unitPrice: "Vui lòng nhập đơn giá.",
      });
    });

    test("2.3 chỉ có khoảng trắng / tab / xuống dòng bị coi là chưa nhập", () => {
      const errors = validateSponsorForm(
        makeForm({
          loginCode: " ",
          product: "\t",
          unit: "\n",
          sponsorContent: "   ",
          quantity: " ",
          unitPrice: "\t",
        }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        [
          "loginCode",
          "product",
          "quantity",
          "sponsorContent",
          "unit",
          "unitPrice",
        ].sort(),
      );
    });

    test("2.4 chỉ có ký tự zero-width bị coi là chưa nhập", () => {
      const errors = validateSponsorForm(
        makeForm({ product: "\u200b\u200b", unit: "\ufeff" }),
      );
      expect(errors.product).toBe("Vui lòng nhập sản phẩm tài trợ.");
      expect(errors.unit).toBe("Vui lòng nhập đơn vị.");
    });

    test("2.5 trường bắt buộc để trống chỉ có lỗi bắt buộc, không thêm lỗi định dạng", () => {
      const errors = validateSponsorForm(
        makeForm({ quantity: "", unitPrice: "" }),
      );
      expect(errors.quantity).toBe("Vui lòng nhập số lượng.");
      expect(errors.unitPrice).toBe("Vui lòng nhập đơn giá.");
    });

    test("2.6 form thiếu hẳn các trường (undefined) không được làm hàm văng exception", () => {
      expect(() => validateSponsorForm({} as any)).not.toThrow();
    });

    test("2.7 form thiếu hẳn các trường vẫn báo lỗi bắt buộc", () => {
      const errors = validateSponsorForm({} as any);
      expect(errors.loginCode).toBe("Vui lòng chọn người tài trợ.");
      expect(errors.quantity).toBe("Vui lòng nhập số lượng.");
    });
  });

  describe("3. validateSponsorForm - số lượng", () => {
    test.each(["1", "5", "100", "2147483647", " 7 "])(
      "3.%# '%s' hợp lệ",
      (v) => {
        expect(
          validateSponsorForm(makeForm({ quantity: v })).quantity,
        ).toBeUndefined();
      },
    );

    test.each([
      "0",
      "-1",
      "1.5",
      "0.5",
      "abc",
      "1a",
      "2147483648",
      "99999999999",
      "Infinity",
      "0x10",
      "1,5",
    ])("3.x '%s' không hợp lệ", (v) => {
      expect(validateSponsorForm(makeForm({ quantity: v })).quantity).toBe(
        "Số lượng phải là số nguyên từ 1 đến 2.147.483.647.",
      );
    });
  });

  describe("4. validateSponsorForm - đơn giá", () => {
    test.each(["1", "20000000", "0.5", "1500.75", " 100 "])(
      "4.%# '%s' hợp lệ",
      (v) => {
        expect(
          validateSponsorForm(makeForm({ unitPrice: v })).unitPrice,
        ).toBeUndefined();
      },
    );

    test.each(["0", "-5", "-0.01", "abc", "1a", "Infinity", "1e400", "0x10"])(
      "4.x '%s' không hợp lệ",
      (v) => {
        expect(validateSponsorForm(makeForm({ unitPrice: v })).unitPrice).toBe(
          "Đơn giá phải lớn hơn 0.",
        );
      },
    );
  });

  describe("5. validateSponsorForm - ngày tài trợ", () => {
    test.each(["2026-01-20", "2024-02-29", "2026-12-31", "2000-02-29"])(
      "5.%# '%s' hợp lệ",
      (v) => {
        expect(
          validateSponsorForm(makeForm({ sponsorDate: v })).sponsorDate,
        ).toBeUndefined();
      },
    );

    test.each([
      "",
      "   ",
      "abc",
      "2026-13-01",
      "2026-00-10",
      "2026-01-00",
      "2026-01-32",
      "2026-02-30",
      "2025-02-29",
      "1900-02-29",
      "2026-04-31",
      "20-01-2026",
      "2026/01/20",
      "2026-1-5",
      "0000-01-01",
      "2026-01-20T00:00:00",
      " 2026-01-20",
    ])("5.x '%s' không hợp lệ", (v) => {
      expect(
        validateSponsorForm(makeForm({ sponsorDate: v })).sponsorDate,
      ).toBe("Vui lòng chọn ngày tài trợ hợp lệ.");
    });
  });

  describe("6. validateSponsorForm - giới hạn độ dài", () => {
    test("6.1 nội dung đúng 200 ký tự hợp lệ, 201 ký tự báo lỗi", () => {
      expect(
        validateSponsorForm(makeForm({ sponsorContent: "a".repeat(200) }))
          .sponsorContent,
      ).toBeUndefined();
      expect(
        validateSponsorForm(makeForm({ sponsorContent: "a".repeat(201) }))
          .sponsorContent,
      ).toBe("Nội dung tối đa 200 ký tự.");
    });

    test("6.2 sản phẩm đúng 100 ký tự hợp lệ, 101 ký tự báo lỗi", () => {
      expect(
        validateSponsorForm(makeForm({ product: "a".repeat(100) })).product,
      ).toBeUndefined();
      expect(
        validateSponsorForm(makeForm({ product: "a".repeat(101) })).product,
      ).toBe("Sản phẩm tài trợ tối đa 100 ký tự.");
    });

    test("6.3 đơn vị đúng 50 ký tự hợp lệ, 51 ký tự báo lỗi", () => {
      expect(
        validateSponsorForm(makeForm({ unit: "a".repeat(50) })).unit,
      ).toBeUndefined();
      expect(validateSponsorForm(makeForm({ unit: "a".repeat(51) })).unit).toBe(
        "Đơn vị tối đa 50 ký tự.",
      );
    });

    test("6.4 khoảng trắng đầu cuối không được tính vào độ dài", () => {
      const errors = validateSponsorForm(
        makeForm({
          sponsorContent: `  ${"a".repeat(200)}  `,
          product: `  ${"a".repeat(100)}  `,
          unit: `  ${"a".repeat(50)}  `,
        }),
      );
      expect(errors).toEqual({});
    });

    test("6.5 ký tự tiếng Việt có dấu tính theo ký tự, không theo byte", () => {
      expect(
        validateSponsorForm(makeForm({ unit: "ệ".repeat(50) })).unit,
      ).toBeUndefined();
    });

    test("6.6 trường vượt độ dài chỉ báo lỗi độ dài, không báo lỗi bắt buộc", () => {
      const errors = validateSponsorForm(
        makeForm({ sponsorContent: "a".repeat(201) }),
      );
      expect(Object.keys(errors)).toEqual(["sponsorContent"]);
    });
  });

  describe("7. validateSponsorForm - tệp đính kèm", () => {
    test("7.1 không có tệp vẫn hợp lệ", () => {
      expect(
        validateSponsorForm(makeForm({ attachments: [] })).attachments,
      ).toBeUndefined();
    });

    test("7.2 tệp đúng định dạng không có lỗi", () => {
      expect(
        validateSponsorForm(
          makeForm({ attachments: [makeFile("a.pdf"), makeFile("b.docx")] }),
        ),
      ).toEqual({});
    });

    test("7.3 tệp sai định dạng báo lỗi vào key 'attachments'", () => {
      const errors = validateSponsorForm(
        makeForm({ attachments: [makeFile("virus.exe")] }),
      );
      expect(errors).toEqual({
        attachments: "Chỉ chấp nhận tệp .pdf, .png, .jpg, .docx.",
      });
    });

    test("7.4 attachments undefined không được làm hàm văng exception", () => {
      expect(() =>
        validateSponsorForm(makeForm({ attachments: undefined as any })),
      ).not.toThrow();
    });
  });

  describe("8. validateSponsorForm - tính chất chung", () => {
    test("8.1 nhiều lỗi cùng lúc được báo đồng thời", () => {
      const errors = validateSponsorForm(
        makeForm({
          loginCode: "",
          quantity: "0",
          unitPrice: "-1",
          sponsorDate: "abc",
          attachments: [makeFile("a.exe")],
        }),
      );
      expect(Object.keys(errors).sort()).toEqual(
        [
          "attachments",
          "loginCode",
          "quantity",
          "sponsorDate",
          "unitPrice",
        ].sort(),
      );
    });

    test("8.2 không làm thay đổi dữ liệu truyền vào", () => {
      const values = makeForm({ loginCode: "", quantity: "0" });
      const snapshot = { ...values, attachments: [...values.attachments] };
      validateSponsorForm(values);
      expect(values).toEqual(snapshot);
    });

    test("8.3 hai lần gọi liên tiếp không ảnh hưởng lẫn nhau", () => {
      validateSponsorForm(makeForm({ loginCode: "" }));
      expect(validateSponsorForm(makeForm())).toEqual({});
    });
  });
});
