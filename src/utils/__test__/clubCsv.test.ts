import type { Option } from "../../constants/options";
import type { FieldOption } from "../../hooks/useCategoryOptions";
import { parseClubCsv } from "../clubCsv";

type Categories = {
  industries: Option[];
  fields: FieldOption[];
  markets: Option[];
};

const categories: Categories = {
  industries: [
    { value: "IND01", label: "Công nghiệp" },
    { value: "IND02", label: "Dịch vụ" },
  ],
  fields: [
    { value: "F01", label: "Cơ khí", industryCode: "IND01" },
    { value: "F02", label: "Du lịch", industryCode: "IND02" },
    { value: "F03", label: "Khác", industryCode: "IND01" },
    { value: "F04", label: "Khác", industryCode: "IND02" },
  ],
  markets: [
    { value: "M01", label: "Trong nước" },
    { value: "M02", label: "Xuất khẩu" },
  ],
};

const ALL_COLUMNS: Array<[string, string]> = [
  ["stt", "STT"],
  ["code", "Mã câu lạc bộ"],
  ["nameVi", "Tên Tiếng Việt"],
  ["nameEn", "Tên Tiếng Anh"],
  ["shortName", "Tên viết tắt"],
  ["address", "Địa chỉ"],
  ["taxCode", "Mã số thuế"],
  ["phone", "Số điện thoại"],
  ["email", "Email"],
  ["website", "Website"],
  ["fanpage", "Fanpage"],
  ["foundedDate", "Ngày thành lập"],
  ["decision", "Quyết định thành lập"],
  ["industry", "Ngành"],
  ["field", "Lĩnh vực"],
  ["market", "Thị trường"],
  ["isActive", "Tình trạng hoạt động"],
];

type Record_ = Record<string, string>;

const makeRecord = (overrides: Record_ = {}): Record_ => ({
  stt: "1",
  code: "CLB01",
  nameVi: "CLB Bóng đá",
  nameEn: "Football Club",
  shortName: "FC",
  address: "1 Lê Lợi, Quận 1",
  taxCode: "0312345678",
  phone: "0903123456",
  email: "clb@gmail.com",
  website: "https://clb.vn",
  fanpage: "https://facebook.com/clb",
  foundedDate: "03/11/2020",
  decision: "QĐ-01",
  industry: "IND01",
  field: "F01",
  market: "M01",
  isActive: "Đang hoạt động",
  ...overrides,
});

const cell = (value: string): string =>
  /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

const buildCsv = (
  records: Record_[],
  columns: Array<[string, string]> = ALL_COLUMNS,
): string =>
  [
    columns.map(([, label]) => cell(label)).join(","),
    ...records.map((r) => columns.map(([key]) => cell(r[key] ?? "")).join(",")),
  ].join("\r\n");

const without = (...keys: string[]): Array<[string, string]> =>
  ALL_COLUMNS.filter(([key]) => !keys.includes(key));

const parse = (text: string, existingCodes: string[] = []) =>
  parseClubCsv(text, categories, existingCodes);

