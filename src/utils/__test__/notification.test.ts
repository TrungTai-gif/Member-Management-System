import type {
  NotificationFormValues,
  NotificationItem,
} from "../../types/typesNotification";
import {
  applySendMode,
  buildNotificationPayload,
  createEmptyNotificationForm,
  formatSendTime,
  getCheckedEmails,
  getNotificationDisplayStatus,
  getNowParts,
  getRecipientCount,
  isNotificationPending,
  validateNotificationForm,
  validateTimePart,
} from "../notification";

// Cố định "bây giờ" là 15/06/2026 10:30:45 giờ local.
const NOW = new Date(2026, 5, 15, 10, 30, 45);

beforeEach(() => {
  jest.useFakeTimers("modern");
  jest.setSystemTime(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});

const makeItem = (
  overrides: Partial<NotificationItem> = {},
): NotificationItem => ({
  id: "1",
  title: "TB",
  channel: "email",
  sendAt: new Date(2026, 5, 15, 12, 0).toISOString(),
  content: "<p>x</p>",
  recipientIds: ["A", "B"],
  extraEmails: ["a@x.com"],
  creator: "admin",
  createdAt: new Date(2026, 5, 1).toISOString(),
  status: "unsent",
  ...overrides,
});

const makeForm = (
  overrides: Partial<NotificationFormValues> = {},
): NotificationFormValues => ({
  title: "Thông báo họp",
  programCode: "CT01",
  channel: "email",
  sendMode: "now",
  sendHour: "10",
  sendMinute: "30",
  sendDate: "2026-06-15",
  content: "<p>Nội dung</p>",
  recipientIds: ["KH01"],
  extraEmails: [{ value: "", checked: false }],
  ...overrides,
});

describe("formatSendTime", () => {
  test("giờ trước, ngày sau, cách nhau 2 khoảng trắng không ngắt dòng (NBSP) để HTML không gộp", () => {
    expect(formatSendTime(new Date(2022, 5, 24, 10, 0))).toBe(
      "10:00\u00A0\u00A024/06/2022",
    );
  });

  test("nhận chuỗi ISO", () => {
    expect(formatSendTime(new Date(2022, 0, 5, 9, 5).toISOString())).toBe(
      "09:05\u00A0\u00A005/01/2022",
    );
  });

  test("ngày không hợp lệ thì trả chuỗi rỗng, không để lại khoảng trắng thừa", () => {
    expect(formatSendTime("không phải ngày")).toBe("");
  });
});

describe("getRecipientCount", () => {
  test("bằng số khách hàng cộng số email ngoài", () => {
    expect(getRecipientCount(makeItem())).toBe(3);
  });

  test("không có người nhận nào thì bằng 0", () => {
    expect(
      getRecipientCount(makeItem({ recipientIds: [], extraEmails: [] })),
    ).toBe(0);
  });

  test("dữ liệu thiếu mảng (từ API) không làm hàm crash", () => {
    const item = makeItem({
      recipientIds: undefined as unknown as string[],
      extraEmails: undefined as unknown as string[],
    });
    expect(() => getRecipientCount(item)).not.toThrow();
    expect(getRecipientCount(item)).toBe(0);
  });
});

describe("getNotificationDisplayStatus", () => {
  const sendAt = new Date(2026, 5, 15, 12, 0).toISOString();
  const at = Date.parse(sendAt);

  test("đã gửi thì luôn là sent, dù giờ gửi ở tương lai", () => {
    expect(
      getNotificationDisplayStatus(
        makeItem({ status: "sent", sendAt }),
        at - 1000,
      ),
    ).toBe("sent");
  });

  test("chưa gửi và chưa đến giờ thì là unsent", () => {
    expect(getNotificationDisplayStatus(makeItem({ sendAt }), at - 1)).toBe(
      "unsent",
    );
  });

  test("đúng giờ gửi vẫn là unsent (phải sau giờ gửi mới là sent)", () => {
    expect(getNotificationDisplayStatus(makeItem({ sendAt }), at)).toBe(
      "unsent",
    );
  });

  test("quá giờ gửi 1ms thì là sent", () => {
    expect(getNotificationDisplayStatus(makeItem({ sendAt }), at + 1)).toBe(
      "sent",
    );
  });

  test("sendAt không hợp lệ thì giữ unsent", () => {
    expect(
      getNotificationDisplayStatus(makeItem({ sendAt: "abc" }), Date.now()),
    ).toBe("unsent");
  });

  test("sendAt rỗng thì giữ unsent", () => {
    expect(
      getNotificationDisplayStatus(makeItem({ sendAt: "" }), Date.now()),
    ).toBe("unsent");
  });
});

describe("validateTimePart", () => {
  test.each(["0", "7", "08", "12", "23"])("giờ '%s' hợp lệ", (v) => {
    expect(validateTimePart("hour", v)).toBe("");
  });

  test.each(["0", "9", "09", "30", "59"])("phút '%s' hợp lệ", (v) => {
    expect(validateTimePart("minute", v)).toBe("");
  });

  test.each(["24", "99", "-1", "1.5", "abc", "", "100"])(
    "giờ '%s' không hợp lệ",
    (v) => {
      expect(validateTimePart("hour", v)).toBe("Vui lòng nhập giờ (0-23)");
    },
  );

  test.each(["60", "-1", "2.5", "abc", "", "100"])(
    "phút '%s' không hợp lệ",
    (v) => {
      expect(validateTimePart("minute", v)).toBe("Vui lòng nhập phút (0-59)");
    },
  );

  test.each([" ", "  ", " 5", "5 ", "1e1", "0x10", "+5", "5.0", "٣"])(
    "giờ '%s' (khoảng trắng hoặc cách viết số lạ) không hợp lệ",
    (v) => {
      expect(validateTimePart("hour", v)).not.toBe("");
    },
  );

  test.each([" ", " 5", "1e1", "0x1f", "+5", "30.0"])(
    "phút '%s' (khoảng trắng hoặc cách viết số lạ) không hợp lệ",
    (v) => {
      expect(validateTimePart("minute", v)).not.toBe("");
    },
  );
});

describe("getNowParts", () => {
  test("trả ngày, giờ, phút hiện tại đúng định dạng form", () => {
    expect(getNowParts()).toEqual({
      sendDate: "2026-06-15",
      sendHour: "10",
      sendMinute: "30",
    });
  });

  test("giờ và phút một chữ số được thêm số 0", () => {
    jest.setSystemTime(new Date(2026, 0, 2, 3, 4));
    expect(getNowParts()).toEqual({
      sendDate: "2026-01-02",
      sendHour: "03",
      sendMinute: "04",
    });
  });
});

describe("createEmptyNotificationForm", () => {
  test("giá trị mặc định", () => {
    expect(createEmptyNotificationForm()).toEqual({
      title: "",
      programCode: "",
      channel: "email",
      sendMode: "now",
      sendDate: "2026-06-15",
      sendHour: "10",
      sendMinute: "30",
      content: "",
      recipientIds: [],
      extraEmails: [{ value: "", checked: false }],
    });
  });

  test("mỗi lần gọi trả mảng mới, không dùng chung tham chiếu", () => {
    const a = createEmptyNotificationForm();
    const b = createEmptyNotificationForm();
    a.recipientIds.push("X");
    a.extraEmails.push({ value: "x", checked: true });
    expect(b.recipientIds).toEqual([]);
    expect(b.extraEmails).toHaveLength(1);
  });
});

describe("applySendMode", () => {
  test("chuyển sang 'now' lấy giờ hiện tại", () => {
    const form = makeForm({
      sendMode: "custom",
      sendHour: "",
      sendMinute: "",
      sendDate: "",
    });
    expect(applySendMode(form, "now")).toMatchObject({
      sendMode: "now",
      sendDate: "2026-06-15",
      sendHour: "10",
      sendMinute: "30",
    });
  });

  test("chuyển sang 'custom' xóa giờ phút và đặt ngày là hôm nay", () => {
    expect(applySendMode(makeForm(), "custom")).toMatchObject({
      sendMode: "custom",
      sendHour: "",
      sendMinute: "",
      sendDate: "2026-06-15",
    });
  });

  test("giữ nguyên các trường khác", () => {
    const form = makeForm({ title: "Giữ", recipientIds: ["A"] });
    const result = applySendMode(form, "custom");
    expect(result.title).toBe("Giữ");
    expect(result.recipientIds).toEqual(["A"]);
  });

  test("không sửa form truyền vào", () => {
    const form = makeForm();
    applySendMode(form, "custom");
    expect(form.sendMode).toBe("now");
    expect(form.sendHour).toBe("10");
  });
});

describe("getCheckedEmails", () => {
  test("chỉ lấy email đã tick và có nhập", () => {
    expect(
      getCheckedEmails([
        { value: "a@x.com", checked: true },
        { value: "b@x.com", checked: false },
        { value: "", checked: true },
        { value: "   ", checked: true },
      ]),
    ).toEqual(["a@x.com"]);
  });

  test("cắt khoảng trắng hai đầu", () => {
    expect(getCheckedEmails([{ value: "  a@x.com  ", checked: true }])).toEqual(
      ["a@x.com"],
    );
  });

  test("danh sách rỗng", () => {
    expect(getCheckedEmails([])).toEqual([]);
  });

  test("giá trị null/undefined không làm hàm crash", () => {
    const emails = [
      { value: undefined, checked: true },
      { value: null, checked: true },
      { value: "a@x.com", checked: true },
    ] as unknown as Parameters<typeof getCheckedEmails>[0];
    expect(() => getCheckedEmails(emails)).not.toThrow();
    expect(getCheckedEmails(emails)).toEqual(["a@x.com"]);
  });
});

describe("validateNotificationForm - tiêu đề, mã chương trình, nội dung, người nhận", () => {
  test("form hợp lệ (gửi ngay) không có lỗi", () => {
    expect(validateNotificationForm(makeForm(), "create")).toEqual({});
  });

  test("thiếu tiêu đề", () => {
    expect(
      validateNotificationForm(makeForm({ title: "" }), "create").title,
    ).toBe("Vui lòng nhập tiêu đề thông báo");
  });

  test("tiêu đề chỉ có khoảng trắng coi là thiếu", () => {
    expect(
      validateNotificationForm(makeForm({ title: "   " }), "create").title,
    ).toBe("Vui lòng nhập tiêu đề thông báo");
  });

  test("tiêu đề chỉ có ký tự zero-width coi là thiếu", () => {
    expect(
      validateNotificationForm(makeForm({ title: "​​" }), "create").title,
    ).toBe("Vui lòng nhập tiêu đề thông báo");
  });

  test("tiêu đề đúng 120 ký tự hợp lệ", () => {
    expect(
      validateNotificationForm(makeForm({ title: "a".repeat(120) }), "create")
        .title,
    ).toBeUndefined();
  });

  test("tiêu đề 121 ký tự báo lỗi", () => {
    expect(
      validateNotificationForm(makeForm({ title: "a".repeat(121) }), "create")
        .title,
    ).toBe("Tiêu đề không được vượt quá 120 ký tự.");
  });

  test("khoảng trắng hai đầu không tính vào độ dài tiêu đề", () => {
    const title = ` ${"a".repeat(120)} `;
    expect(
      validateNotificationForm(makeForm({ title }), "create").title,
    ).toBeUndefined();
  });

  test("thiếu mã chương trình", () => {
    expect(
      validateNotificationForm(makeForm({ programCode: " " }), "create")
        .programCode,
    ).toBe("Vui lòng chọn/nhập mã chương trình");
  });

  test("nội dung rỗng", () => {
    expect(
      validateNotificationForm(makeForm({ content: "" }), "create").content,
    ).toBe("Vui lòng nhập nội dung thông báo");
  });

  test("nội dung chỉ có thẻ rỗng coi là thiếu", () => {
    expect(
      validateNotificationForm(makeForm({ content: "<p><br></p>" }), "create")
        .content,
    ).toBeDefined();
  });

  test("nội dung chỉ có thẻ script coi là thiếu", () => {
    expect(
      validateNotificationForm(
        makeForm({ content: "<script>alert(1)</script>" }),
        "create",
      ).content,
    ).toBeDefined();
  });

  test("không có người nhận", () => {
    expect(
      validateNotificationForm(makeForm({ recipientIds: [] }), "create")
        .recipients,
    ).toBe("Vui lòng chọn ít nhất một người nhận");
  });

  test("tick email ngoài danh sách hợp lệ thì không báo lỗi và cho phép chỉ gửi email ngoài", () => {
    const errors = validateNotificationForm(
      makeForm({
        recipientIds: [],
        extraEmails: [{ value: "a@x.com", checked: true }],
      }),
      "create",
    );
    expect(errors.extraEmails).toBeUndefined();
    expect(errors.recipients).toBeUndefined();
  });

  test("tick email ngoài danh sách không hợp lệ thì báo lỗi Email không hợp lệ", () => {
    const errors = validateNotificationForm(
      makeForm({ extraEmails: [{ value: "khong-hop-le", checked: true }] }),
      "create",
    );
    expect(errors.extraEmails).toBe("Email không hợp lệ");
  });

  test("email ngoài danh sách không tick thì không báo lỗi", () => {
    const errors = validateNotificationForm(
      makeForm({ extraEmails: [{ value: "a@x.com", checked: false }] }),
      "create",
    );
    expect(errors.extraEmails).toBeUndefined();
  });

  test("báo đủ lỗi khi để trống mọi thứ", () => {
    const errors = validateNotificationForm(
      makeForm({ title: "", programCode: "", content: "", recipientIds: [] }),
      "create",
    );
    expect(Object.keys(errors).sort()).toEqual([
      "content",
      "programCode",
      "recipients",
      "title",
    ]);
  });

  test("mode edit và create cho cùng kết quả", () => {
    const form = makeForm({ title: "" });
    expect(validateNotificationForm(form, "edit")).toEqual(
      validateNotificationForm(form, "create"),
    );
  });
});

describe("validateNotificationForm - lịch gửi tùy chọn", () => {
  const custom = (overrides: Partial<NotificationFormValues> = {}) =>
    makeForm({
      sendMode: "custom",
      sendDate: "2026-06-15",
      sendHour: "11",
      sendMinute: "00",
      ...overrides,
    });

  const errorOf = (v: NotificationFormValues) =>
    validateNotificationForm(v, "create").sendTime;

  test("thời gian ở tương lai hợp lệ", () => {
    expect(errorOf(custom())).toBeUndefined();
  });

  test("ngày mai hợp lệ", () => {
    expect(
      errorOf(
        custom({ sendDate: "2026-06-16", sendHour: "0", sendMinute: "0" }),
      ),
    ).toBeUndefined();
  });

  test("đúng phút hiện tại (10:30) vẫn hợp lệ vì so theo phút", () => {
    expect(
      errorOf(custom({ sendHour: "10", sendMinute: "30" })),
    ).toBeUndefined();
  });

  test("lùi 1 phút (10:29) báo lỗi quá khứ", () => {
    expect(errorOf(custom({ sendHour: "10", sendMinute: "29" }))).toBe(
      "Thời gian gửi phải từ hiện tại trở đi",
    );
  });

  test("ngày hôm qua báo lỗi quá khứ", () => {
    expect(
      errorOf(
        custom({ sendDate: "2026-06-14", sendHour: "23", sendMinute: "59" }),
      ),
    ).toBe("Thời gian gửi phải từ hiện tại trở đi");
  });

  test("thiếu ngày", () => {
    expect(errorOf(custom({ sendDate: "" }))).toBe(
      "Vui lòng nhập giờ (0-23), phút (0-59) và ngày gửi hợp lệ",
    );
  });

  test.each([
    ["", "00"],
    ["11", ""],
    ["24", "00"],
    ["11", "60"],
    ["-1", "00"],
    ["11", "-1"],
    ["1.5", "00"],
    ["abc", "00"],
  ])("giờ '%s' phút '%s' không hợp lệ", (sendHour, sendMinute) => {
    expect(errorOf(custom({ sendHour, sendMinute }))).toBe(
      "Vui lòng nhập giờ (0-23), phút (0-59) và ngày gửi hợp lệ",
    );
  });

  test.each([
    [" ", "30"],
    ["12", " "],
    ["1e1", "30"],
    ["12", "0x1f"],
    ["+12", "30"],
  ])(
    "giờ '%s' phút '%s' (khoảng trắng hoặc cách viết số lạ) không hợp lệ",
    (sendHour, sendMinute) => {
      expect(errorOf(custom({ sendHour, sendMinute }))).toBeDefined();
    },
  );

  test.each([
    "2026-02-30",
    "2026-13-01",
    "2026-04-31",
    "2026-00-10",
    "abc",
    "2026-06-31",
  ])("ngày gửi không có thật '%s' bị báo lỗi", (sendDate) => {
    expect(errorOf(custom({ sendDate }))).toBeDefined();
  });

  test("chế độ gửi ngay thì bỏ qua kiểm tra giờ ngày", () => {
    const errors = validateNotificationForm(
      makeForm({ sendMode: "now", sendHour: "", sendMinute: "", sendDate: "" }),
      "create",
    );
    expect(errors.sendTime).toBeUndefined();
  });
});

describe("buildNotificationPayload", () => {
  test("gửi ngay: sendAt và createdAt đều là thời điểm hiện tại", () => {
    const payload = buildNotificationPayload(makeForm(), "admin");
    expect(payload.sendAt).toBe(NOW.toISOString());
    expect(payload.createdAt).toBe(NOW.toISOString());
  });

  test("gửi ngay bỏ qua giờ ngày đang nằm trong form", () => {
    const payload = buildNotificationPayload(
      makeForm({
        sendMode: "now",
        sendDate: "2030-01-01",
        sendHour: "1",
        sendMinute: "1",
      }),
      "admin",
    );
    expect(payload.sendAt).toBe(NOW.toISOString());
  });

  test("tùy chọn: sendAt theo giờ local đã nhập", () => {
    const payload = buildNotificationPayload(
      makeForm({
        sendMode: "custom",
        sendDate: "2026-07-01",
        sendHour: "8",
        sendMinute: "5",
      }),
      "admin",
    );
    expect(payload.sendAt).toBe(new Date(2026, 6, 1, 8, 5).toISOString());
  });

  test("cắt khoảng trắng tiêu đề và người tạo", () => {
    const payload = buildNotificationPayload(
      makeForm({ title: "  Họp  " }),
      "  admin  ",
    );
    expect(payload.title).toBe("Họp");
    expect(payload.creator).toBe("admin");
  });

  test("mã chương trình rỗng thì gửi null", () => {
    expect(
      buildNotificationPayload(makeForm({ programCode: "   " }), "a")
        .programCode,
    ).toBeNull();
  });

  test("mã chương trình được cắt khoảng trắng", () => {
    expect(
      buildNotificationPayload(makeForm({ programCode: " CT01 " }), "a")
        .programCode,
    ).toBe("CT01");
  });

  test("người nhận được cắt khoảng trắng, bỏ rỗng và bỏ trùng", () => {
    const payload = buildNotificationPayload(
      makeForm({ recipientIds: ["A", " A ", "", "  ", "B", "A"] }),
      "a",
    );
    expect(payload.recipientIds).toEqual(["A", "B"]);
  });

  test("giữ nguyên các trường cố định", () => {
    const payload = buildNotificationPayload(
      makeForm({ channel: "notification" }),
      "a",
    );
    expect(payload).toMatchObject({
      id: 0,
      status: "Pending",
      channel: "notification",
      content: "<p>Nội dung</p>",
    });
  });

  test("không sửa form truyền vào", () => {
    const form = makeForm({ recipientIds: [" A ", "A"] });
    buildNotificationPayload(form, "a");
    expect(form.recipientIds).toEqual([" A ", "A"]);
  });
});

describe("isNotificationPending", () => {
  const sendAt = new Date(2026, 5, 15, 12, 0).toISOString();
  const futureNow = Date.parse(sendAt) - 1000;

  test("chỉ trả true khi Pending và chưa quá giờ gửi, chưa gửi log nào", () => {
    expect(
      isNotificationPending(makeItem({ sendAt, rawStatus: "Pending" }), futureNow),
    ).toBe(true);
    expect(isNotificationPending(makeItem({ sendAt }), futureNow)).toBe(true);
  });

  test.each(["Sending", "Sent", "PartialFailed", "Failed"])(
    "trả false khi rawStatus là %s",
    (rawStatus) => {
      expect(
        isNotificationPending(makeItem({ sendAt, rawStatus }), futureNow),
      ).toBe(false);
    },
  );

  test("trả false khi đã có lượt gửi hoặc quá giờ gửi", () => {
    expect(
      isNotificationPending(
        makeItem({ sendAt, rawStatus: "Pending", sentCount: 1 }),
        futureNow,
      ),
    ).toBe(false);
    expect(
      isNotificationPending(
        makeItem({ sendAt, rawStatus: "Pending" }),
        Date.parse(sendAt) + 1,
      ),
    ).toBe(false);
  });
});
