import {
  fieldOptions,
  marketOptions,
  sizeOptions,
  targetCustomerOptions,
  type Option,
} from "../../constants/options";
import type { SearchMemberDto } from "../../services/apiMeeting";
import { WILDCARD } from "../../types/api";
import type {
  Attendee,
  AttendeeFilters,
  FilterKey,
} from "../../types/typesMeeting";
import {
  filterNotificationRecipients,
  getRecipientFilterOptions,
  mapNotificationRecipient,
  mapRecipientLabels,
  mergeNotificationRecipients,
  notificationRecipientQuery,
  recipientFilterCode,
  splitRecipientValues,
} from "../notificationRecipients";

const FIELD = fieldOptions[1]; // Phát triển phần mềm / software-dev
const FIELD_2 = fieldOptions[2];
const MARKET = marketOptions[0];
const TARGET = targetCustomerOptions[0];
const SIZE = sizeOptions[0];

const noFilters: AttendeeFilters = {
  memberType: "",
  field: "",
  market: "",
  targetCustomer: "",
  scale: "",
};

const makeAttendee = (overrides: Partial<Attendee> = {}): Attendee => ({
  id: "KH01",
  code: "KH01",
  name: "Nguyễn Văn An",
  email: "an@x.com",
  memberType: "Khách hàng doanh nghiệp",
  field: FIELD.label,
  market: MARKET.label,
  targetCustomer: TARGET.label,
  scale: SIZE.label,
  ...overrides,
});

const makeMember = (
  overrides: Partial<SearchMemberDto> = {},
): SearchMemberDto => ({
  loginCode: "KH01",
  memberName: "Nguyễn Văn An",
  email: "an@x.com",
  memberType: "Enterprise",
  field: FIELD.value,
  market: MARKET.value,
  targetCustomers: TARGET.value,
  size: SIZE.value,
  ...overrides,
});

// Danh mục do API trả về, khác với danh mục mặc định trong constants.
const apiFields: Option[] = [
  { value: "SW", label: "Phần mềm" },
  { value: "HW", label: "Phần cứng" },
];

