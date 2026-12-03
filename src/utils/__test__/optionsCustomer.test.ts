import type { Option } from "../../constants/options";
import { buildFilterMeta, withAllOption } from "../optionsCustomer";

const makeOptions = (): Option[] => [
  { label: "Doanh nghiệp", value: "enterprise" },
  { label: "Cá nhân", value: "individual" },
  { label: "Đối tác", value: "partner" },
];

describe("optionsCustomer.ts", () => {
  describe("1. withAllOption", () => {
    test("1.1 thêm lựa chọn Tất cả có giá trị rỗng vào đầu danh sách", () => {
      const result = withAllOption(makeOptions());
      expect(result[0]).toEqual({ label: "Tất cả", value: "" });
      expect(result.length).toBe(4);
    });

    test("1.2 giữ nguyên các lựa chọn gốc và thứ tự", () => {
      expect(withAllOption(makeOptions()).slice(1)).toEqual(makeOptions());
    });

    test("1.3 dùng nhãn riêng khi truyền vào", () => {
      expect(withAllOption(makeOptions(), "Mọi loại")[0]).toEqual({
        label: "Mọi loại",
        value: "",
      });
    });

    test("1.4 danh sách rỗng chỉ còn lựa chọn Tất cả", () => {
      expect(withAllOption([])).toEqual([{ label: "Tất cả", value: "" }]);
    });

    test("1.5 không làm thay đổi danh sách truyền vào", () => {
      const options = makeOptions();
      withAllOption(options);
      expect(options).toEqual(makeOptions());
      expect(options.length).toBe(3);
    });

    test("1.6 trả về mảng mới, không phải mảng truyền vào", () => {
      const options = makeOptions();
      expect(withAllOption(options) === options).toBe(false);
    });

    test("1.7 các phần tử gốc được dùng lại, không bị sao chép", () => {
      const options = makeOptions();
      const result = withAllOption(options);
      expect(result[1]).toBe(options[0]);
      expect(result[3]).toBe(options[2]);
    });

    test("1.8 gọi hai lần cho hai mảng độc lập", () => {
      const options = makeOptions();
      const first = withAllOption(options);
      const second = withAllOption(options);
      first.push({ label: "X", value: "x" });
      expect(second.length).toBe(4);
    });

    test.each([undefined, null])(
      "1.9.%# danh sách %j không được làm hàm văng exception và vẫn có lựa chọn Tất cả",
      (value) => {
        expect(() => withAllOption(value as any)).not.toThrow();
        expect(withAllOption(value as any)).toEqual([
          { label: "Tất cả", value: "" },
        ]);
      },
    );

    test("1.10 lựa chọn Tất cả luôn đứng đầu và là lựa chọn duy nhất có giá trị rỗng", () => {
      const result = withAllOption(makeOptions());
      expect(result.filter((item) => item.value === "").length).toBe(1);
      expect(result[0].value).toBe("");
    });
  });

  describe("2. buildFilterMeta - danh sách lựa chọn", () => {
    test("2.1 filterOptions giống withAllOption", () => {
      expect(buildFilterMeta(makeOptions()).filterOptions).toEqual(
        withAllOption(makeOptions()),
      );
    });

    test("2.2 dùng nhãn riêng cho lựa chọn Tất cả", () => {
      expect(
        buildFilterMeta(makeOptions(), "Mọi loại").filterOptions[0],
      ).toEqual({ label: "Mọi loại", value: "" });
    });

    test("2.3 danh sách rỗng chỉ còn lựa chọn Tất cả", () => {
      expect(buildFilterMeta([]).filterOptions).toEqual([
        { label: "Tất cả", value: "" },
      ]);
    });

    test("2.4 không làm thay đổi danh sách truyền vào", () => {
      const options = makeOptions();
      buildFilterMeta(options);
      expect(options).toEqual(makeOptions());
    });

    test("2.5 danh sách undefined không được làm hàm văng exception", () => {
      expect(() => buildFilterMeta(undefined as any)).not.toThrow();
      expect(buildFilterMeta(undefined as any).filterOptions).toEqual([
        { label: "Tất cả", value: "" },
      ]);
    });
  });

  describe("3. buildFilterMeta - getLabel với một mã", () => {
    const { getLabel } = buildFilterMeta(makeOptions());

    test.each([
      ["enterprise", "Doanh nghiệp"],
      ["individual", "Cá nhân"],
      ["partner", "Đối tác"],
    ])("3.%# mã '%s' ra nhãn '%s'", (value, label) => {
      expect(getLabel(value)).toBe(label);
    });

    test("3.x mã không có trong danh sách thì trả về chính mã đó", () => {
      expect(getLabel("unknown")).toBe("unknown");
    });

    test.each([undefined, null, ""])(
      "3.y giá trị %j ra chuỗi rỗng",
      (value) => {
        expect(getLabel(value as any)).toBe("");
      },
    );

    test("3.z mã phân biệt hoa thường", () => {
      expect(getLabel("Enterprise")).toBe("Enterprise");
    });

    test("3.w mã là số vẫn tra được nhãn và luôn trả về chuỗi", () => {
      const meta = buildFilterMeta([
        { label: "Mức 1", value: "1" },
        { label: "Mức 2", value: "2" },
      ]);
      expect(meta.getLabel(1 as any)).toBe("Mức 1");
      expect(typeof meta.getLabel(99 as any)).toBe("string");
    });

    test("3.v mã có nhãn rỗng thì trả về chính mã đó", () => {
      const meta = buildFilterMeta([{ label: "", value: "x" }]);
      expect(meta.getLabel("x")).toBe("x");
    });

    test("3.u mỗi lần gọi buildFilterMeta cho một bộ tra cứu độc lập", () => {
      const first = buildFilterMeta([{ label: "A", value: "a" }]);
      const second = buildFilterMeta([{ label: "B", value: "a" }]);
      expect(first.getLabel("a")).toBe("A");
      expect(second.getLabel("a")).toBe("B");
    });

    test("3.t lựa chọn Tất cả không làm đổi kết quả tra cứu mã rỗng", () => {
      expect(buildFilterMeta(makeOptions(), "Mọi loại").getLabel("")).toBe("");
    });

    test("3.s danh sách undefined thì trả về chính mã đó", () => {
      const meta = buildFilterMeta(undefined as any);
      expect(meta.getLabel("abc")).toBe("abc");
    });
  });

  describe("4. buildFilterMeta - getLabel với nhiều mã", () => {
    const { getLabel } = buildFilterMeta(makeOptions());

    test("4.1 nhiều mã được nối bằng dấu phẩy và khoảng trắng", () => {
      expect(getLabel(["enterprise", "partner"])).toBe("Doanh nghiệp, Đối tác");
    });

    test("4.2 giữ đúng thứ tự mã truyền vào", () => {
      expect(getLabel(["partner", "enterprise"])).toBe("Đối tác, Doanh nghiệp");
    });

    test("4.3 một mã trong mảng ra đúng nhãn", () => {
      expect(getLabel(["individual"])).toBe("Cá nhân");
    });

    test("4.4 mảng rỗng ra chuỗi rỗng", () => {
      expect(getLabel([])).toBe("");
    });

    test("4.5 mã không có trong danh sách giữ nguyên trong kết quả", () => {
      expect(getLabel(["enterprise", "unknown"])).toBe("Doanh nghiệp, unknown");
    });

    test("4.6 phần tử rỗng, null, undefined trong mảng bị bỏ qua", () => {
      expect(getLabel(["enterprise", "", "partner"])).toBe(
        "Doanh nghiệp, Đối tác",
      );
      expect(getLabel(["enterprise", null as any, undefined as any])).toBe(
        "Doanh nghiệp",
      );
    });

    test("4.7 mảng chỉ có phần tử rỗng ra chuỗi rỗng", () => {
      expect(getLabel(["", ""])).toBe("");
    });

    test("4.8 kết quả không có dấu phẩy thừa ở đầu hoặc cuối", () => {
      const result = getLabel(["", "enterprise", ""]);
      expect(result).toBe("Doanh nghiệp");
    });

    test("4.9 không làm thay đổi mảng truyền vào", () => {
      const input = ["enterprise", "partner"];
      getLabel(input);
      expect(input).toEqual(["enterprise", "partner"]);
    });

    test("4.10 luôn trả về chuỗi", () => {
      expect(typeof getLabel(["enterprise"])).toBe("string");
      expect(typeof getLabel([])).toBe("string");
      expect(typeof getLabel(undefined)).toBe("string");
    });
  });
});