describe("clubCsv.ts - parseClubCsv", () => {
  /* ======================================================================
     1. Tiêu đề và cấu trúc file
     ====================================================================== */
  describe("1. Tiêu đề và cấu trúc file", () => {
    test("1.1 chuỗi rỗng báo 'không có dữ liệu'", () => {
      expect(() => parse("")).toThrow("File CSV không có dữ liệu.");
    });

    test("1.2 file chỉ có dòng tiêu đề báo 'không có dữ liệu'", () => {
      expect(() => parse(buildCsv([]))).toThrow("File CSV không có dữ liệu.");
    });

    test("1.3 file chỉ có dòng trống báo 'không có dữ liệu'", () => {
      expect(() => parse("\r\n\r\n,,,\r\n")).toThrow(
        "File CSV không có dữ liệu.",
      );
    });

    test("1.4 thiếu cột bắt buộc báo đúng tên các cột thiếu", () => {
      const csv = buildCsv([makeRecord()], without("industry", "market"));
      expect(() => parse(csv)).toThrow(/thiếu cột/);
      expect(() => parse(csv)).toThrow(/Ngành/);
      expect(() => parse(csv)).toThrow(/Thị trường/);
    });

    test("1.5 thiếu cột mã câu lạc bộ báo lỗi", () => {
      const csv = buildCsv([makeRecord()], without("code"));
      expect(() => parse(csv)).toThrow(/Mã câu lạc bộ/);
    });

    test("1.6 các cột không bắt buộc (email, địa chỉ, ngày...) có thể vắng mặt", () => {
      const columns = ALL_COLUMNS.filter(([key]) =>
        ["code", "nameVi", "industry", "field", "market"].includes(key),
      );
      const rows = parse(buildCsv([makeRecord()], columns));
      expect(rows).toHaveLength(1);
      expect(rows[0].errors).toEqual({});
    });

    test("1.7 tiêu đề không phân biệt hoa thường, dấu và khoảng trắng thừa", () => {
      const columns: Array<[string, string]> = [
        ["code", "  MÃ CÂU LẠC BỘ "],
        ["nameVi", "ten tieng viet"],
        ["industry", "NGÀNH"],
        ["field", "lĩnh   vực"],
        ["market", "Thi Truong"],
      ];
      const rows = parse(buildCsv([makeRecord()], columns));
      expect(rows[0].errors).toEqual({});
      expect(rows[0].values.code).toBe("CLB01");
    });

    test("1.8 tiêu đề 'Tên câu lạc bộ' cũng được hiểu là tên tiếng Việt", () => {
      const columns = ALL_COLUMNS.map(([k, l]): [string, string] =>
        k === "nameVi" ? [k, "Tên câu lạc bộ"] : [k, l],
      );
      expect(parse(buildCsv([makeRecord()], columns))[0].values.nameVi).toBe(
        "CLB Bóng đá",
      );
    });

    test("1.9 cột STT bị bỏ qua, không đưa vào dữ liệu", () => {
      const rows = parse(buildCsv([makeRecord({ stt: "99" })]));
      expect(rows[0].values).not.toHaveProperty("stt");
      expect(rows[0].errors).toEqual({});
    });

    test("1.10 cột không được hỗ trợ báo lỗi rõ ràng", () => {
      const columns: Array<[string, string]> = [
        ...ALL_COLUMNS,
        ["x", "Cột lạ"],
      ];
      expect(() => parse(buildCsv([makeRecord({ x: "1" })], columns))).toThrow(
        /chưa được hỗ trợ/,
      );
    });

    test("1.11 cột bị lặp báo lỗi", () => {
      const columns: Array<[string, string]> = [
        ...ALL_COLUMNS,
        ["code", "Mã câu lạc bộ"],
      ];
      expect(() => parse(buildCsv([makeRecord()], columns))).toThrow(/bị lặp/);
    });

    test("1.12 hai tiêu đề cùng chỉ tên tiếng Việt cũng bị coi là lặp", () => {
      const columns: Array<[string, string]> = [
        ...ALL_COLUMNS,
        ["nameVi", "Tên câu lạc bộ"],
      ];
      expect(() => parse(buildCsv([makeRecord()], columns))).toThrow(/bị lặp/);
    });

    test("1.13 thứ tự cột tùy ý vẫn đọc đúng", () => {
      const reversed = [...ALL_COLUMNS].reverse();
      const rows = parse(buildCsv([makeRecord()], reversed));
      expect(rows[0].errors).toEqual({});
      expect(rows[0].values.code).toBe("CLB01");
      expect(rows[0].values.market).toBe("M01");
    });

    test("1.14 file có BOM ở đầu vẫn nhận ra cột đầu tiên", () => {
      const rows = parse("﻿" + buildCsv([makeRecord()]));
      expect(rows[0].errors).toEqual({});
    });

    test("1.15 file dùng dấu chấm phẩy (Excel tiếng Việt) đọc được", () => {
      const csv = buildCsv([makeRecord({ address: "1 Lê Lợi" })]).replace(
        /,/g,
        ";",
      );
      const rows = parse(csv);
      expect(rows[0].errors).toEqual({});
      expect(rows[0].values.address).toBe("1 Lê Lợi");
    });

    test("1.16 tiêu đề có cột rỗng ở cuối (Excel thừa dấu phẩy) không bị coi là cột lạ", () => {
      const csv = buildCsv([makeRecord()])
        .split("\r\n")
        .map((line) => line + ",")
        .join("\r\n");
      const rows = parse(csv);
      expect(rows).toHaveLength(1);
      expect(rows[0].errors).toEqual({});
    });
  });

  /* ======================================================================
     2. Đọc dữ liệu dòng
     ====================================================================== */
  describe("2. Đọc dữ liệu dòng", () => {
    test("2.1 dòng hợp lệ không có lỗi và đủ giá trị", () => {
      const [row] = parse(buildCsv([makeRecord()]));
      expect(row.errors).toEqual({});
      expect(row.values).toMatchObject({
        code: "CLB01",
        nameVi: "CLB Bóng đá",
        nameEn: "Football Club",
        shortName: "FC",
        address: "1 Lê Lợi, Quận 1",
        taxCode: "0312345678",
        phone: "0903123456",
        email: "clb@gmail.com",
        website: "https://clb.vn",
        fanpage: "https://facebook.com/clb",
        foundedDate: "2020-11-03",
        decision: "QĐ-01",
        industry: "IND01",
        field: "F01",
        market: "M01",
        isActive: true,
      });
    });

    test("2.2 số dòng bắt đầu từ 2 (dòng 1 là tiêu đề) và tăng dần", () => {
      const rows = parse(
        buildCsv([
          makeRecord({ code: "A1" }),
          makeRecord({ code: "A2" }),
          makeRecord({ code: "A3" }),
        ]),
      );
      expect(rows.map((r) => r.line)).toEqual([2, 3, 4]);
    });

    test("2.3 khoảng trắng đầu/cuối của từng ô bị cắt bỏ", () => {
      const [row] = parse(
        buildCsv([makeRecord({ code: "  CLB01  ", nameVi: " CLB A " })]),
      );
      expect(row.values.code).toBe("CLB01");
      expect(row.values.nameVi).toBe("CLB A");
    });

    test("2.4 dòng ít ô hơn tiêu đề báo lỗi 'Số cột không khớp'", () => {
      const csv = buildCsv([makeRecord()]) + "\r\nCLB02,CLB B";
      const rows = parse(csv);
      expect(rows[1].errors.columns).toBe("Số cột không khớp dòng tiêu đề.");
      expect(rows[0].errors.columns).toBeUndefined();
    });

    test("2.5 dòng nhiều ô hơn tiêu đề báo lỗi 'Số cột không khớp'", () => {
      const [header, line] = buildCsv([makeRecord()]).split("\r\n");
      const rows = parse([header, line + ",thừa"].join("\r\n"));
      expect(rows[0].errors.columns).toBe("Số cột không khớp dòng tiêu đề.");
    });

    test("2.6 ô có dấu phẩy, ngoặc kép và xuống dòng được đọc đúng", () => {
      const [row] = parse(
        buildCsv([makeRecord({ address: 'Số 1, "Tòa A"\r\nQuận 1' })]),
      );
      expect(row.values.address).toBe('Số 1, "Tòa A"\r\nQuận 1');
      expect(row.errors).toEqual({});
    });

    test("2.7 dữ liệu liên hệ (contacts) luôn có đúng một liên hệ rỗng và không sinh lỗi", () => {
      const [row] = parse(buildCsv([makeRecord()]));
      expect(row.values.contacts).toHaveLength(1);
      expect(
        Object.keys(row.errors).some((k) => k.startsWith("contacts")),
      ).toBe(false);
    });

    test("2.8 mỗi dòng có đối tượng values riêng, không dùng chung tham chiếu", () => {
      const rows = parse(
        buildCsv([makeRecord({ code: "A1" }), makeRecord({ code: "A2" })]),
      );
      expect(rows[0].values).not.toBe(rows[1].values);
      expect(rows[0].values.contacts).not.toBe(rows[1].values.contacts);
    });

    test("2.9 không làm thay đổi danh mục và danh sách mã đã có truyền vào", () => {
      const cats = JSON.parse(JSON.stringify(categories)) as Categories;
      const codes = ["X1", "X2"];
      const snapshot = JSON.stringify([cats, codes]);
      parseClubCsv(buildCsv([makeRecord()]), cats, codes);
      expect(JSON.stringify([cats, codes])).toBe(snapshot);
    });

    test("2.10 dòng trống ở giữa file không làm lệch số dòng báo lỗi", () => {
      const blank = ALL_COLUMNS.map(() => "").join(",");
      const csv = [
        buildCsv([makeRecord({ code: "A1" })]),
        blank,
        buildCsv([makeRecord({ code: "A2" })]).split("\r\n")[1],
      ].join("\r\n");
      const rows = parse(csv);
      expect(rows.map((r) => r.values.code)).toEqual(["A1", "A2"]);
      expect(rows[1].line).toBe(4);
    });

    test("2.11 file có nhiều dòng (500 dòng) đọc đủ và nhanh", () => {
      const records = Array.from({ length: 500 }, (_, i) =>
        makeRecord({ code: `CLB${i}`, nameVi: `CLB số ${i}` }),
      );
      const start = Date.now();
      const rows = parse(buildCsv(records));
      expect(Date.now() - start).toBeLessThan(2000);
      expect(rows).toHaveLength(500);
      expect(rows.every((r) => Object.keys(r.errors).length === 0)).toBe(true);
    });
  });

  /* ======================================================================
     3. Các trường bắt buộc và định dạng
     ====================================================================== */
  describe("3. Trường bắt buộc và định dạng", () => {
    test.each(["code", "nameVi", "industry", "field", "market"])(
      "3.1 để trống '%s' báo lỗi bắt buộc đúng khóa",
      (key) => {
        const [row] = parse(buildCsv([makeRecord({ [key]: "" })]));
        expect(row.errors[key]).toContain("Vui lòng nhập hoặc chọn");
      },
    );

    test("3.2 trường chỉ có khoảng trắng bị coi là chưa nhập", () => {
      const [row] = parse(buildCsv([makeRecord({ code: "   ", nameVi: " " })]));
      expect(row.errors.code).toBeDefined();
      expect(row.errors.nameVi).toBeDefined();
    });

    test("3.3 email sai định dạng báo lỗi, đúng thì hợp lệ", () => {
      expect(
        parse(buildCsv([makeRecord({ email: "abc" })]))[0].errors.email,
      ).toBeDefined();
      expect(parse(buildCsv([makeRecord({ email: "" })]))[0].errors).toEqual(
        {},
      );
    });

    test("3.4 số điện thoại sai định dạng báo lỗi", () => {
      expect(
        parse(buildCsv([makeRecord({ phone: "123" })]))[0].errors.phone,
      ).toBeDefined();
    });

    test("3.5 mã vượt 50 ký tự báo lỗi giới hạn độ dài", () => {
      const [row] = parse(buildCsv([makeRecord({ code: "A".repeat(51) })]));
      expect(row.errors.code).toContain("50");
    });

    test("3.6 tên tiếng Việt vượt 150 ký tự báo lỗi giới hạn độ dài", () => {
      const [row] = parse(buildCsv([makeRecord({ nameVi: "A".repeat(151) })]));
      expect(row.errors.nameVi).toContain("150");
    });

    test("3.7 mã đúng 50 ký tự và tên đúng 150 ký tự vẫn hợp lệ", () => {
      const [row] = parse(
        buildCsv([
          makeRecord({ code: "A".repeat(50), nameVi: "B".repeat(150) }),
        ]),
      );
      expect(row.errors).toEqual({});
    });

    test("3.8 mỗi dòng chỉ báo lỗi ở đúng ô sai, các dòng khác không bị ảnh hưởng", () => {
      const rows = parse(
        buildCsv([
          makeRecord({ code: "A1" }),
          makeRecord({ code: "A2", email: "xyz" }),
          makeRecord({ code: "A3" }),
        ]),
      );
      expect(rows[0].errors).toEqual({});
      expect(Object.keys(rows[1].errors)).toEqual(["email"]);
      expect(rows[2].errors).toEqual({});
    });
  });

  /* ======================================================================
     4. Tình trạng hoạt động
     ====================================================================== */
  describe("4. Tình trạng hoạt động", () => {
    test.each(["Đang hoạt động", "đang hoạt động", "ACTIVE", "TRUE", "1"])(
      "4.1 '%s' là đang hoạt động",
      (isActive) => {
        const [row] = parse(buildCsv([makeRecord({ isActive })]));
        expect(row.values.isActive).toBe(true);
        expect(row.errors.isActive).toBeUndefined();
      },
    );

    test.each([
      "Ngưng hoạt động",
      "Ngừng hoạt động",
      "NGỪNG HOẠT ĐỘNG",
      "inactive",
      "false",
      "0",
    ])("4.2 '%s' là ngưng hoạt động", (isActive) => {
      const [row] = parse(buildCsv([makeRecord({ isActive })]));
      expect(row.values.isActive).toBe(false);
      expect(row.errors.isActive).toBeUndefined();
    });

    test("4.3 để trống hoặc chỉ khoảng trắng mặc định là đang hoạt động, không lỗi", () => {
      ["", "   "].forEach((isActive) => {
        const [row] = parse(buildCsv([makeRecord({ isActive })]));
        expect(row.values.isActive).toBe(true);
        expect(row.errors.isActive).toBeUndefined();
      });
    });

    test.each(["abc", "Có", "yes", "2", "Tạm dừng"])(
      "4.4 giá trị lạ '%s' báo lỗi tình trạng hoạt động",
      (isActive) => {
        const [row] = parse(buildCsv([makeRecord({ isActive })]));
        expect(row.errors.isActive).toBe("Tình trạng hoạt động không hợp lệ.");
      },
    );

    test("4.5 không có cột tình trạng thì mặc định đang hoạt động", () => {
      const [row] = parse(buildCsv([makeRecord()], without("isActive")));
      expect(row.values.isActive).toBe(true);
      expect(row.errors).toEqual({});
    });
  });

  /* ======================================================================
     5. Ngày thành lập
     ====================================================================== */
  describe("5. Ngày thành lập", () => {
    test.each([
      ["03/11/2020", "2020-11-03"],
      ["3/1/2020", "2020-01-03"],
      ["2020-11-03", "2020-11-03"],
      ["2020-11-03T00:00:00+00:00", "2020-11-03"],
      ["2020/11/03", "2020-11-03"],
    ])("5.1 '%s' được chuyển thành '%s'", (input, expected) => {
      const [row] = parse(buildCsv([makeRecord({ foundedDate: input })]));
      expect(row.values.foundedDate).toBe(expected);
      expect(row.errors.foundedDate).toBeUndefined();
    });

    test("5.2 để trống không lỗi", () => {
      const [row] = parse(buildCsv([makeRecord({ foundedDate: "" })]));
      expect(row.values.foundedDate).toBe("");
      expect(row.errors).toEqual({});
    });

    test.each([
      "31/02/2020",
      "29/02/2021",
      "32/01/2020",
      "11/13/2020",
      "abc",
      "03/11/20",
    ])(
      "5.3 ngày không tồn tại hoặc sai định dạng '%s' báo lỗi",
      (foundedDate) => {
        const [row] = parse(buildCsv([makeRecord({ foundedDate })]));
        expect(row.errors.foundedDate).toBeDefined();
      },
    );

    test("5.4 ngày nhuận 29/02/2020 hợp lệ", () => {
      const [row] = parse(
        buildCsv([makeRecord({ foundedDate: "29/02/2020" })]),
      );
      expect(row.values.foundedDate).toBe("2020-02-29");
      expect(row.errors.foundedDate).toBeUndefined();
    });

    test("5.5 ngày thành lập ở tương lai báo lỗi", () => {
      const [row] = parse(
        buildCsv([makeRecord({ foundedDate: "01/01/2999" })]),
      );
      expect(row.errors.foundedDate).toBeDefined();
    });

    test("5.6 định dạng dd-mm-yyyy không được lưu thành ngày sai một cách im lặng", () => {
      const [row] = parse(
        buildCsv([makeRecord({ foundedDate: "03-11-2020" })]),
      );
      expect(
        row.errors.foundedDate !== undefined ||
          row.values.foundedDate === "2020-11-03",
      ).toBe(true);
    });
  });

  /* ======================================================================
     6. Ngành, lĩnh vực, thị trường
     ====================================================================== */
  describe("6. Ngành, lĩnh vực, thị trường", () => {
    test("6.1 nhập mã danh mục thì giữ nguyên mã", () => {
      const [row] = parse(buildCsv([makeRecord()]));
      expect(row.values.industry).toBe("IND01");
      expect(row.values.field).toBe("F01");
      expect(row.values.market).toBe("M01");
    });

    test("6.2 mã nhập khác hoa thường được chuẩn về mã gốc", () => {
      const [row] = parse(
        buildCsv([
          makeRecord({ industry: "ind01", field: "f01", market: "m01" }),
        ]),
      );
      expect(row.values.industry).toBe("IND01");
      expect(row.values.field).toBe("F01");
      expect(row.values.market).toBe("M01");
      expect(row.errors).toEqual({});
    });

    test("6.3 nhập nhãn (có dấu hoặc không dấu) được đổi sang mã", () => {
      const [a] = parse(
        buildCsv([
          makeRecord({
            industry: "Công nghiệp",
            field: "Cơ khí",
            market: "Trong nước",
          }),
        ]),
      );
      expect(a.errors).toEqual({});
      expect(a.values.industry).toBe("IND01");
      expect(a.values.field).toBe("F01");
      expect(a.values.market).toBe("M01");

      const [b] = parse(
        buildCsv([
          makeRecord({
            industry: "cong nghiep",
            field: "co khi",
            market: "XUAT KHAU",
          }),
        ]),
      );
      expect(b.values.industry).toBe("IND01");
      expect(b.values.market).toBe("M02");
    });

    test("6.4 danh mục không tồn tại báo lỗi kèm tên cột", () => {
      const [row] = parse(
        buildCsv([makeRecord({ industry: "Không có", market: "Không có" })]),
      );
      expect(row.errors.industry).toContain("Ngành");
      expect(row.errors.market).toContain("Thị trường");
    });

    test("6.5 danh mục không tồn tại vẫn giữ nguyên giá trị người dùng nhập để hiển thị", () => {
      const [row] = parse(buildCsv([makeRecord({ market: "Không có" })]));
      expect(row.values.market).toBe("Không có");
    });

    test("6.6 lĩnh vực không thuộc ngành đã chọn báo lỗi", () => {
      const [row] = parse(
        buildCsv([makeRecord({ industry: "IND01", field: "F02" })]),
      );
      expect(row.errors.field).toBe("Lĩnh vực không thuộc ngành đã chọn.");
    });

    test("6.7 lĩnh vực nhập bằng nhãn nhưng thuộc ngành khác cũng báo lỗi", () => {
      const [row] = parse(
        buildCsv([makeRecord({ industry: "Công nghiệp", field: "Du lịch" })]),
      );
      expect(row.errors.field).toBe("Lĩnh vực không thuộc ngành đã chọn.");
    });

    test("6.8 nhập mã lĩnh vực trùng nhãn ở hai ngành vẫn đúng khi dùng mã", () => {
      const [row] = parse(
        buildCsv([makeRecord({ industry: "IND02", field: "F04" })]),
      );
      expect(row.errors).toEqual({});
      expect(row.values.field).toBe("F04");
    });

    // File do chính chức năng xuất CSV tạo ra ghi nhãn, không ghi mã.
    test("6.9 nhãn lĩnh vực trùng ở hai ngành được xác định theo ngành của dòng đó", () => {
      const rows = parse(
        buildCsv([
          makeRecord({ code: "A1", industry: "Công nghiệp", field: "Khác" }),
          makeRecord({ code: "A2", industry: "Dịch vụ", field: "Khác" }),
        ]),
      );
      expect(rows[0].errors).toEqual({});
      expect(rows[0].values.field).toBe("F03");
      expect(rows[1].errors).toEqual({});
      expect(rows[1].values.field).toBe("F04");
    });

    test("6.10 nhãn ngành trùng nhau giữa hai mục (không xác định được) báo lỗi, không chọn bừa", () => {
      const cats: Categories = {
        ...categories,
        markets: [
          { value: "M01", label: "Châu Á" },
          { value: "M02", label: "Châu Á" },
        ],
      };
      const [row] = parseClubCsv(
        buildCsv([makeRecord({ market: "Châu Á" })]),
        cats,
        [],
      );
      expect(row.errors.market).toBeDefined();
      expect(row.values.market).toBe("Châu Á");
    });

    test("6.11 ưu tiên khớp mã trước khi khớp nhãn", () => {
      const cats: Categories = {
        ...categories,
        markets: [
          { value: "M01", label: "M02" },
          { value: "M02", label: "Xuất khẩu" },
        ],
      };
      const [row] = parseClubCsv(
        buildCsv([makeRecord({ market: "M02" })]),
        cats,
        [],
      );
      expect(row.values.market).toBe("M02");
    });

    test("6.12 danh mục rỗng (API chưa tải xong) báo lỗi chứ không văng exception", () => {
      const empty: Categories = { industries: [], fields: [], markets: [] };
      expect(() =>
        parseClubCsv(buildCsv([makeRecord()]), empty, []),
      ).not.toThrow();
      const [row] = parseClubCsv(buildCsv([makeRecord()]), empty, []);
      expect(row.errors.industry).toBeDefined();
    });

    test("6.13 khi ngành bị sai thì lĩnh vực hợp lệ không bị báo nhầm là 'không thuộc ngành'", () => {
      const [row] = parse(
        buildCsv([makeRecord({ industry: "Không có", field: "F01" })]),
      );
      expect(row.errors.industry).toBeDefined();
      expect(row.errors.field).toBeUndefined();
    });
  });

  /* ======================================================================
     7. Mã câu lạc bộ trùng
     ====================================================================== */
  describe("7. Mã câu lạc bộ trùng", () => {
    test("7.1 trùng với mã đã có trong hệ thống báo lỗi", () => {
      const [row] = parse(buildCsv([makeRecord({ code: "CLB01" })]), ["CLB01"]);
      expect(row.errors.code).toBe("Mã câu lạc bộ đã tồn tại.");
    });

    test("7.2 so sánh mã đã có không phân biệt hoa thường, dấu và khoảng trắng", () => {
      const [row] = parse(buildCsv([makeRecord({ code: "clb 01" })]), [
        "CLB 01",
      ]);
      expect(row.errors.code).toBe("Mã câu lạc bộ đã tồn tại.");
    });

    test("7.3 mã khác nhau không báo trùng", () => {
      const [row] = parse(buildCsv([makeRecord({ code: "CLB02" })]), ["CLB01"]);
      expect(row.errors.code).toBeUndefined();
    });

    test("7.4 hai dòng trùng mã trong file đều bị báo lỗi", () => {
      const rows = parse(
        buildCsv([
          makeRecord({ code: "A1" }),
          makeRecord({ code: "B1" }),
          makeRecord({ code: "a1" }),
        ]),
      );
      expect(rows[0].errors.code).toBe(
        "Mã câu lạc bộ bị trùng trong file CSV.",
      );
      expect(rows[1].errors.code).toBeUndefined();
      expect(rows[2].errors.code).toBe(
        "Mã câu lạc bộ bị trùng trong file CSV.",
      );
    });

    test("7.5 ba dòng trùng mã đều bị báo", () => {
      const rows = parse(
        buildCsv([
          makeRecord({ code: "A1" }),
          makeRecord({ code: "A1" }),
          makeRecord({ code: "A1" }),
        ]),
      );
      expect(rows.every((r) => r.errors.code !== undefined)).toBe(true);
    });

    test("7.6 trùng cả trong file lẫn với hệ thống thì chỉ có một thông báo cho ô mã", () => {
      const rows = parse(
        buildCsv([makeRecord({ code: "A1" }), makeRecord({ code: "A1" })]),
        ["A1"],
      );
      rows.forEach((r) => expect(typeof r.errors.code).toBe("string"));
    });

    test("7.7 nhiều dòng để trống mã không bị báo là trùng nhau", () => {
      const rows = parse(
        buildCsv([makeRecord({ code: "" }), makeRecord({ code: "" })]),
      );
      rows.forEach((r) => {
        expect(r.errors.code).toContain("Vui lòng nhập hoặc chọn");
      });
    });

    test("7.8 danh sách mã hệ thống có phần tử rỗng không làm dòng thiếu mã bị báo 'đã tồn tại'", () => {
      const [row] = parse(buildCsv([makeRecord({ code: "" })]), [""]);
      expect(row.errors.code).toContain("Vui lòng nhập hoặc chọn");
    });
  });

  /* ======================================================================
     8. Tệp do chức năng xuất CSV của trang Club tạo ra
     ====================================================================== */
  describe("8. Nhập lại tệp xuất từ trang Club", () => {
    const exported = (rows: string[][]): string =>
      "﻿" +
      [
        [
          "Mã câu lạc bộ",
          "Tên câu lạc bộ",
          "Ngành",
          "Lĩnh vực",
          "Thị trường",
          "Tình trạng hoạt động",
        ],
        ...rows,
      ]
        .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
        .join("\r\n");

    test("8.1 tệp xuất (toàn bộ ô trong ngoặc kép, có BOM) nhập lại không có lỗi", () => {
      const rows = parse(
        exported([
          [
            "CLB01",
            "CLB Bóng đá",
            "Công nghiệp",
            "Cơ khí",
            "Trong nước",
            "Đang hoạt động",
          ],
          [
            "CLB02",
            'CLB "Cờ vua"',
            "Dịch vụ",
            "Du lịch",
            "Xuất khẩu",
            "Ngưng hoạt động",
          ],
        ]),
      );
      expect(rows.map((r) => r.errors)).toEqual([{}, {}]);
      expect(rows[1].values.nameVi).toBe('CLB "Cờ vua"');
      expect(rows[1].values.isActive).toBe(false);
      expect(rows[0].values.industry).toBe("IND01");
    });

    test("8.2 tệp xuất có lĩnh vực 'Khác' của cả hai ngành nhập lại được", () => {
      const rows = parse(
        exported([
          [
            "A1",
            "Tên A",
            "Công nghiệp",
            "Khác",
            "Trong nước",
            "Đang hoạt động",
          ],
          ["A2", "Tên B", "Dịch vụ", "Khác", "Trong nước", "Đang hoạt động"],
        ]),
      );
      expect(rows.map((r) => r.errors)).toEqual([{}, {}]);
    });
  });
});