describe("notificationRecipients.ts", () => {
  /* ======================================================================
     1. splitRecipientValues
     ====================================================================== */
  describe("1. splitRecipientValues", () => {
    test.each([null, undefined, "", "   ", ";", " ; ;; "])(
      "1.1 giá trị rỗng (%p) trả về mảng rỗng",
      (value) => {
        expect(splitRecipientValues(value)).toEqual([]);
      },
    );

    test("1.2 một giá trị đơn", () => {
      expect(splitRecipientValues("a")).toEqual(["a"]);
    });

    test("1.3 tách theo dấu chấm phẩy và cắt khoảng trắng", () => {
      expect(splitRecipientValues(" a ; b;c ")).toEqual(["a", "b", "c"]);
    });

    test("1.4 bỏ phần tử rỗng giữa các dấu chấm phẩy", () => {
      expect(splitRecipientValues("a;;b; ;c;")).toEqual(["a", "b", "c"]);
    });

    test("1.5 loại trùng và giữ thứ tự xuất hiện đầu tiên", () => {
      expect(splitRecipientValues("b;a;b;c;a")).toEqual(["b", "a", "c"]);
    });

    test("1.6 nhận mảng chuỗi và gộp lại", () => {
      expect(splitRecipientValues(["a;b", "c"])).toEqual(["a", "b", "c"]);
    });

    test("1.7 mảng có phần tử trùng nhau giữa các chuỗi được loại trùng", () => {
      expect(splitRecipientValues(["a;b", "b;c"])).toEqual(["a", "b", "c"]);
    });

    test("1.8 mảng rỗng trả về mảng rỗng", () => {
      expect(splitRecipientValues([])).toEqual([]);
    });

    test("1.9 giữ nguyên chữ có dấu và khoảng trắng bên trong giá trị", () => {
      expect(splitRecipientValues("Phát triển phần mềm; An ninh mạng")).toEqual(
        ["Phát triển phần mềm", "An ninh mạng"],
      );
    });

    test("1.10 phân biệt hoa thường (không tự gộp 'A' và 'a')", () => {
      expect(splitRecipientValues("A;a")).toEqual(["A", "a"]);
    });

    test("1.11 mảng có phần tử null/undefined không làm hàm văng exception", () => {
      expect(() =>
        splitRecipientValues(["a", null, undefined] as unknown as string[]),
      ).not.toThrow();
      expect(
        splitRecipientValues(["a", null, undefined] as unknown as string[]),
      ).toEqual(["a"]);
    });

    test("1.12 không làm thay đổi mảng truyền vào", () => {
      const input = Object.freeze(["a;b", "c"]) as unknown as string[];
      expect(() => splitRecipientValues(input)).not.toThrow();
    });
  });

  /* ======================================================================
     2. recipientFilterCode
     ====================================================================== */
  describe("2. recipientFilterCode", () => {
    test.each([
      ["Executive", "1"],
      ["Enterprise", "2"],
      ["IndividualPartner", "3"],
      ["CustomerPartner", "4"],
      ["Individual", "5"],
    ])("2.1 loại thành viên '%s' đổi sang mã '%s'", (value, code) => {
      expect(recipientFilterCode(value, "memberType")).toBe(code);
    });

    test.each([
      ["1", "1"],
      ["Ban chấp hành", "1"],
      ["Khách hàng doanh nghiệp", "2"],
      ["Đối tác cá nhân", "3"],
      ["Đối tác doanh nghiệp", "4"],
      ["Khách hàng cá nhân", "5"],
    ])("2.2 loại thành viên '%s' ra mã '%s'", (value, code) => {
      expect(recipientFilterCode(value, "memberType")).toBe(code);
    });

    test("2.3 nhãn của danh mục được đổi về mã", () => {
      expect(recipientFilterCode(FIELD.label, "field")).toBe(FIELD.value);
      expect(recipientFilterCode(MARKET.label, "market")).toBe(MARKET.value);
      expect(recipientFilterCode(TARGET.label, "targetCustomer")).toBe(
        TARGET.value,
      );
      expect(recipientFilterCode(SIZE.label, "scale")).toBe(SIZE.value);
    });

    test("2.4 mã của danh mục được giữ nguyên", () => {
      expect(recipientFilterCode(FIELD.value, "field")).toBe(FIELD.value);
    });

    test("2.5 khoảng trắng đầu/cuối bị cắt trước khi tra", () => {
      expect(recipientFilterCode(`  ${FIELD.label}  `, "field")).toBe(
        FIELD.value,
      );
      expect(recipientFilterCode(" Enterprise ", "memberType")).toBe("2");
    });

    test("2.6 giá trị không có trong danh mục trả về chính nó (đã cắt khoảng trắng)", () => {
      expect(recipientFilterCode("  Lạ  ", "field")).toBe("Lạ");
    });

    test("2.7 chuỗi rỗng trả về chuỗi rỗng", () => {
      expect(recipientFilterCode("", "field")).toBe("");
      expect(recipientFilterCode("   ", "memberType")).toBe("");
    });

    test("2.8 dùng danh mục truyền vào thay cho danh mục mặc định", () => {
      expect(recipientFilterCode("Phần mềm", "field", apiFields)).toBe("SW");
      expect(recipientFilterCode("SW", "field", apiFields)).toBe("SW");
      expect(recipientFilterCode(FIELD.label, "field", apiFields)).toBe(
        FIELD.label,
      );
    });

    test("2.9 phân biệt hoa thường: 'enterprise' không phải 'Enterprise'", () => {
      expect(recipientFilterCode("enterprise", "memberType")).toBe(
        "enterprise",
      );
    });

    test.each([
      "constructor",
      "toString",
      "hasOwnProperty",
      "__proto__",
      "valueOf",
    ])(
      "2.10 giá trị trùng tên thuộc tính của Object ('%s') không bị trả về hàm/đối tượng",
      (value) => {
        expect(recipientFilterCode(value, "memberType")).toBe(value);
      },
    );

    test("2.11 loại thành viên ưu tiên bảng mã nội bộ kể cả khi truyền danh mục khác", () => {
      expect(
        recipientFilterCode("Enterprise", "memberType", [
          { value: "X", label: "Khác" },
        ]),
      ).toBe("2");
    });
  });

  /* ======================================================================
     3. mapRecipientLabels
     ====================================================================== */
  describe("3. mapRecipientLabels", () => {
    test.each([null, undefined, "", " ; "])(
      "3.1 rỗng (%p) trả về chuỗi rỗng",
      (v) => {
        expect(mapRecipientLabels(v, "field")).toBe("");
      },
    );

    test("3.2 mã được đổi sang nhãn", () => {
      expect(mapRecipientLabels(FIELD.value, "field")).toBe(FIELD.label);
    });

    test("3.3 nhãn được giữ nguyên", () => {
      expect(mapRecipientLabels(FIELD.label, "field")).toBe(FIELD.label);
    });

    test("3.4 nhiều mã được nối bằng '; ' theo thứ tự", () => {
      expect(
        mapRecipientLabels(`${FIELD_2.value};${FIELD.value}`, "field"),
      ).toBe(`${FIELD_2.label}; ${FIELD.label}`);
    });

    test("3.5 mã và nhãn cùng chỉ một mục chỉ xuất hiện một lần", () => {
      expect(mapRecipientLabels(`${FIELD.value};${FIELD.label}`, "field")).toBe(
        FIELD.label,
      );
    });

    test("3.6 giá trị không có trong danh mục được giữ nguyên", () => {
      expect(mapRecipientLabels("MÃ_LẠ", "field")).toBe("MÃ_LẠ");
      expect(mapRecipientLabels(`${FIELD.value};MÃ_LẠ`, "field")).toBe(
        `${FIELD.label}; MÃ_LẠ`,
      );
    });

    test("3.7 loại thành viên từ tên tiếng Anh và từ mã số", () => {
      expect(mapRecipientLabels("Executive", "memberType")).toBe(
        "Ban chấp hành",
      );
      expect(mapRecipientLabels("2", "memberType")).toBe(
        "Khách hàng doanh nghiệp",
      );
      expect(mapRecipientLabels("Individual;4", "memberType")).toBe(
        "Khách hàng cá nhân; Đối tác doanh nghiệp",
      );
    });

    test("3.8 nhận mảng giá trị", () => {
      expect(mapRecipientLabels([FIELD.value, FIELD_2.value], "field")).toBe(
        `${FIELD.label}; ${FIELD_2.label}`,
      );
    });

    test("3.9 dùng danh mục truyền vào để tra nhãn", () => {
      expect(mapRecipientLabels("SW;HW", "field", apiFields)).toBe(
        "Phần mềm; Phần cứng",
      );
    });

    test("3.10 danh mục truyền vào không có mã đó thì giữ nguyên mã", () => {
      expect(mapRecipientLabels(FIELD.value, "field", apiFields)).toBe(
        FIELD.value,
      );
    });

    test("3.11 khoảng trắng quanh giá trị bị cắt", () => {
      expect(mapRecipientLabels(`  ${FIELD.value}  `, "field")).toBe(
        FIELD.label,
      );
    });

    test("3.12 áp dụng đúng cho từng loại bộ lọc", () => {
      expect(mapRecipientLabels(MARKET.value, "market")).toBe(MARKET.label);
      expect(mapRecipientLabels(TARGET.value, "targetCustomer")).toBe(
        TARGET.label,
      );
      expect(mapRecipientLabels(SIZE.value, "scale")).toBe(SIZE.label);
    });

    test("3.13 đổi nhãn rồi đổi lại ra cùng kết quả (ổn định)", () => {
      const once = mapRecipientLabels(FIELD.value, "field");
      expect(mapRecipientLabels(once, "field")).toBe(once);
    });
  });

  /* ======================================================================
     4. mapNotificationRecipient
     ====================================================================== */
  describe("4. mapNotificationRecipient", () => {
    test("4.1 chuyển đủ thông tin và đổi mã sang nhãn", () => {
      expect(mapNotificationRecipient(makeMember())).toEqual({
        id: "KH01",
        code: "KH01",
        name: "Nguyễn Văn An",
        email: "an@x.com",
        memberType: "Khách hàng doanh nghiệp",
        field: FIELD.label,
        market: MARKET.label,
        targetCustomer: TARGET.label,
        scale: SIZE.label,
      });
    });

    test("4.2 mã đăng nhập bị cắt khoảng trắng và dùng làm id", () => {
      const r = mapNotificationRecipient(makeMember({ loginCode: "  KH02 " }));
      expect(r.id).toBe("KH02");
      expect(r.code).toBe("KH02");
    });

    test("4.3 thiếu tên thì lấy mã làm tên", () => {
      expect(
        mapNotificationRecipient(makeMember({ memberName: "" })).name,
      ).toBe("KH01");
    });

    test("4.4 tên chỉ có khoảng trắng cũng lấy mã làm tên", () => {
      expect(
        mapNotificationRecipient(makeMember({ memberName: "   " })).name,
      ).toBe("KH01");
    });

    test("4.5 tên bị cắt khoảng trắng đầu/cuối", () => {
      expect(
        mapNotificationRecipient(makeMember({ memberName: "  An  " })).name,
      ).toBe("An");
    });

    test("4.6 email bị cắt khoảng trắng đầu/cuối", () => {
      expect(
        mapNotificationRecipient(makeMember({ email: " an@x.com " })).email,
      ).toBe("an@x.com");
    });

    test("4.7 thiếu email trả về chuỗi rỗng", () => {
      expect(
        mapNotificationRecipient(
          makeMember({ email: null as unknown as string }),
        ).email,
      ).toBe("");
    });

    test("4.8 tham số memberType khác 0 được ưu tiên hơn memberType của thành viên", () => {
      expect(
        mapNotificationRecipient(makeMember({ memberType: "Individual" }), 2)
          .memberType,
      ).toBe("Khách hàng doanh nghiệp");
    });

    test("4.9 tham số memberType bằng 0 thì dùng memberType của thành viên", () => {
      expect(
        mapNotificationRecipient(makeMember({ memberType: "Individual" }), 0)
          .memberType,
      ).toBe("Khách hàng cá nhân");
    });

    test.each([1, 2, 3, 4, 5])(
      "4.10 tham số memberType = %i ra đúng nhãn",
      (n) => {
        const labels = [
          "Ban chấp hành",
          "Khách hàng doanh nghiệp",
          "Đối tác cá nhân",
          "Đối tác doanh nghiệp",
          "Khách hàng cá nhân",
        ];
        expect(mapNotificationRecipient(makeMember(), n).memberType).toBe(
          labels[n - 1],
        );
      },
    );

    test("4.11 thiếu mã đăng nhập cho id rỗng, không văng exception", () => {
      const r = mapNotificationRecipient(
        makeMember({ loginCode: undefined as unknown as string }),
      );
      expect(r.id).toBe("");
      expect(r.code).toBe("");
    });

    test("4.12 các trường danh mục là null/undefined cho chuỗi rỗng", () => {
      const r = mapNotificationRecipient(
        makeMember({
          field: null as unknown as string,
          market: undefined as unknown as string,
          targetCustomers: "",
          size: " ",
        }),
      );
      expect(r.field).toBe("");
      expect(r.market).toBe("");
      expect(r.targetCustomer).toBe("");
      expect(r.scale).toBe("");
    });

    test("4.13 nhiều giá trị trong một ô được nối bằng '; '", () => {
      const r = mapNotificationRecipient(
        makeMember({ field: `${FIELD.value};${FIELD_2.value}` }),
      );
      expect(r.field).toBe(`${FIELD.label}; ${FIELD_2.label}`);
    });

    test("4.14 không làm thay đổi dữ liệu thành viên truyền vào", () => {
      const member = Object.freeze(makeMember());
      expect(() => mapNotificationRecipient(member)).not.toThrow();
    });

    test("4.15 chỉ có tên tiếng Việt có dấu được giữ nguyên", () => {
      expect(
        mapNotificationRecipient(makeMember({ memberName: "Đặng Thị Ánh" }))
          .name,
      ).toBe("Đặng Thị Ánh");
    });
  });

  /* ======================================================================
     5. mergeNotificationRecipients
     ====================================================================== */
  describe("5. mergeNotificationRecipients", () => {
    test("5.1 gộp hai danh sách không trùng", () => {
      const a = makeAttendee({ id: "A" });
      const b = makeAttendee({ id: "B" });
      expect(mergeNotificationRecipients([a], [b])).toEqual([a, b]);
    });

    test("5.2 trùng id thì giữ một bản", () => {
      const a = makeAttendee({ id: "A" });
      expect(mergeNotificationRecipients([a], [a])).toHaveLength(1);
    });

    test("5.3 trùng id thì dữ liệu của danh sách sau ghi đè danh sách trước", () => {
      const old = makeAttendee({ id: "A", name: "Tên cũ" });
      const fresh = makeAttendee({ id: "A", name: "Tên mới" });
      const merged = mergeNotificationRecipients([old], [fresh]);
      expect(merged).toHaveLength(1);
      expect(merged[0].name).toBe("Tên mới");
    });

    test("5.4 phần tử bị ghi đè vẫn giữ vị trí ban đầu", () => {
      const a = makeAttendee({ id: "A", name: "a" });
      const b = makeAttendee({ id: "B", name: "b" });
      const a2 = makeAttendee({ id: "A", name: "a2" });
      const merged = mergeNotificationRecipients([a, b], [a2]);
      expect(merged.map((r) => r.id)).toEqual(["A", "B"]);
      expect(merged[0].name).toBe("a2");
    });

    test("5.5 bỏ phần tử không có id", () => {
      const merged = mergeNotificationRecipients(
        [makeAttendee({ id: "" })],
        [makeAttendee({ id: "B" })],
      );
      expect(merged.map((r) => r.id)).toEqual(["B"]);
    });

    test("5.6 trùng ngay trong một danh sách cũng được loại", () => {
      const merged = mergeNotificationRecipients(
        [],
        [makeAttendee({ id: "A" }), makeAttendee({ id: "A" })],
      );
      expect(merged).toHaveLength(1);
    });

    test("5.7 hai danh sách rỗng trả về mảng rỗng", () => {
      expect(mergeNotificationRecipients([], [])).toEqual([]);
    });

    test("5.8 trả về mảng mới, không sửa hai danh sách đầu vào", () => {
      const current = [makeAttendee({ id: "A" })];
      const next = [makeAttendee({ id: "B" })];
      const result = mergeNotificationRecipients(current, next);
      expect(result).not.toBe(current);
      expect(current).toHaveLength(1);
      expect(next).toHaveLength(1);
    });

    test("5.9 id khác nhau chỉ ở hoa thường là hai người khác nhau", () => {
      const merged = mergeNotificationRecipients(
        [makeAttendee({ id: "kh01" })],
        [makeAttendee({ id: "KH01" })],
      );
      expect(merged).toHaveLength(2);
    });

    test("5.10 gộp nhiều lần liên tiếp cho kết quả ổn định", () => {
      const a = makeAttendee({ id: "A" });
      const b = makeAttendee({ id: "B" });
      const once = mergeNotificationRecipients([a], [b]);
      expect(mergeNotificationRecipients(once, [b])).toEqual(once);
    });
  });

  /* ======================================================================
     6. getRecipientFilterOptions
     ====================================================================== */
  describe("6. getRecipientFilterOptions", () => {
    test("6.1 không có người nhận thì trả về đúng danh mục mặc định", () => {
      expect(getRecipientFilterOptions([], "field")).toEqual(fieldOptions);
    });

    test("6.2 giá trị đang có trong danh mục không bị thêm lần nữa (người nhận lưu nhãn)", () => {
      const options = getRecipientFilterOptions(
        [makeAttendee({ field: FIELD.label })],
        "field",
      );
      expect(options).toHaveLength(fieldOptions.length);
    });

    test("6.3 giá trị lạ của người nhận được thêm vào cuối danh sách, nhãn là chính giá trị", () => {
      const options = getRecipientFilterOptions(
        [makeAttendee({ field: "Lĩnh vực mới" })],
        "field",
      );
      expect(options).toHaveLength(fieldOptions.length + 1);
      expect(options[options.length - 1]).toEqual({
        value: "Lĩnh vực mới",
        label: "Lĩnh vực mới",
      });
    });

    test("6.4 nhiều người cùng giá trị lạ chỉ thêm một lần", () => {
      const options = getRecipientFilterOptions(
        [
          makeAttendee({ id: "A", field: "Mới" }),
          makeAttendee({ id: "B", field: "Mới" }),
        ],
        "field",
      );
      expect(options.filter((o) => o.value === "Mới")).toHaveLength(1);
    });

    test("6.5 ô có nhiều giá trị được tách ra từng lựa chọn", () => {
      const options = getRecipientFilterOptions(
        [makeAttendee({ field: "Mới 1; Mới 2" })],
        "field",
      );
      expect(options.map((o) => o.value)).toEqual(
        expect.arrayContaining(["Mới 1", "Mới 2"]),
      );
    });

    test("6.6 giá trị đang chọn (currentValue) không có trong danh mục cũng được thêm vào", () => {
      const options = getRecipientFilterOptions([], "field", "Đang chọn");
      expect(options.some((o) => o.value === "Đang chọn")).toBe(true);
    });

    test("6.7 giá trị đang chọn là mã có sẵn thì không thêm trùng", () => {
      const options = getRecipientFilterOptions([], "field", FIELD.value);
      expect(options).toHaveLength(fieldOptions.length);
    });

    test("6.8 nhãn của giá trị đang chọn không chứa khoảng trắng thừa", () => {
      const options = getRecipientFilterOptions([], "field", "  Đang chọn  ");
      const added = options.find((o) => o.value === "Đang chọn");
      expect(added?.label).toBe("Đang chọn");
    });

    test("6.9 dùng danh mục truyền vào thay cho danh mục mặc định", () => {
      const options = getRecipientFilterOptions([], "field", "", apiFields);
      expect(options).toEqual(apiFields);
    });

    test("6.10 với danh mục API, người nhận lưu nhãn không sinh lựa chọn trùng", () => {
      const options = getRecipientFilterOptions(
        [makeAttendee({ field: "Phần mềm" })],
        "field",
        "",
        apiFields,
      );
      expect(options).toEqual(apiFields);
    });

    test("6.11 loại thành viên lưu nhãn không sinh lựa chọn trùng", () => {
      const options = getRecipientFilterOptions(
        [makeAttendee({ memberType: "Khách hàng doanh nghiệp" })],
        "memberType",
      );
      expect(options).toHaveLength(5);
    });

    test("6.12 không làm thay đổi danh mục mặc định hay danh mục truyền vào", () => {
      const before = JSON.stringify([fieldOptions, apiFields]);
      getRecipientFilterOptions(
        [makeAttendee({ field: "Mới" })],
        "field",
        "Khác",
        apiFields,
      );
      getRecipientFilterOptions([makeAttendee({ field: "Mới" })], "field");
      expect(JSON.stringify([fieldOptions, apiFields])).toBe(before);
    });

    test("6.13 người nhận không có giá trị ở trường đó không sinh lựa chọn rỗng", () => {
      const options = getRecipientFilterOptions(
        [makeAttendee({ field: "" })],
        "field",
      );
      expect(options.some((o) => !o.value)).toBe(false);
    });
  });

  /* ======================================================================
     7. filterNotificationRecipients
     ====================================================================== */
  describe("7. filterNotificationRecipients", () => {
    const a = makeAttendee({
      id: "A",
      field: FIELD.label,
      market: MARKET.label,
    });
    const b = makeAttendee({
      id: "B",
      field: FIELD_2.label,
      market: MARKET.label,
    });
    const c = makeAttendee({
      id: "C",
      field: `${FIELD.label}; ${FIELD_2.label}`,
      market: "",
    });
    const all = [a, b, c];

    test("7.1 không có bộ lọc nào thì trả về toàn bộ", () => {
      expect(filterNotificationRecipients(all, noFilters)).toEqual(all);
    });

    test("7.2 lọc theo mã danh mục khớp với người nhận lưu nhãn", () => {
      const out = filterNotificationRecipients(all, {
        ...noFilters,
        field: FIELD.value,
      });
      expect(out.map((r) => r.id)).toEqual(["A", "C"]);
    });

    test("7.3 lọc theo nhãn cũng khớp", () => {
      const out = filterNotificationRecipients(all, {
        ...noFilters,
        field: FIELD.label,
      });
      expect(out.map((r) => r.id)).toEqual(["A", "C"]);
    });

    test("7.4 người nhận có nhiều giá trị khớp nếu một trong số đó trùng bộ lọc", () => {
      const out = filterNotificationRecipients(all, {
        ...noFilters,
        field: FIELD_2.value,
      });
      expect(out.map((r) => r.id)).toEqual(["B", "C"]);
    });

    test("7.5 nhiều bộ lọc được kết hợp bằng 'và'", () => {
      const out = filterNotificationRecipients(all, {
        ...noFilters,
        field: FIELD.value,
        market: MARKET.value,
      });
      expect(out.map((r) => r.id)).toEqual(["A"]);
    });

    test("7.6 người nhận không có giá trị ở trường đang lọc bị loại", () => {
      const out = filterNotificationRecipients(all, {
        ...noFilters,
        market: MARKET.value,
      });
      expect(out.map((r) => r.id)).toEqual(["A", "B"]);
    });

    test("7.7 không có ai khớp thì trả về mảng rỗng", () => {
      expect(
        filterNotificationRecipients(all, { ...noFilters, field: "khong-co" }),
      ).toEqual([]);
    });

    test("7.8 lọc theo loại thành viên bằng mã số hoặc tên tiếng Anh", () => {
      const list = [
        makeAttendee({ id: "A", memberType: "Khách hàng cá nhân" }),
        makeAttendee({ id: "B", memberType: "Khách hàng doanh nghiệp" }),
      ];
      expect(
        filterNotificationRecipients(list, {
          ...noFilters,
          memberType: "5",
        }).map((r) => r.id),
      ).toEqual(["A"]);
      expect(
        filterNotificationRecipients(list, {
          ...noFilters,
          memberType: "Enterprise",
        }).map((r) => r.id),
      ).toEqual(["B"]);
    });

    test("7.9 bộ lọc chỉ có khoảng trắng được coi như không lọc", () => {
      const out = filterNotificationRecipients(all, {
        ...noFilters,
        field: "   ",
      });
      expect(out).toEqual(all);
    });

    test("7.10 trả về mảng mới, không sửa danh sách đầu vào", () => {
      const input = [...all];
      const out = filterNotificationRecipients(input, {
        ...noFilters,
        field: FIELD.value,
      });
      expect(out).not.toBe(input);
      expect(input).toEqual(all);
    });

    test("7.11 danh sách rỗng trả về mảng rỗng", () => {
      expect(
        filterNotificationRecipients([], { ...noFilters, field: FIELD.value }),
      ).toEqual([]);
    });

    // Trang chọn người nhận hiển thị nhãn từ danh mục API và lọc bằng mã của danh mục đó.
    test("7.12 lọc đúng khi người nhận lưu nhãn từ danh mục API và bộ lọc là mã API", () => {
      type FilterWithCatalogs = (
        attendees: Attendee[],
        filters: AttendeeFilters,
        catalogs?: Partial<Record<FilterKey, Option[]>>,
      ) => Attendee[];
      const filter = filterNotificationRecipients as FilterWithCatalogs;
      const list = [
        makeAttendee({ id: "A", field: "Phần mềm" }),
        makeAttendee({ id: "B", field: "Phần cứng" }),
      ];
      const out = filter(
        list,
        { ...noFilters, field: "SW" },
        { field: apiFields },
      );
      expect(out.map((r) => r.id)).toEqual(["A"]);
    });

    test("7.13 tìm kiếm theo mã, tên hoặc email không phân biệt hoa thường", () => {
      const list = [
        makeAttendee({
          id: "DN01",
          code: "DN01",
          name: "Công ty Alpha",
          email: "alpha@corp.vn",
        }),
        makeAttendee({
          id: "CN02",
          code: "CN02",
          name: "Nguyễn Minh Tâm",
          email: "minhtam@mail.com",
        }),
      ];
      expect(
        filterNotificationRecipients(list, noFilters, {}, " dn01 ").map(
          (r) => r.id,
        ),
      ).toEqual(["DN01"]);
      expect(
        filterNotificationRecipients(list, noFilters, {}, "minh tâm").map(
          (r) => r.id,
        ),
      ).toEqual(["CN02"]);
      expect(
        filterNotificationRecipients(list, noFilters, {}, "CORP.VN").map(
          (r) => r.id,
        ),
      ).toEqual(["DN01"]);
    });

    test("7.14 kết hợp bộ lọc danh mục và từ khóa tìm kiếm", () => {
      const out = filterNotificationRecipients(
        [
          makeAttendee({ id: "A", code: "DN01", field: FIELD.label }),
          makeAttendee({ id: "B", code: "DN01", field: FIELD_2.label }),
        ],
        { ...noFilters, field: FIELD.value },
        {},
        "dn01",
      );
      expect(out.map((r) => r.id)).toEqual(["A"]);
    });
  });

  /* ======================================================================
     8. notificationRecipientQuery
     ====================================================================== */
  describe("8. notificationRecipientQuery", () => {
    test("8.1 không có bộ lọc và không tìm kiếm thì mọi trường là WILDCARD", () => {
      expect(notificationRecipientQuery(noFilters, "", 1, 10)).toEqual({
        memberType: 0,
        field: WILDCARD,
        market: WILDCARD,
        targetCustomer: WILDCARD,
        size: WILDCARD,
        searchText: WILDCARD,
        pageNumber: 1,
        pageSize: 10,
      });
    });

    test("8.2 từ khóa tìm kiếm bị cắt khoảng trắng", () => {
      expect(
        notificationRecipientQuery(noFilters, "  an  ", 1, 10)?.searchText,
      ).toBe("an");
    });

    test("8.3 từ khóa chỉ có khoảng trắng coi như không tìm kiếm", () => {
      expect(
        notificationRecipientQuery(noFilters, "   ", 1, 10)?.searchText,
      ).toBe(WILDCARD);
    });

    test("8.4 từ khóa giữ nguyên chữ có dấu và ký tự đặc biệt", () => {
      expect(
        notificationRecipientQuery(noFilters, "Nguyễn & Trần", 1, 10)
          ?.searchText,
      ).toBe("Nguyễn & Trần");
    });

    test("8.5 số trang và kích thước trang được truyền nguyên", () => {
      const q = notificationRecipientQuery(noFilters, "", 7, 25);
      expect(q?.pageNumber).toBe(7);
      expect(q?.pageSize).toBe(25);
    });

    test.each([
      ["1", 1],
      ["Ban chấp hành", 1],
      ["Đối tác cá nhân", 3],
      ["Đối tác doanh nghiệp", 4],
      ["Khách hàng cá nhân", 5],
      ["IndividualPartner", 3],
      ["Individual", 5],
    ])("8.6 loại thành viên '%s' ra mã %i", (memberType, expected) => {
      expect(
        notificationRecipientQuery({ ...noFilters, memberType }, "", 1, 10)
          ?.memberType,
      ).toBe(expected);
    });

    test("8.7 loại thành viên không nhận ra được ra 0 (tất cả)", () => {
      expect(
        notificationRecipientQuery(
          { ...noFilters, memberType: "Không rõ" },
          "",
          1,
          10,
        )?.memberType,
      ).toBe(0);
    });

    test("8.8 bộ lọc danh mục được đổi từ nhãn sang mã", () => {
      const q = notificationRecipientQuery(
        {
          ...noFilters,
          field: FIELD.label,
          market: MARKET.label,
          targetCustomer: TARGET.label,
          scale: SIZE.label,
        },
        "",
        1,
        10,
      );
      expect(q).toMatchObject({
        field: FIELD.value,
        market: MARKET.value,
        targetCustomer: TARGET.value,
        size: SIZE.value,
      });
    });

    test.each<FilterKey>(["field", "market", "targetCustomer", "scale"])(
      "8.9 chỉ cần lọc theo '%s' thì loại thành viên tự chuyển thành khách hàng doanh nghiệp (2)",
      (key) => {
        const q = notificationRecipientQuery(
          { ...noFilters, [key]: "x" },
          "",
          1,
          10,
        );
        expect(q?.memberType).toBe(2);
      },
    );

    test("8.10 lọc danh mục cùng loại thành viên doanh nghiệp (2) vẫn hợp lệ", () => {
      const q = notificationRecipientQuery(
        { ...noFilters, memberType: "2", field: FIELD.value },
        "",
        1,
        10,
      );
      expect(q?.memberType).toBe(2);
    });

    test.each(["1", "3", "4", "5"])(
      "8.11 lọc danh mục cùng loại thành viên %s (không có dữ liệu này) trả về null",
      (memberType) => {
        expect(
          notificationRecipientQuery(
            { ...noFilters, memberType, field: FIELD.value },
            "",
            1,
            10,
          ),
        ).toBeNull();
      },
    );

    test("8.12 loại thành viên không nhận ra kèm lọc danh mục thì vẫn tính là doanh nghiệp", () => {
      const q = notificationRecipientQuery(
        { ...noFilters, memberType: "Không rõ", field: FIELD.value },
        "",
        1,
        10,
      );
      expect(q?.memberType).toBe(2);
    });

    test("8.13 bộ lọc chỉ có khoảng trắng bị coi như không lọc", () => {
      const q = notificationRecipientQuery(
        { ...noFilters, field: "   ", market: " " },
        "",
        1,
        10,
      );
      expect(q?.field).toBe(WILDCARD);
      expect(q?.market).toBe(WILDCARD);
      expect(q?.memberType).toBe(0);
    });

    test("8.14 giá trị danh mục không có trong danh mục mặc định (mã API) được giữ nguyên", () => {
      const q = notificationRecipientQuery(
        { ...noFilters, field: "SW" },
        "",
        1,
        10,
      );
      expect(q?.field).toBe("SW");
    });

    test("8.15 không làm thay đổi bộ lọc truyền vào", () => {
      const filters = Object.freeze({ ...noFilters, field: FIELD.label });
      expect(() =>
        notificationRecipientQuery(filters, "x", 1, 10),
      ).not.toThrow();
      expect(filters.field).toBe(FIELD.label);
    });
  });
});
