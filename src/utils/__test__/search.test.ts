import { normalizeText, searchItems } from "../search";

type Person = {
  name: string;
  org?: string | null;
  phone?: string | number | null;
  code?: string | number | null;
};

const people: Person[] = [
  { name: "Nguyễn Văn An", org: "HCA", phone: "0903123456", code: "KH001" },
  {
    name: "Đặng Thị Bình",
    org: "Công ty ABC",
    phone: "+84 912 345 678",
    code: "KH002",
  },
  { name: "Trần Đức Cường", org: "HCA", phone: "028-3822-1234", code: "KH003" },
  { name: "Lê Thị Dung", org: null, phone: null, code: 4 },
];

const getFields = (p: Person) => [p.name, p.org, p.phone, p.code];
const names = (list: Person[]) => list.map((p) => p.name);

describe("search.ts", () => {
  describe("1. normalizeText", () => {
    test.each([null, undefined])(
      "1.%# giá trị %j thành chuỗi rỗng",
      (value) => {
        expect(normalizeText(value)).toBe("");
      },
    );

    test.each([
      ["Nguyễn Văn An", "nguyen van an"],
      ["Đặng Thị Bình", "dang thi binh"],
      ["ĐẶNG", "dang"],
      ["đức", "duc"],
      ["Ưu Ơn Ấm Ế Ổ Ự", "uu on am e o u"],
      ["ắằẳẵặ", "aaaaa"],
      ["ấầẩẫậ", "aaaaa"],
      ["ếềểễệ", "eeeee"],
      ["ốồổỗộ", "ooooo"],
      ["ớờởỡợ", "ooooo"],
      ["ứừửữự", "uuuuu"],
      ["ýỳỷỹỵ", "yyyyy"],
      ["íìỉĩị", "iiiii"],
    ])("1.x '%s' thành '%s'", (input, expected) => {
      expect(normalizeText(input)).toBe(expected);
    });

    test("1.y chữ có dấu dựng sẵn và dấu tách rời cho cùng kết quả", () => {
      const composed = "Nguy\u1ec5n";
      const decomposed = "Nguye\u0302\u0303n";
      expect(normalizeText(composed)).toBe("nguyen");
      expect(normalizeText(decomposed)).toBe("nguyen");
    });

    test.each([
      ["  nguyen   van  ", "nguyen van"],
      ["nguyen\tvan\nan", "nguyen van an"],
      ["nguyen\u00a0van", "nguyen van"],
      ["   ", ""],
      ["\t\n", ""],
    ])(
      "1.z khoảng trắng '%s' được gộp và cắt thành '%s'",
      (input, expected) => {
        expect(normalizeText(input)).toBe(expected);
      },
    );

    test("1.w số được chuyển thành chuỗi, số 0 không bị coi là rỗng", () => {
      expect(normalizeText(0)).toBe("0");
      expect(normalizeText(123)).toBe("123");
      expect(normalizeText(-5.5)).toBe("-5.5");
    });

    test("1.v chuẩn hóa hai lần cho cùng kết quả như một lần", () => {
      ["Đặng  Thị Bình", " ƯƠN ", "A\tB", "Ấm"].forEach((text) => {
        expect(normalizeText(normalizeText(text))).toBe(normalizeText(text));
      });
    });

    test("1.u ký tự zero-width được bỏ đi", () => {
      expect(normalizeText("Nguy\u200bễn")).toBe("nguyen");
      expect(normalizeText("\u200b")).toBe("");
      expect(normalizeText("\ufeffAn")).toBe("an");
    });

    test("1.t giữ nguyên chữ số và ký tự đặc biệt", () => {
      expect(normalizeText("C++ & .NET (2026)")).toBe("c++ & .net (2026)");
    });
  });

  describe("2. searchItems - từ khóa rỗng", () => {
    test.each(["", " ", "   ", "\t", "\n", "\u200b"])(
      "2.%# từ khóa %j trả về toàn bộ danh sách",
      (keyword) => {
        expect(searchItems(people, keyword, getFields)).toEqual(people);
      },
    );

    test.each([undefined, null])(
      "2.x từ khóa %j không văng exception và trả về toàn bộ",
      (keyword) => {
        expect(searchItems(people, keyword as any, getFields)).toEqual(people);
      },
    );

    test("2.y danh sách rỗng trả về danh sách rỗng", () => {
      expect(searchItems([], "abc", getFields)).toEqual([]);
      expect(searchItems([], "", getFields)).toEqual([]);
    });
  });

  describe("3. searchItems - khớp theo chữ", () => {
    test("3.1 không phân biệt hoa thường", () => {
      expect(names(searchItems(people, "NGUYEN", getFields))).toEqual([
        "Nguyễn Văn An",
      ]);
    });

    test("3.2 gõ không dấu tìm được chữ có dấu", () => {
      expect(names(searchItems(people, "nguyen", getFields))).toEqual([
        "Nguyễn Văn An",
      ]);
      expect(names(searchItems(people, "dang", getFields))).toEqual([
        "Đặng Thị Bình",
      ]);
      expect(names(searchItems(people, "duc", getFields))).toEqual([
        "Trần Đức Cường",
      ]);
    });

    test("3.3 gõ có dấu tìm được chữ có dấu", () => {
      expect(names(searchItems(people, "Nguyễn", getFields))).toEqual([
        "Nguyễn Văn An",
      ]);
      expect(names(searchItems(people, "Đức", getFields))).toEqual([
        "Trần Đức Cường",
      ]);
    });

    test("3.4 gõ có dấu tìm được dữ liệu không dấu", () => {
      const items = [{ name: "Nguyen Van An" }, { name: "Tran Van B" }];
      expect(
        searchItems(items, "Nguyễn", (i) => [i.name]).map((i) => i.name),
      ).toEqual(["Nguyen Van An"]);
    });

    test("3.5 khớp một phần của từ", () => {
      expect(names(searchItems(people, "ngu", getFields))).toEqual([
        "Nguyễn Văn An",
      ]);
      expect(names(searchItems(people, "uyen", getFields))).toEqual([
        "Nguyễn Văn An",
      ]);
    });

    test("3.6 nhiều từ khóa phải đều xuất hiện, không cần đúng thứ tự", () => {
      expect(names(searchItems(people, "an van", getFields))).toEqual([
        "Nguyễn Văn An",
      ]);
      expect(names(searchItems(people, "van nguyen", getFields))).toEqual([
        "Nguyễn Văn An",
      ]);
    });

    test("3.7 một trong các từ khóa không khớp thì loại phần tử", () => {
      expect(searchItems(people, "nguyen binh", getFields)).toEqual([]);
    });

    test("3.8 các từ khóa có thể nằm ở các trường khác nhau", () => {
      expect(names(searchItems(people, "an hca", getFields))).toEqual([
        "Nguyễn Văn An",
        "Trần Đức Cường",
      ]);
      expect(names(searchItems(people, "cuong hca", getFields))).toEqual([
        "Trần Đức Cường",
      ]);
    });

    test("3.9 khoảng trắng thừa trong từ khóa được bỏ qua", () => {
      expect(
        names(searchItems(people, "  nguyen    van  ", getFields)),
      ).toEqual(["Nguyễn Văn An"]);
    });

    test("3.10 không khớp thì trả về danh sách rỗng", () => {
      expect(searchItems(people, "khong-ton-tai", getFields)).toEqual([]);
    });

    test("3.11 giữ nguyên thứ tự gốc của danh sách", () => {
      expect(names(searchItems(people, "hca", getFields))).toEqual([
        "Nguyễn Văn An",
        "Trần Đức Cường",
      ]);
    });

    test("3.12 từ khóa chứa ký tự đặc biệt của regex không văng exception", () => {
      const items = [{ name: "C++ Developer" }, { name: "Java (Senior)" }];
      const fields = (i: { name: string }) => [i.name];
      ["c++", "(senior)", "a[b", "*", "\\", "?", ".*", "$"].forEach(
        (keyword) => {
          expect(() => searchItems(items, keyword, fields)).not.toThrow();
        },
      );
      expect(searchItems(items, "c++", fields)).toEqual([items[0]]);
      expect(searchItems(items, "(senior)", fields)).toEqual([items[1]]);
    });

    test("3.13 từ khóa là số được chấp nhận", () => {
      expect(names(searchItems(people, 123 as any, getFields))).toEqual([
        "Nguyễn Văn An",
        "Đặng Thị Bình",
        "Trần Đức Cường",
      ]);
    });
  });

  describe("4. searchItems - các trường dữ liệu", () => {
    test("4.1 trường null và undefined bị bỏ qua, không văng exception", () => {
      const items = [{ a: null, b: undefined, c: "abc" }];
      expect(searchItems(items, "abc", (i) => [i.a, i.b, i.c])).toEqual(items);
    });

    test("4.2 trường dạng số được tìm thấy", () => {
      expect(names(searchItems(people, "4", getFields))).toContain(
        "Lê Thị Dung",
      );
    });

    test("4.3 số 0 không bị coi là rỗng", () => {
      const items = [{ qty: 0 }, { qty: 5 }];
      expect(searchItems(items, "0", (i) => [i.qty])).toEqual([{ qty: 0 }]);
    });

    test("4.4 phần tử không có trường nào thì bị loại khi có từ khóa", () => {
      expect(searchItems(people, "abc", () => [])).toEqual([]);
    });

    test("4.5 phần tử không có trường nào vẫn được giữ khi không có từ khóa", () => {
      expect(searchItems(people, "", () => [])).toEqual(people);
    });

    test("4.6 hàm lấy trường chỉ được dùng cho phần tử đang xét", () => {
      const seen: string[] = [];
      searchItems(people, "nguyen", (p) => {
        seen.push(p.name);
        return [p.name];
      });
      expect(seen.length).toBe(people.length);
    });

    test("4.7 chỉ tìm trong các trường được trả về", () => {
      expect(searchItems(people, "hca", (p) => [p.name])).toEqual([]);
    });
  });

  describe("5. searchItems - tìm theo số", () => {
    test("5.1 tìm theo một phần số điện thoại", () => {
      expect(names(searchItems(people, "903123", getFields))).toEqual([
        "Nguyễn Văn An",
      ]);
    });

    test("5.2 tìm theo cả số điện thoại", () => {
      expect(names(searchItems(people, "0903123456", getFields))).toEqual([
        "Nguyễn Văn An",
      ]);
    });

    test("5.3 số điện thoại lưu có dấu ngăn cách vẫn tìm được khi gõ liền", () => {
      expect(names(searchItems(people, "02838221234", getFields))).toEqual([
        "Trần Đức Cường",
      ]);
      expect(names(searchItems(people, "84912345678", getFields))).toEqual([
        "Đặng Thị Bình",
      ]);
    });

    test("5.4 gõ số điện thoại có khoảng trắng ngăn cách vẫn tìm được", () => {
      expect(names(searchItems(people, "0903 123 456", getFields))).toEqual([
        "Nguyễn Văn An",
      ]);
    });

    test.each(["0903-123-456", "0903.123.456", "(0903) 123456"])(
      "5.5.%# gõ số điện thoại có dấu ngăn cách '%s' vẫn tìm được",
      (keyword) => {
        expect(names(searchItems(people, keyword, getFields))).toEqual([
          "Nguyễn Văn An",
        ]);
      },
    );

    test("5.6 số tiền có dấu chấm ngăn cách tìm được khi gõ liền", () => {
      const items = [{ amount: "1.000.000" }, { amount: "2.500.000" }];
      expect(searchItems(items, "1000000", (i) => [i.amount])).toEqual([
        { amount: "1.000.000" },
      ]);
    });

    test("5.7 các chữ số của hai trường khác nhau không ghép thành một số", () => {
      const items = [{ a: "12", b: "34" }];
      expect(searchItems(items, "1234", (i) => [i.a, i.b])).toEqual([]);
    });

    test("5.8 mã có cả chữ lẫn số vẫn tìm được theo từng phần", () => {
      expect(names(searchItems(people, "kh002", getFields))).toEqual([
        "Đặng Thị Bình",
      ]);
      expect(names(searchItems(people, "002", getFields))).toEqual([
        "Đặng Thị Bình",
      ]);
    });
  });

  describe("6. searchItems - tính chất chung", () => {
    test("6.1 không làm thay đổi mảng truyền vào", () => {
      const copy = people.map((p) => ({ ...p }));
      searchItems(people, "nguyen", getFields);
      expect(people).toEqual(copy);
    });

    test("6.2 các phần tử trả về là chính các đối tượng gốc", () => {
      const result = searchItems(people, "nguyen", getFields);
      expect(result[0]).toBe(people[0]);
    });

    test("6.3 gọi liên tiếp cho cùng kết quả", () => {
      const first = searchItems(people, "hca", getFields);
      const second = searchItems(people, "hca", getFields);
      expect(second).toEqual(first);
    });

    test("6.4 danh sách lớn vẫn lọc đúng", () => {
      const big = Array.from({ length: 5000 }, (_, i) => ({
        name: `Người ${i}`,
      }));
      const result = searchItems(big, "nguoi 4999", (i) => [i.name]);
      expect(result).toEqual([{ name: "Người 4999" }]);
    });
  });
});
