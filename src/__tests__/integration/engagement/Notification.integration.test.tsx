import "./environment.cjs";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server } from "../../../mocks/server";
import { notificationRoutes } from "../../../routers/notificationRoutes";
import type { CurrentUser } from "../../../types/auth";
import type { NotificationDto } from "../../../types/typesNotification";
import type { NotificationRecipientLog } from "../../../services/generated";
import type { SearchMemberDto } from "../../../services/apiMeeting";
import {
  mountMainLayoutRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";

setupMswServer();
// Luồng gửi có chọn người nhận, form và tải lại danh sách qua fetch thật.
jest.setTimeout(60000);

const notificationUser: CurrentUser = {
  fullName: "Nguyễn Văn Kiểm Thử",
  username: "notification.tester",
  roleName: "Nhân viên",
  permisions: ["10.1", "10.2", "10.3", "10.4"],
};
const wildcard = "___@_@___";
const notificationPath = "/api/Notification/:page/:pageSize";
const recipientPath =
  "/api/Search/:memberType/:field/:market/:targetCustomer/:size/:page/:pageSize";
const countPath =
  "/api/Search/count/:memberType/:field/:market/:targetCustomer/:size/:page/:pageSize";

const makeNotification = (
  id = 1,
  changes: Partial<NotificationDto> = {},
): NotificationDto => ({
  id,
  title: `Thông báo hội viên ${id}`,
  programCode: "CT001",
  channel: "email",
  sendAt: "2099-07-20T12:00:00.000Z",
  content: "<p>Nội dung thông báo</p>",
  recipientIds: ["DN001"],
  creator: "Nguyễn Văn An",
  createdAt: "2026-07-01T12:00:00.000Z",
  status: "Pending",
  ...changes,
});
const makeRecipient = (
  id = 1,
  changes: Partial<SearchMemberDto> = {},
): SearchMemberDto => ({
  loginCode: `DN${String(id).padStart(3, "0")}`,
  memberName: `Doanh nghiệp ${id}`,
  email: `member${id}@example.test`,
  memberType: "Enterprise",
  field: "LV_TEST",
  market: "TT_TEST",
  targetCustomers: "KH_TEST",
  size: "50-100",
  ...changes,
});

// Mutable backend state belongs to this test only; all production services stay real.
function setupNotificationApi(
  initial = [makeNotification()],
  people = [makeRecipient()],
  initialLogs: Record<number, NotificationRecipientLog[]> = {},
) {
  const notifications = initial.map((item) => ({
    ...item,
    recipientIds: item.recipientIds && [...item.recipientIds],
    ...(item.recipientDetails
      ? { recipientDetails: item.recipientDetails.map((d) => ({ ...d })) }
      : {}),
  }));
  const recipients = people.map((person) => ({ ...person }));
  const reads: URL[] = [],
    searches: URL[] = [],
    counts: URL[] = [];
  const posts: NotificationDto[] = [],
    deletes: number[] = [];
  const puts: { id: number; body: NotificationDto }[] = [];
  const update = (id: number, body: NotificationDto) => {
    const index = notifications.findIndex((item) => item.id === id);
    if (index < 0) return null;
    const saved = {
      ...body,
      id,
      recipientIds: body.recipientIds && [...body.recipientIds],
    };
    notifications[index] = saved;
    return saved;
  };
  const persist = (body: NotificationDto) => {
    const saved = {
      ...body,
      id: Math.max(0, ...notifications.map((item) => item.id)) + 1,
    };
    notifications.push(saved);
    return saved;
  };
  const selectRecipients = (
    request: Request,
    params: Record<string, string | readonly string[] | undefined>,
  ) => {
    const types: Record<string, string> = {
      "1": "Executive",
      "2": "Enterprise",
      "3": "IndividualPartner",
      "4": "CustomerPartner",
      "5": "Individual",
    };
    const keyword = new URL(request.url).searchParams.get("searchText") || "";
    const match = (value: string, key: string) =>
      String(params[key]) === wildcard ||
      value.split(";").some((part) => part.trim() === String(params[key]));
    return recipients.filter(
      (person) =>
        (String(params.memberType) === "0" ||
          person.memberType === types[String(params.memberType)]) &&
        match(person.field, "field") &&
        match(person.market, "market") &&
        match(person.targetCustomers, "targetCustomer") &&
        match(person.size, "size") &&
        (keyword === wildcard ||
          `${person.loginCode} ${person.memberName} ${person.email}`.includes(
            keyword,
          )),
    );
  };
  server.use(
    http.get("/api/Field", () =>
      HttpResponse.json([
        {
          code: "LV_TEST",
          name: "Lĩnh vực thử nghiệm",
          industryCode: "IT",
          groups: [],
        },
        {
          code: "LV_ALT",
          name: "Lĩnh vực thay thế",
          industryCode: "IT",
          groups: [],
        },
      ]),
    ),
    http.get("/api/Market", () =>
      HttpResponse.json([{ code: "TT_TEST", name: "Thị trường thử nghiệm" }]),
    ),
    http.get("/api/TargetCustomer", () =>
      HttpResponse.json([{ code: "KH_TEST", name: "Khách hàng thử nghiệm" }]),
    ),
    http.get("/api/Notification/:id/recipients", ({ params }) => {
      const id = Number(params.id);
      return HttpResponse.json(initialLogs[id] ?? []);
    }),
    http.get("/api/Notification/:id", ({ request, params }) => {
      reads.push(new URL(request.url));
      const id = Number(params.id);
      const found = notifications.find((item) => item.id === id);
      return found
        ? HttpResponse.json(found)
        : new HttpResponse(null, { status: 404, statusText: "Not Found" });
    }),
    http.get(notificationPath, ({ request, params }) => {
      reads.push(new URL(request.url));
      const page = Number(params.page),
        size = Number(params.pageSize);
      return HttpResponse.json(
        notifications.slice((page - 1) * size, page * size),
      );
    }),
    http.post("/api/Notification", async ({ request }) => {
      const body = (await request.json()) as NotificationDto;
      posts.push(body);
      return HttpResponse.json(persist(body));
    }),
    http.put("/api/Notification/:id", async ({ params, request }) => {
      const id = Number(params.id);
      const body = (await request.json()) as NotificationDto;
      puts.push({ id, body });
      const saved = update(id, body);
      return saved
        ? HttpResponse.json(saved)
        : new HttpResponse(null, { status: 404 });
    }),
    http.delete("/api/Notification/:id", ({ params }) => {
      const id = Number(params.id);
      deletes.push(id);
      const index = notifications.findIndex((item) => item.id === id);
      if (index < 0) return HttpResponse.json(false);
      notifications.splice(index, 1);
      return HttpResponse.json(true);
    }),
    http.get(recipientPath, ({ request, params }) => {
      searches.push(new URL(request.url));
      const page = Number(params.page),
        size = Number(params.pageSize);
      return HttpResponse.json(
        selectRecipients(request, params).slice((page - 1) * size, page * size),
      );
    }),
    http.get(countPath, ({ request, params }) => {
      counts.push(new URL(request.url));
      return HttpResponse.json({
        count: selectRecipients(request, params).length,
      });
    }),
  );
  return {
    notifications,
    recipients,
    reads,
    searches,
    counts,
    posts,
    puts,
    deletes,
    persist,
    update,
  };
}

let api: ReturnType<typeof setupNotificationApi>;
beforeEach(() => {
  api = setupNotificationApi();
});

function mountNotification(path = "/notifications", user = notificationUser) {
  return mountMainLayoutRoutes(notificationRoutes, [path], user);
}
function table() {
  return screen.getByRole("table");
}
async function notificationRow(id = 1) {
  return within(
    await screen.findByRole("table", {}, { timeout: 5000 }),
  ).findByRole(
    "row",
    {
      name: new RegExp(`Thông báo hội viên ${id}(?:\\s|$)`),
    },
    { timeout: 5000 },
  );
}
async function createdRow(title: RegExp = /Thông báo mới/) {
  await waitFor(
    () =>
      expect(api.notifications.some((item) => title.test(item.title))).toBe(
        true,
      ),
    { timeout: 5000 },
  );
  await screen.findByRole(
    "heading",
    { name: "Danh sách thông báo" },
    { timeout: 5000 },
  );
  return within(table()).findByRole("row", { name: title }, { timeout: 5000 });
}
async function recipientRow(code = "DN001") {
  const recipients = within(
    await screen.findByRole("table", {}, { timeout: 5000 }),
  );
  await recipients.findByText(code, { exact: true }, { timeout: 5000 });
  const row = recipients
    .getAllByRole("row")
    .find((item) => within(item).queryByText(code, { exact: true }));
  if (!row) throw new Error(`Không tìm thấy hàng người nhận ${code}`);
  return row;
}
async function chooseFilter(label: string, option: string) {
  await userEvent.click(screen.getByLabelText(label));
  await userEvent.click(
    await screen.findByRole("option", { name: option }, { timeout: 5000 }),
  );
}
function setContent(html: string) {
  const editor = screen
    .getAllByRole("textbox")
    .find((element) => element.getAttribute("aria-multiline") === "true");
  if (!editor) throw new Error("Không tìm thấy trình soạn thảo thông báo");
  editor.innerHTML = html;
  fireEvent.input(editor);
  return editor;
}
async function fillNotification(title = " Thông báo mới ") {
  await screen.findByRole(
    "heading",
    { name: "Thêm thông báo mới" },
    { timeout: 5000 },
  );
  await userEvent.paste(
    screen.getByRole("textbox", { name: "Tiêu đề" }),
    title,
  );
  await userEvent.paste(
    screen.getByRole("textbox", { name: "Chương trình" }),
    " CT125 ",
  );
  setContent("<p>Nội dung <strong>hội viên</strong></p>");
}
async function selectRecipient(code = "DN001") {
  await userEvent.click(within(await recipientRow(code)).getByRole("checkbox"));
}
function setSchedule(date: string, hour: string, minute: string) {
  fireEvent.change(screen.getByPlaceholderText("Giờ"), {
    target: { value: hour },
  });
  fireEvent.change(screen.getByPlaceholderText("Phút"), {
    target: { value: minute },
  });
  fireEvent.change(screen.getByLabelText("Chọn ngày", { selector: "input" }), {
    target: { value: date },
  });
}
async function openDelete() {
  await userEvent.click(
    within(await notificationRow()).getByRole("button", {
      name: "Xóa thông báo Thông báo hội viên 1",
    }),
  );
  return screen.findByRole(
    "dialog",
    { name: "Bạn chắc chắn muốn xóa thông báo này?" },
    { timeout: 5000 },
  );
}
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe("Notification – list, router and permissions", () => {
  test("IT-NOTIF-01-01-FULL: reads every API batch before local pagination and maps nullable recipients", async () => {
    api = setupNotificationApi(
      Array.from({ length: 101 }, (_, index) =>
        makeNotification(
          index + 1,
          index === 0
            ? {
              recipientIds: null,
              programCode: null,
            }
            : {},
        ),
      ),
    );
    mountNotification();
    const first = await notificationRow();
    expect(within(first).getByRole("cell", { name: "0" })).toBeInTheDocument();
    expect(within(table()).getAllByRole("row")).toHaveLength(7);
    expect(api.reads.map((url) => url.pathname)).toEqual([
      "/api/Notification/1/100",
      "/api/Notification/2/100",
    ]);
    for (const url of api.reads) {
      expect(Object.fromEntries(url.searchParams)).toEqual({
        fromDate: "0001-01-01T00:00:00Z",
        toDate: "9999-12-31T23:59:59Z",
        searchText: "__@_@__",
      });
    }
    await userEvent.click(
      within(screen.getByRole("navigation", { name: "Phân trang" })).getByRole(
        "button",
        { name: "17" },
      ),
    );
    expect(await notificationRow(101)).toBeInTheDocument();
    expect(api.reads).toHaveLength(2);
  });

  test("IT-NOTIF-01-01-EMPTY: empty response ends loading without pagination", async () => {
    api = setupNotificationApi([]);
    mountNotification();
    expect(
      await within(
        await screen.findByRole("table", {}, { timeout: 5000 }),
      ).findByText("Không có dữ liệu phù hợp", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Phân trang" }),
    ).not.toBeInTheDocument();
  });

  test("IT-NOTIF-01-02-FILTER: pagination, creator search, channel and inclusive send dates stay local", async () => {
    api = setupNotificationApi(
      Array.from({ length: 7 }, (_, index) =>
        makeNotification(index + 1, {
          creator: index < 4 ? "Nguyễn Văn An" : "Trần Thị Bình",
          channel: index % 2 ? "notification" : "email",
          sendAt: new Date(2099, 6, 20, 12).toISOString(),
        }),
      ),
    );
    const { router } = mountNotification();
    await notificationRow();
    await userEvent.click(
      within(screen.getByRole("navigation", { name: "Phân trang" })).getByRole(
        "button",
        { name: "Trang sau" },
      ),
    );
    expect(await notificationRow(7)).toBeInTheDocument();
    await userEvent.paste(
      screen.getByPlaceholderText("Từ khóa"),
      " Trần Thị Bình ",
    );
    await waitFor(
      () =>
        expect(
          new URLSearchParams(router.state.location.search).get("search"),
        ).toBe("Trần Thị Bình"),
      { timeout: 5000 },
    );
    expect(new URLSearchParams(router.state.location.search).has("page")).toBe(
      false,
    );
    await chooseFilter("Hình thức", "Notification");
    fireEvent.change(screen.getByRole("textbox", { name: "Từ ngày" }), {
      target: { value: "20/07/2099" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Đến ngày" }), {
      target: { value: "20/07/2099" },
    });
    expect(await notificationRow(6)).toBeInTheDocument();
    expect(within(table()).getAllByRole("row")).toHaveLength(2);
    expect(
      new URLSearchParams(router.state.location.search).get("channel"),
    ).toBe("notification");
    expect(
      new URLSearchParams(router.state.location.search).get("startDate"),
    ).toBe("2099-07-20");
    expect(
      new URLSearchParams(router.state.location.search).get("endDate"),
    ).toBe("2099-07-20");
    fireEvent.change(screen.getByRole("textbox", { name: "Từ ngày" }), {
      target: { value: "19/07/2099" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Đến ngày" }), {
      target: { value: "19/07/2099" },
    });
    expect(
      await within(table()).findByText(
        "Không có dữ liệu phù hợp",
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(api.reads).toHaveLength(1);
  });

  test("IT-NOTIF-01-03-ACTIONS: future pending edit and sent detail use real navigation", async () => {
    api = setupNotificationApi([
      makeNotification(),
      makeNotification(2, { status: "Sent" }),
    ]);
    const { router } = mountNotification();
    const pending = await notificationRow();
    expect(within(pending).getByText("Chưa gửi")).toBeInTheDocument();
    const edit = within(pending).getByRole("button", {
      name: /Chỉnh sửa thông báo/,
    });
    expect(edit).toBeEnabled();
    expect(
      within(pending).queryByRole("button", { name: /Chi tiết thông báo/ }),
    ).not.toBeInTheDocument();
    await userEvent.click(edit);
    expect(
      await screen.findByRole(
        "textbox",
        { name: "Tiêu đề" },
        { timeout: 5000 },
      ),
    ).toHaveValue("Thông báo hội viên 1");
    expect(router.state.location.pathname).toBe("/notifications/1/edit");
    await userEvent.click(screen.getByRole("button", { name: "Huỷ" }));
    const sent = await notificationRow(2);
    expect(within(sent).getByText("Đã gửi")).toBeInTheDocument();
    expect(
      within(sent).queryByRole("button", { name: /Chỉnh sửa thông báo/ }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      within(sent).getByRole("button", { name: /Chi tiết thông báo/ }),
    );
    expect(
      await screen.findByRole(
        "heading",
        { name: "Chi tiết thông báo" },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/notifications/2");
  });

  test.each([
    ["/notifications", ["10.4"]],
    ["/notifications/create", ["10.1"]],
    ["/notifications/1/edit", ["10.1", "10.4"]],
  ])(
    "IT-NOTIF-01-04-GUARD: %s denies missing route permission before data requests",
    async (path, permisions) => {
      mountNotification(path as string, {
        ...notificationUser,
        permisions: permisions as string[],
      });
      expect(
        await screen.findByText("Trang không có quyền", {}, { timeout: 5000 }),
      ).toBeInTheDocument();
      expect(api.reads).toHaveLength(0);
      expect(api.searches).toHaveLength(0);
      expect(api.posts).toHaveLength(0);
      expect(api.puts).toHaveLength(0);
    },
  );

  test("IT-NOTIF-01-04-VIEW: view permission hides create, edit and delete while keeping detail", async () => {
    api = setupNotificationApi([
      makeNotification(),
      makeNotification(2, { status: "Sent" }),
    ]);
    mountNotification("/notifications", {
      ...notificationUser,
      permisions: ["10.1"],
    });
    await notificationRow();
    expect(
      screen.queryByRole("button", { name: "Thêm thông báo" }),
    ).not.toBeInTheDocument();
    expect(
      within(table()).queryByRole("button", {
        name: /Xóa thông báo|Chỉnh sửa thông báo/,
      }),
    ).not.toBeInTheDocument();
    expect(
      within(await notificationRow(2)).getByRole("button", {
        name: /Chi tiết thông báo/,
      }),
    ).toBeEnabled();
  });

  test.each(["http", "shape"])(
    "IT-NOTIF-01-05-GET-%s: list failure is visible and never looks like a successful empty list",
    async (failure) => {
      server.use(
        http.get(notificationPath, () =>
          failure === "http"
            ? HttpResponse.json(
              { message: "Danh sách tạm thời không khả dụng" },
              { status: 500 },
            )
            : HttpResponse.json({ items: [] }),
        ),
      );
      mountNotification();
      expect(
        await within(
          await screen.findByRole("table", {}, { timeout: 5000 }),
        ).findByText("Không thể tải dữ liệu", {}, { timeout: 5000 }),
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("status", {}, { timeout: 5000 }),
      ).toHaveTextContent(
        failure === "http" ? /không khả dụng/ : /không hợp lệ/,
      );
      expect(
        within(table()).queryByText("Không có dữ liệu phù hợp"),
      ).not.toBeInTheDocument();
    },
  );

  test("IT-NOTIF-01-05-401: service 401 invalidates real AuthContext and replaces route with login", async () => {
    server.use(
      http.get(notificationPath, () => new HttpResponse(null, { status: 401 })),
    );
    const { router } = mountNotification();
    expect(
      await screen.findByText("Trang đăng nhập", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
    expect(localStorage.getItem("currentUser")).toBeNull();
  });
});

describe("Notification – create and validation", () => {
  test("IT-NOTIF-02-06-NOW: layout add creates the exact recipient payload and reloads persisted notification", async () => {
    const { router } = mountNotification();
    await notificationRow();
    await userEvent.click(
      screen.getByRole("button", { name: "Thêm thông báo" }),
    );
    await fillNotification();
    expect(
      screen.queryByRole("button", { name: "Thêm thông báo" }),
    ).not.toBeInTheDocument();
    await selectRecipient();
    const before = Date.now();
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(await createdRow()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/notifications");
    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Đã tạo thông báo.");
    expect(api.posts).toHaveLength(1);
    expect(api.posts[0]).toEqual({
      id: 0,
      title: "Thông báo mới",
      programCode: "CT125",
      channel: "email",
      sendAt: expect.any(String),
      content: "<p>Nội dung <strong>hội viên</strong></p>",
      recipientIds: ["DN001"],
      creator: "Nguyễn Văn Kiểm Thử",
      createdAt: expect.any(String),
      status: "Pending",
    });
    expect(api.posts[0].sendAt).toBe(api.posts[0].createdAt);
    expect(Date.parse(api.posts[0].sendAt)).toBeGreaterThanOrEqual(before);
    expect(Date.parse(api.posts[0].sendAt)).toBeLessThanOrEqual(Date.now());
    expect(api.reads).toHaveLength(2);
  });

  test("IT-NOTIF-02-06-CUSTOM: Notification channel schedules local date/time with 10-column recipients", async () => {
    api = setupNotificationApi([], [makeRecipient(1, { email: "" })]);
    mountNotification("/notifications/create");
    await fillNotification("Lịch gửi hội viên");
    await userEvent.click(screen.getByRole("radio", { name: "Notification" }));
    await selectRecipient();
    await userEvent.click(screen.getByRole("radio", { name: "Tùy chọn" }));
    expect(within(await recipientRow()).getByRole("checkbox")).toBeChecked();
    expect(
      within(table()).getByRole("columnheader", { name: "Lĩnh vực" }),
    ).toBeInTheDocument();
    expect(
      within(table()).getByRole("columnheader", { name: "Thị trường" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Thêm email/ }),
    ).toBeInTheDocument();
    setSchedule("2099-07-21", "08", "05");
    expect(screen.getByPlaceholderText("dd/mm/yyyy")).toHaveValue("21/07/2099");
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(await createdRow(/Lịch gửi hội viên/)).toBeInTheDocument();
    expect(api.posts[0]).toEqual({
      id: 0,
      title: "Lịch gửi hội viên",
      programCode: "CT125",
      channel: "notification",
      sendAt: new Date(2099, 6, 21, 8, 5).toISOString(),
      content: "<p>Nội dung <strong>hội viên</strong></p>",
      recipientIds: ["DN001"],
      creator: "Nguyễn Văn Kiểm Thử",
      createdAt: expect.any(String),
      status: "Pending",
    });
  });

  test("IT-NOTIF-02-07-REQUIRED: empty submit reports all required fields and never sends POST", async () => {
    mountNotification("/notifications/create");
    await recipientRow();
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(
      screen.getByRole("textbox", { name: "Tiêu đề" }),
    ).toHaveAccessibleDescription("Vui lòng nhập tiêu đề thông báo");
    expect(
      screen.getByRole("textbox", { name: "Chương trình" }),
    ).toHaveAccessibleDescription("Vui lòng chọn/nhập mã chương trình");
    expect(
      screen.getByText("Vui lòng nhập nội dung thông báo"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Vui lòng chọn ít nhất một người nhận"),
    ).toBeInTheDocument();
    expect(api.posts).toHaveLength(0);
  });

  test("IT-NOTIF-02-07-HTML: long title and HTML without visible text block submission until corrected", async () => {
    mountNotification("/notifications/create");
    await fillNotification("x".repeat(121));
    await selectRecipient();
    const editor = setContent("<p><br></p><script>hiddenOnly</script>");
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(
      screen.getByText("Tiêu đề không được vượt quá 120 ký tự."),
    ).toBeInTheDocument();
    expect(editor).toHaveAttribute("aria-invalid", "true");
    expect(api.posts).toHaveLength(0);
    await userEvent.clear(screen.getByRole("textbox", { name: "Tiêu đề" }));
    await userEvent.paste(
      screen.getByRole("textbox", { name: "Tiêu đề" }),
      "Tiêu đề hợp lệ",
    );
    setContent("<p>Nội dung hợp lệ</p>");
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(await createdRow(/Tiêu đề hợp lệ/)).toBeInTheDocument();
    expect(api.posts).toHaveLength(1);
  });

  test("IT-NOTIF-02-07-SCHEDULE: invalid time and past date block POST; immediate mode restores readonly time", async () => {
    mountNotification("/notifications/create");
    await fillNotification();
    await selectRecipient();
    await userEvent.click(screen.getByRole("radio", { name: "Tùy chọn" }));
    setSchedule("2099-07-21", "24", "60");
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Vui lòng nhập giờ (0-23), phút (0-59) và ngày gửi hợp lệ",
    );
    setSchedule("2000-01-01", "10", "30");
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Thời gian gửi phải từ hiện tại trở đi",
    );
    expect(api.posts).toHaveLength(0);
    await userEvent.click(screen.getByRole("radio", { name: "Ngay lập tức" }));
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(
      screen
        .getAllByRole("textbox")
        .filter((element) => element.getAttribute("aria-readonly") === "true"),
    ).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(await createdRow()).toBeInTheDocument();
  });

  // Regression: setField currently clears recipientIds instead of the rendered recipients error.
  test("IT-NOTIF-02-07-RECIPIENT-CLEAR: selecting a valid recipient clears the missing-recipient error immediately", async () => {
    mountNotification("/notifications/create");
    await fillNotification();
    await recipientRow();
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(
      screen.getByText("Vui lòng chọn ít nhất một người nhận"),
    ).toBeInTheDocument();
    await selectRecipient();
    expect(within(await recipientRow()).getByRole("checkbox")).toBeChecked();
    expect(
      screen.queryByText("Vui lòng chọn ít nhất một người nhận"),
    ).not.toBeInTheDocument();
    expect(api.posts).toHaveLength(0);
  });

  test("IT-NOTIF-02-07-EMAIL: invalid selected email blocks Email but permits Notification delivery", async () => {
    api = setupNotificationApi(
      [],
      [makeRecipient(1, { email: "invalid-email" })],
    );
    mountNotification("/notifications/create");
    await fillNotification();
    await selectRecipient();
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Người nhận được chọn phải có địa chỉ email hợp lệ.",
    );
    expect(api.posts).toHaveLength(0);
    await userEvent.click(screen.getByRole("radio", { name: "Notification" }));
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(await createdRow()).toBeInTheDocument();
    expect(api.posts[0]).toMatchObject({
      channel: "notification",
      recipientIds: ["DN001"],
    });
  });
});

describe("Notification – recipient state and submission failures", () => {
  test("IT-NOTIF-02-08-PAGES: selection survives pages and submits the selected recipients with a cached count", async () => {
    api = setupNotificationApi(
      [],
      Array.from({ length: 11 }, (_, index) => makeRecipient(index + 1)),
    );
    mountNotification("/notifications/create");
    await fillNotification();
    await selectRecipient();
    const pagination = within(
      screen.getByRole("navigation", { name: "Phân trang" }),
    );
    await userEvent.click(
      pagination.getByRole("button", { name: "Trang sau" }),
    );
    await selectRecipient("DN011");
    await userEvent.click(
      within(screen.getByRole("navigation", { name: "Phân trang" })).getByRole(
        "button",
        { name: "Trang trước" },
      ),
    );
    expect(within(await recipientRow()).getByRole("checkbox")).toBeChecked();
    expect(api.counts).toHaveLength(1);
    expect(api.searches.map((url) => decodeURIComponent(url.pathname))).toEqual(
      [
        `/api/Search/0/${wildcard}/${wildcard}/${wildcard}/${wildcard}/1/10`,
        `/api/Search/0/${wildcard}/${wildcard}/${wildcard}/${wildcard}/2/10`,
        `/api/Search/0/${wildcard}/${wildcard}/${wildcard}/${wildcard}/1/10`,
      ],
    );
    expect(
      api.searches.every(
        (url) => url.searchParams.get("searchText") === wildcard,
      ),
    ).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(await createdRow()).toBeInTheDocument();
    expect(api.posts[0].recipientIds).toEqual(["DN001", "DN011"]);
  });

  test("IT-NOTIF-02-08-SEARCH: tìm kiếm người nhận theo từ khóa, nhấn Enter không gửi nhầm form", async () => {
    api = setupNotificationApi(
      [],
      [
        makeRecipient(1, { memberName: "Công ty Alpha", email: "alpha@test.vn" }),
        makeRecipient(2, { memberName: "Công ty Beta", email: "beta@test.vn" }),
      ],
    );
    mountNotification("/notifications/create");
    await recipientRow("DN001");
    await selectRecipient("DN001");

    const searchInput = screen.getByRole("textbox", { name: "Tìm kiếm" });
    await userEvent.type(searchInput, "Beta{enter}");

    await recipientRow("DN002");
    expect(screen.queryByText("DN001")).not.toBeInTheDocument();
    expect(api.posts).toHaveLength(0);
    expect(
      api.searches.some((url) => url.searchParams.get("searchText") === "Beta"),
    ).toBe(true);

    await userEvent.click(within(await recipientRow("DN002")).getByRole("checkbox"));
    expect(screen.getAllByText("Đã chọn 2").length).toBeGreaterThan(0);
  });

  test("IT-NOTIF-02-08-ALL: chọn tất cả chọn và bỏ chọn người nhận trên mọi trang", async () => {
    api = setupNotificationApi(
      [],
      Array.from({ length: 11 }, (_, index) => makeRecipient(index + 1)),
    );
    mountNotification("/notifications/create");
    await selectRecipient();
    const pagination = within(
      screen.getByRole("navigation", { name: "Phân trang" }),
    );
    await userEvent.click(
      pagination.getByRole("button", { name: "Trang sau" }),
    );
    await selectRecipient("DN011");
    await userEvent.click(
      pagination.getByRole("button", { name: "Trang trước" }),
    );
    await recipientRow();
    const selectAll = within(table())
      .getAllByRole("columnheader")
      .flatMap((header) => within(header).queryAllByRole("checkbox"))[0] as HTMLInputElement;
    expect(selectAll).toBePartiallyChecked();
    const clickSelectAllAndWait = async (expectedText: RegExp) => {
      await act(async () => {
        selectAll.click();
        const deadline = Date.now() + 5000;
        do {
          await new Promise((resolve) => setTimeout(resolve, 10));
        } while (selectAll.disabled && Date.now() < deadline);
      });
      await waitFor(() =>
        expect(screen.getAllByText(expectedText).length).toBeGreaterThan(0),
      );
    };
    await clickSelectAllAndWait(/^Đã chọn 11$/);
    expect(screen.getAllByText(/^Đã chọn 11$/).length).toBeGreaterThan(0);
    const boxes = within(table()).getAllByRole("checkbox");
    expect(boxes).toHaveLength(11);
    boxes.forEach((box) => expect(box).toBeChecked());
    await clickSelectAllAndWait(/^Đã chọn 0$/);
    expect(screen.getAllByText(/^Đã chọn 0$/).length).toBeGreaterThan(0);
    within(table())
      .getAllByRole("checkbox")
      .forEach((box) => expect(box).not.toBeChecked());
    await userEvent.click(
      pagination.getByRole("button", { name: "Trang sau" }),
    );
    expect(
      within(await recipientRow("DN011")).getByRole("checkbox"),
    ).not.toBeChecked();
    expect(api.posts).toEqual([]);
  });

  test("IT-NOTIF-02-08-RACE: a delayed obsolete recipient response cannot replace the latest filter result", async () => {
    api = setupNotificationApi(
      [],
      [makeRecipient(), makeRecipient(2, { field: "LV_ALT" })],
    );
    const gate = deferred();
    let entered = false,
      returned = false;
    server.use(
      http.get(recipientPath, async ({ request, params }) => {
        api.searches.push(new URL(request.url));
        if (String(params.field) === "LV_ALT") {
          entered = true;
          await gate.promise;
          returned = true;
          return HttpResponse.json([makeRecipient(2, { field: "LV_ALT" })]);
        }
        return HttpResponse.json(
          String(params.field) === "LV_TEST"
            ? [makeRecipient()]
            : api.recipients,
        );
      }),
    );
    const view = mountNotification("/notifications/create");
    try {
      await recipientRow();
      await chooseFilter("Lĩnh vực", "Lĩnh vực thay thế");
      await waitFor(() => expect(entered).toBe(true), { timeout: 5000 });
      await chooseFilter("Lĩnh vực", "Lĩnh vực thử nghiệm");
      await waitFor(
        () =>
          expect(
            screen.queryByLabelText("Đang tải dữ liệu"),
          ).not.toBeInTheDocument(),
        { timeout: 5000 },
      );
      expect(await recipientRow()).toBeInTheDocument();
      await act(async () => {
        gate.resolve();
      });
      await waitFor(() => expect(returned).toBe(true), { timeout: 5000 });
      expect(
        within(table()).queryByRole("row", { name: /DN002/ }),
      ).not.toBeInTheDocument();
      expect(
        within(await recipientRow()).getByText("Lĩnh vực thử nghiệm"),
      ).toBeInTheDocument();
      expect(
        api.searches.some((url) =>
          decodeURIComponent(url.pathname).includes("/2/LV_TEST/"),
        ),
      ).toBe(true);
    } finally {
      await act(async () => {
        gate.resolve();
      });
      view.unmount();
    }
  });

  test("IT-NOTIF-02-08-COUNT-ERROR: a failed recipient count is visible and changing criteria can recover", async () => {
    server.use(
      http.get(countPath, ({ params }) =>
        String(params.memberType) === "0"
          ? HttpResponse.json(
            { message: "Không đếm được người nhận" },
            { status: 503 },
          )
          : HttpResponse.json({ count: 1 }),
      ),
    );
    mountNotification("/notifications/create");
    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Không đếm được người nhận");
    expect(
      within(table()).queryByRole("row", { name: /DN001/ }),
    ).not.toBeInTheDocument();
    await chooseFilter("Loại thành viên", "Khách hàng doanh nghiệp");
    expect(await recipientRow()).toBeInTheDocument();
    expect(
      within(table()).queryByText("Đang tải dữ liệu..."),
    ).not.toBeInTheDocument();
  });

  test("IT-NOTIF-02-09-RETRY: rejected POST preserves values and selection, re-enables send and allows successful retry", async () => {
    server.use(
      http.post("/api/Notification", async ({ request }) => {
        const body = (await request.json()) as NotificationDto;
        api.posts.push(body);
        return api.posts.length === 1
          ? HttpResponse.json(
            { message: "Không thể lưu thông báo lúc này" },
            { status: 500 },
          )
          : HttpResponse.json(api.persist(body));
      }),
    );
    const { router } = mountNotification("/notifications/create");
    await fillNotification();
    await selectRecipient();
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(
      await screen.findByRole("alert", {}, { timeout: 5000 }),
    ).toHaveTextContent("Không thể lưu thông báo lúc này");
    expect(router.state.location.pathname).toBe("/notifications/create");
    expect(screen.getByRole("textbox", { name: "Tiêu đề" })).toHaveValue(
      " Thông báo mới ",
    );
    expect(within(await recipientRow()).getByRole("checkbox")).toBeChecked();
    expect(screen.getByRole("button", { name: "Gửi" })).toBeEnabled();
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(await createdRow()).toBeInTheDocument();
    expect(api.posts).toHaveLength(2);
  });

  test("IT-NOTIF-02-09-UNCONFIRMED: POST without a positive saved ID cannot announce success or navigate away", async () => {
    server.use(
      http.post("/api/Notification", async ({ request }) => {
        const body = (await request.json()) as NotificationDto;
        api.posts.push(body);
        return HttpResponse.json({ ...body, id: 0 });
      }),
    );
    const { router } = mountNotification("/notifications/create");
    await fillNotification();
    await selectRecipient();
    await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
    expect(
      await screen.findByRole("alert", {}, { timeout: 5000 }),
    ).toHaveTextContent("Không thể xác nhận thông báo đã được lưu.");
    expect(screen.queryByText("Đã tạo thông báo.")).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/notifications/create");
    expect(screen.getByRole("button", { name: "Gửi" })).toBeEnabled();
  });

  test("IT-NOTIF-02-09-PENDING: pending POST disables repeated send and persists exactly one notification", async () => {
    const gate = deferred();
    server.use(
      http.post("/api/Notification", async ({ request }) => {
        const body = (await request.json()) as NotificationDto;
        api.posts.push(body);
        await gate.promise;
        return HttpResponse.json(api.persist(body));
      }),
    );
    const view = mountNotification("/notifications/create");
    try {
      await fillNotification();
      await selectRecipient();
      const send = screen.getByRole("button", { name: "Gửi" });
      await userEvent.click(send);
      await waitFor(() => expect(api.posts).toHaveLength(1), { timeout: 5000 });
      expect(send).toBeDisabled();
      await userEvent.click(send);
      expect(api.posts).toHaveLength(1);
      await act(async () => {
        gate.resolve();
      });
      expect(await createdRow()).toBeInTheDocument();
      expect(api.posts).toHaveLength(1);
    } finally {
      try {
        await act(async () => {
          gate.resolve();
        });
        if (api.posts.length) await createdRow();
      } finally {
        view.unmount();
      }
    }
  });
});

describe("Notification – PUT edit persistence and guards", () => {
  async function changeEditTitle(title = "Thông báo đã sửa") {
    const input = await screen.findByRole(
      "textbox",
      { name: "Tiêu đề" },
      { timeout: 5000 },
    );
    await recipientRow();
    await userEvent.clear(input);
    await userEvent.paste(input, title);
  }

  test.each(["email", "notification"] as const)(
    "IT-NOTIF-03-12-PUT-%s: saves the complete payload and reopens persisted values through GET",
    async (channel) => {
      api = setupNotificationApi(
        [
          makeNotification(1, {
            channel: channel === "email" ? "notification" : "email",
          }),
        ],
        [makeRecipient(), makeRecipient(2)],
      );
      const { router } = mountNotification();
      await userEvent.click(
        within(await notificationRow()).getByRole("button", {
          name: /Chỉnh sửa thông báo/,
        }),
      );
      await changeEditTitle(" Thông báo đã sửa ");
      const program = screen.getByRole("textbox", { name: "Chương trình" });
      await userEvent.clear(program);
      await userEvent.paste(program, " CT_PUT ");
      await userEvent.click(
        screen.getByRole("radio", {
          name: channel === "email" ? "Email" : "Notification",
        }),
      );
      setContent("<p>Nội dung <strong>đã cập nhật</strong></p>");
      setSchedule("2099-07-22", "09", "35");
      expect(within(await recipientRow()).getByRole("checkbox")).toBeChecked();
      await selectRecipient("DN002");
      await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
      const row = await createdRow(/Thông báo đã sửa/);
      expect(router.state.location.pathname).toBe("/notifications");
      expect(
        await screen.findByRole("status", {}, { timeout: 5000 }),
      ).toHaveTextContent("Cập nhật thông báo thành công!");
      expect(api.puts).toEqual([
        {
          id: 1,
          body: {
            id: 1,
            title: "Thông báo đã sửa",
            programCode: "CT_PUT",
            channel,
            sendAt: new Date(2099, 6, 22, 9, 35).toISOString(),
            content: "<p>Nội dung <strong>đã cập nhật</strong></p>",
            recipientIds: ["DN001", "DN002"],
            creator: "Nguyễn Văn Kiểm Thử",
            createdAt: expect.any(String),
            status: "Pending",
          },
        },
      ]);
      expect(api.posts).toHaveLength(0);
      expect(api.notifications).toHaveLength(1);
      expect(within(row).getByRole("cell", { name: "2" })).toBeInTheDocument();
      const readsBeforeReopen = api.reads.length;
      await userEvent.click(
        within(row).getByRole("button", { name: /Chỉnh sửa thông báo/ }),
      );
      expect(
        await screen.findByRole(
          "textbox",
          { name: "Tiêu đề" },
          { timeout: 5000 },
        ),
      ).toHaveValue("Thông báo đã sửa");
      expect(api.reads.length).toBeGreaterThan(readsBeforeReopen);
      expect(screen.getByRole("textbox", { name: "Chương trình" })).toHaveValue(
        "CT_PUT",
      );
      expect(
        screen.getByRole("radio", {
          name: channel === "email" ? "Email" : "Notification",
        }),
      ).toBeChecked();
      expect(screen.getByPlaceholderText("Giờ")).toHaveValue(9);
      expect(screen.getByPlaceholderText("Phút")).toHaveValue(35);
      expect(screen.getByPlaceholderText("dd/mm/yyyy")).toHaveValue(
        "22/07/2099",
      );
      const editor = screen
        .getAllByRole("textbox")
        .find((element) => element.getAttribute("aria-multiline") === "true");
      expect(editor).toHaveTextContent("Nội dung đã cập nhật");
      expect(editor).toContainHTML("<strong>đã cập nhật</strong>");
      expect(within(await recipientRow()).getByRole("checkbox")).toBeChecked();
      expect(
        within(await recipientRow("DN002")).getByRole("checkbox"),
      ).toBeChecked();
      expect(api.puts).toHaveLength(1);
    },
  );

  test("IT-NOTIF-03-12-PUT-EMPTY: a successful 200 without a response schema reloads saved data", async () => {
    server.use(
      http.put("/api/Notification/:id", async ({ params, request }) => {
        const id = Number(params.id),
          body = (await request.json()) as NotificationDto;
        api.puts.push({ id, body });
        api.update(id, body);
        return new HttpResponse(null, { status: 200 });
      }),
    );
    const { router } = mountNotification("/notifications/1/edit");
    await changeEditTitle();
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(await createdRow(/Thông báo đã sửa/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/notifications");
    expect(api.puts).toHaveLength(1);
    expect(api.reads).toHaveLength(2);
  });

  test("IT-NOTIF-03-13-PUT-FALSE: explicit false keeps the edit form and stored data without success", async () => {
    const original = makeNotification();
    server.use(
      http.put("/api/Notification/:id", async ({ params, request }) => {
        api.puts.push({
          id: Number(params.id),
          body: (await request.json()) as NotificationDto,
        });
        return HttpResponse.json(false);
      }),
    );
    const { router } = mountNotification("/notifications/1/edit");
    await changeEditTitle();
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(
      await screen.findByRole("alert", {}, { timeout: 5000 }),
    ).toHaveTextContent(/không thể|thất bại/i);
    expect(router.state.location.pathname).toBe("/notifications/1/edit");
    expect(screen.getByRole("textbox", { name: "Tiêu đề" })).toHaveValue(
      "Thông báo đã sửa",
    );
    expect(within(await recipientRow()).getByRole("checkbox")).toBeChecked();
    expect(screen.getByRole("button", { name: "Lưu" })).toBeEnabled();
    expect(
      screen.queryByText("Cập nhật thông báo thành công!"),
    ).not.toBeInTheDocument();
    expect(api.notifications).toEqual([original]);
    expect(api.puts).toHaveLength(1);
    expect(api.reads).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Huỷ" }));
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Đồng ý",
      }),
    );
    expect(await notificationRow()).toBeInTheDocument();
    await userEvent.click(
      within(await notificationRow()).getByRole("button", {
        name: /Chỉnh sửa thông báo/,
      }),
    );
    expect(
      await screen.findByRole(
        "textbox",
        { name: "Tiêu đề" },
        { timeout: 5000 },
      ),
    ).toHaveValue(original.title);
    expect(api.puts).toHaveLength(1);
  });

  test("IT-NOTIF-03-13-PUT-RETRY: 500 preserves all edited values and retry sends the same payload", async () => {
    server.use(
      http.put("/api/Notification/:id", async ({ params, request }) => {
        const id = Number(params.id),
          body = (await request.json()) as NotificationDto;
        api.puts.push({ id, body });
        return api.puts.length === 1
          ? HttpResponse.json(
            { message: "Không thể cập nhật lúc này" },
            { status: 500 },
          )
          : HttpResponse.json(api.update(id, body));
      }),
    );
    const { router } = mountNotification("/notifications/1/edit");
    await changeEditTitle();
    setContent("<p>Nội dung giữ lại khi thử lại</p>");
    setSchedule("2099-07-23", "10", "45");
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(
      await screen.findByRole("alert", {}, { timeout: 5000 }),
    ).toHaveTextContent("Không thể cập nhật lúc này");
    expect(router.state.location.pathname).toBe("/notifications/1/edit");
    expect(screen.getByRole("textbox", { name: "Tiêu đề" })).toHaveValue(
      "Thông báo đã sửa",
    );
    expect(screen.getByRole("textbox", { name: "Chương trình" })).toHaveValue(
      "CT001",
    );
    expect(screen.getByRole("radio", { name: "Email" })).toBeChecked();
    expect(screen.getByPlaceholderText("Giờ")).toHaveValue(10);
    expect(screen.getByPlaceholderText("Phút")).toHaveValue(45);
    expect(screen.getByPlaceholderText("dd/mm/yyyy")).toHaveValue("23/07/2099");
    expect(
      screen.getByText("Nội dung giữ lại khi thử lại"),
    ).toBeInTheDocument();
    expect(within(await recipientRow()).getByRole("checkbox")).toBeChecked();
    expect(
      screen.queryByText("Cập nhật thông báo thành công!"),
    ).not.toBeInTheDocument();
    expect(api.notifications).toEqual([makeNotification()]);
    expect(screen.getByRole("button", { name: "Lưu" })).toBeEnabled();
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(await createdRow(/Thông báo đã sửa/)).toBeInTheDocument();
    expect(api.puts).toHaveLength(2);
    expect(api.puts[1]).toEqual({
      id: 1,
      body: { ...api.puts[0].body, createdAt: expect.any(String) },
    });
    expect(api.posts).toHaveLength(0);
  });

  test.each([
    ["explicit sent status", { status: "Sent" }],
    [
      "elapsed send time",
      { status: "Pending", sendAt: "2000-01-01T12:00:00.000Z" },
    ],
  ])(
    "IT-NOTIF-03-14-SENT-%s: direct edit cannot submit a sent notification",
    async (_reason, changes) => {
      api = setupNotificationApi([
        makeNotification(1, changes as Partial<NotificationDto>),
      ]);
      const { router } = mountNotification("/notifications/1/edit");
      expect(
        await screen.findByText(
          "Thông báo đã gửi không thể chỉnh sửa.",
          {},
          { timeout: 5000 },
        ),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Lưu" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("textbox", { name: "Tiêu đề" }),
      ).not.toBeInTheDocument();
      await userEvent.click(
        screen.getByRole("button", { name: "Xem chi tiết" }),
      );
      await recipientRow();
      const readonlyTitle = screen
        .getAllByRole("textbox")
        .find((element) => element.textContent === "Thông báo hội viên 1");
      expect(readonlyTitle).toHaveAttribute("aria-readonly", "true");
      expect(readonlyTitle).toHaveTextContent("Thông báo hội viên 1");
      expect(router.state.location.pathname).toBe("/notifications/1");
      expect(api.puts).toHaveLength(0);
      expect(api.posts).toHaveLength(0);
    },
  );

  test("IT-NOTIF-03-14-CANCEL: discards unsaved edits and reopens the original GET data", async () => {
    const { router } = mountNotification("/notifications/1/edit");
    await changeEditTitle();
    setContent("<p>Không lưu nội dung này</p>");
    await userEvent.click(screen.getByRole("button", { name: "Huỷ" }));
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Đồng ý",
      }),
    );
    expect(await notificationRow()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/notifications");
    expect(api.notifications).toEqual([makeNotification()]);
    expect(api.puts).toHaveLength(0);
    expect(api.posts).toHaveLength(0);
    await userEvent.click(
      within(await notificationRow()).getByRole("button", {
        name: /Chỉnh sửa thông báo/,
      }),
    );
    expect(
      await screen.findByRole(
        "textbox",
        { name: "Tiêu đề" },
        { timeout: 5000 },
      ),
    ).toHaveValue("Thông báo hội viên 1");
    expect(screen.getByText("Nội dung thông báo")).toBeInTheDocument();
    expect(
      screen.queryByText("Không lưu nội dung này"),
    ).not.toBeInTheDocument();
    expect(within(await recipientRow()).getByRole("checkbox")).toBeChecked();
    expect(api.puts).toHaveLength(0);
  });

  test("IT-NOTIF-03-14-VALIDATION: whitespace title blocks PUT and preserves the original notification", async () => {
    const { router } = mountNotification("/notifications/1/edit");
    await changeEditTitle("   ");
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    const title = screen.getByRole("textbox", { name: "Tiêu đề" });
    expect(title).toHaveValue("   ");
    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(title).toHaveAccessibleDescription(
      "Vui lòng nhập tiêu đề thông báo",
    );
    expect(router.state.location.pathname).toBe("/notifications/1/edit");
    expect(api.puts).toHaveLength(0);
    expect(api.posts).toHaveLength(0);
    expect(api.notifications).toEqual([makeNotification()]);
    expect(screen.getByRole("button", { name: "Lưu" })).toBeEnabled();
    expect(
      screen.queryByText("Cập nhật thông báo thành công!"),
    ).not.toBeInTheDocument();
  });

  test("IT-NOTIF-03-15-PUT-PENDING: repeated clicks and Enter cannot duplicate a pending update", async () => {
    const gate = deferred();
    server.use(
      http.put("/api/Notification/:id", async ({ params, request }) => {
        const id = Number(params.id),
          body = (await request.json()) as NotificationDto;
        api.puts.push({ id, body });
        await gate.promise;
        return HttpResponse.json(api.update(id, body));
      }),
    );
    const view = mountNotification("/notifications/1/edit");
    try {
      await changeEditTitle();
      const save = screen.getByRole("button", { name: "Lưu" });
      await userEvent.click(save);
      await waitFor(() => expect(api.puts).toHaveLength(1), { timeout: 5000 });
      expect(save).toBeDisabled();
      await userEvent.click(save);
      await userEvent.type(
        screen.getByRole("textbox", { name: "Tiêu đề" }),
        "{enter}",
      );
      expect(api.puts).toHaveLength(1);
      expect(view.router.state.location.pathname).toBe("/notifications/1/edit");
      expect(api.notifications).toEqual([makeNotification()]);
      expect(
        screen.queryByText("Cập nhật thông báo thành công!"),
      ).not.toBeInTheDocument();
      await act(async () => {
        gate.resolve();
      });
      expect(await createdRow(/Thông báo đã sửa/)).toBeInTheDocument();
      expect(api.puts).toHaveLength(1);
      expect(api.posts).toHaveLength(0);
    } finally {
      try {
        await act(async () => {
          gate.resolve();
        });
        if (api.puts.length) await createdRow(/Thông báo đã sửa/);
      } finally {
        view.unmount();
      }
    }
  });
});

describe("Notification – detail and delete", () => {
  test("IT-NOTIF-02-10-DETAIL: joins loginCode recipients, preserves unknown IDs, sanitizes HTML and closes to list", async () => {
    api = setupNotificationApi([
      makeNotification(1, {
        status: "Sent",
        recipientIds: ["DN001", "UNKNOWN"],
        content:
          '<p><strong onclick="alert(1)">Nội dung an toàn</strong><script>hiddenScriptMarker</script></p>',
      }),
    ]);
    const { router } = mountNotification("/notifications/1");
    await recipientRow();
    const readonlyTitle = screen
      .getAllByRole("textbox")
      .find((element) => element.textContent === "Thông báo hội viên 1");
    expect(readonlyTitle).toHaveAttribute("aria-readonly", "true");
    expect(readonlyTitle).toHaveTextContent("Thông báo hội viên 1");
    expect(
      within(await recipientRow()).getByText("member1@example.test"),
    ).toBeInTheDocument();
    expect(
      within(await recipientRow("UNKNOWN")).getByText(
        "Chưa có thông tin khách hàng",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Nội dung an toàn")).not.toHaveAttribute("onclick");
    expect(screen.queryByText("hiddenScriptMarker")).not.toBeInTheDocument();
    expect(api.reads.map((url) => url.pathname)).toEqual([
      "/api/Notification/1",
    ]);
    expect(decodeURIComponent(api.searches[0].pathname)).toBe(
      `/api/Search/0/${wildcard}/${wildcard}/${wildcard}/${wildcard}/1/100`,
    );
    expect(api.counts).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Đóng" }));
    expect(
      await screen.findByRole(
        "heading",
        { name: "Danh sách thông báo" },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/notifications");
  });

  test("IT-NOTIF-02-10-MISSING: missing notification renders not-found and offers return without borrowing another record", async () => {
    const { router } = mountNotification("/notifications/999");
    expect(
      await screen.findByRole("alert", {}, { timeout: 5000 }),
    ).toHaveTextContent("Không tìm thấy thông báo.");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(await notificationRow()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/notifications");
  });

  test("IT-NOTIF-02-11-DELETE: cancel sends nothing; confirming deletes the numeric ID and reloads the list", async () => {
    mountNotification();
    let dialog = await openDelete();
    await userEvent.click(within(dialog).getByRole("button", { name: "Hủy" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.deletes).toHaveLength(0);
    expect(await notificationRow()).toBeInTheDocument();
    dialog = await openDelete();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Đồng ý" }),
    );
    expect(
      await within(table()).findByText(
        "Không có dữ liệu phù hợp",
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(api.deletes).toEqual([1]);
    expect(api.reads).toHaveLength(2);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Đã xóa thông báo.");
  });

  test.each(["false", "http"])(
    "IT-NOTIF-02-11-DELETE-%s: failed deletion keeps its row and confirmation without success toast",
    async (failure) => {
      server.use(
        http.delete("/api/Notification/:id", ({ params }) => {
          api.deletes.push(Number(params.id));
          return failure === "false"
            ? HttpResponse.json(false)
            : HttpResponse.json(
              { message: "Không thể xóa bản ghi này" },
              { status: 500 },
            );
        }),
      );
      mountNotification();
      const dialog = await openDelete();
      await userEvent.click(
        within(dialog).getByRole("button", { name: "Đồng ý" }),
      );
      expect(
        await screen.findByRole("status", {}, { timeout: 5000 }),
      ).toHaveTextContent(/Không thể xóa|thất bại/);
      expect(await notificationRow()).toBeInTheDocument();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.queryByText("Đã xóa thông báo.")).not.toBeInTheDocument();
      expect(api.reads).toHaveLength(1);
      expect(api.deletes).toEqual([1]);
    },
  );

  // Regression: Notification currently omits loading={deleting} on ConfirmModal.
  test("IT-NOTIF-02-11-DELETE-PENDING: pending deletion locks confirmation and cancellation, including Escape", async () => {
    const gate = deferred();
    server.use(
      http.delete("/api/Notification/:id", async ({ params }) => {
        api.deletes.push(Number(params.id));
        await gate.promise;
        api.notifications.splice(0, 1);
        return HttpResponse.json(true);
      }),
    );
    const view = mountNotification();
    try {
      const dialog = await openDelete();
      await userEvent.click(
        within(dialog).getByRole("button", { name: "Đồng ý" }),
      );
      await waitFor(() => expect(api.deletes).toEqual([1]), { timeout: 5000 });
      expect(
        within(dialog).getByRole("button", { name: "Đồng ý" }),
      ).toBeDisabled();
      expect(
        within(dialog).getByRole("button", { name: "Hủy" }),
      ).toBeDisabled();
      fireEvent.keyDown(dialog, { key: "Escape" });
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    } finally {
      try {
        await act(async () => {
          gate.resolve();
        });
        if (api.deletes.length)
          await within(table()).findByText(
            "Không có dữ liệu phù hợp",
            {},
            { timeout: 5000 },
          );
      } finally {
        view.unmount();
      }
    }
  });

  test("IT-NOTIF-02-12-DELIVERY-ONLY: chi tiết thông báo ẩn cột Xác nhận tham gia, chỉ hiển thị người nhận và trạng thái gửi", async () => {
    api = setupNotificationApi(
      [
        makeNotification(1, {
          status: "Sent",
          recipientIds: ["DN001", "DN002", "DN003", "DN004"],
        }),
      ],
      [
        makeRecipient(1),
        makeRecipient(2),
        makeRecipient(3),
        makeRecipient(4),
      ],
      {
        1: [
          {
            id: 101,
            notificationId: 1,
            recipientCode: "dn001",
            recipientName: "Doanh nghiệp 1",
            email: "member1@example.test",
            status: "Sent",
            participationStatus: "Confirmed",
          },
          {
            id: 102,
            notificationId: 1,
            recipientCode: "DN002",
            recipientName: "Doanh nghiệp 2",
            email: "member2@example.test",
            status: "Pending",
            participationStatus: "Unconfirmed",
          },
          {
            id: 103,
            notificationId: 1,
            recipientCode: "DN003",
            recipientName: "Doanh nghiệp 3",
            email: "member3@example.test",
            status: "Failed",
            errorMessage: "SMTP error",
            participationStatus: "Declined",
          },
          {
            id: 104,
            notificationId: 1,
            recipientCode: "DN004",
            recipientName: "Doanh nghiệp 4",
            email: "member4@example.test",
            status: "SkippedDuplicate",
            emailStatus: "SkippedDuplicate",
            participationStatus: "Unconfirmed",
          } as NotificationRecipientLog,
        ],
      },
    );

    const view = mountNotification("/notifications/1");
    try {
      await screen.findByText("Lịch sử gửi Email (4 người nhận)", {}, { timeout: 5000 });
      const [recipientTable, logsTable] = screen.getAllByRole("table");

      expect(
        within(recipientTable).queryByRole("columnheader", {
          name: "Xác nhận tham gia",
        }),
      ).not.toBeInTheDocument();
      expect(
        within(recipientTable).getByRole("columnheader", {
          name: "Trạng thái gửi",
        }),
      ).toBeInTheDocument();
      expect(within(recipientTable).queryByText("Tham gia")).not.toBeInTheDocument();
      expect(within(recipientTable).queryByText("Không tham gia")).not.toBeInTheDocument();
      expect(within(recipientTable).queryByText("Chưa xác nhận")).not.toBeInTheDocument();

      const getRowByCode = (code: string) => {
        const row = within(recipientTable)
          .getAllByRole("row")
          .find((item) => within(item).queryByText(code, { exact: true }));
        if (!row) throw new Error(`Không tìm thấy hàng ${code}`);
        return row;
      };
      expect(within(getRowByCode("DN001")).getByText("Đã gửi")).toBeInTheDocument();
      expect(within(getRowByCode("DN002")).getByText("Chờ gửi")).toBeInTheDocument();
      expect(within(getRowByCode("DN003")).getByText("Lỗi")).toBeInTheDocument();
      expect(within(getRowByCode("DN004")).getByText("Trùng email")).toBeInTheDocument();

      expect(within(logsTable).getByText("Đã gửi")).toBeInTheDocument();
      expect(within(logsTable).getByText("Chờ gửi")).toBeInTheDocument();
      expect(within(logsTable).getByText("Thất bại")).toBeInTheDocument();
      expect(within(logsTable).getByText("Bỏ qua (trùng)")).toBeInTheDocument();
    } finally {
      view.unmount();
    }
  });

  test("IT-NOTIF-02-13-RECIPIENT-DETAILS: renders directly from recipientDetails with Đã xóa badge and SkippedDuplicate note/tooltip", async () => {
    api = setupNotificationApi(
      [
        makeNotification(1, {
          status: "Sent",
          recipientIds: ["CN275", "BCH_CN275"],
          recipientDetails: [
            {
              memberCode: "CN275",
              memberName: "Nguyễn Văn Đã Xóa",
              email: "dup@example.test",
              memberTypeLabel: "Khách hàng cá nhân",
              participationStatus: "Confirmed",
              isDeleted: true,
              emailStatus: "Sent",
              emailErrorMessage: null,
            },
            {
              memberCode: "BCH_CN275",
              memberName: "Nguyễn Văn Đã Xóa (BCH)",
              email: "dup@example.test",
              memberTypeLabel: "Ban chấp hành",
              participationStatus: "Unconfirmed",
              isDeleted: true,
              emailStatus: "SkippedDuplicate",
              emailErrorMessage:
                "Trùng email với CN275 (dup@example.test) nên bỏ qua.",
            },
          ],
        }),
      ],
      [],
      {
        1: [
          {
            id: 201,
            notificationId: 1,
            recipientCode: "CN275",
            recipientName: "Nguyễn Văn Đã Xóa",
            email: "dup@example.test",
            status: "Sent",
            participationStatus: "Confirmed",
            isDeleted: true,
          } as NotificationRecipientLog,
          {
            id: 202,
            notificationId: 1,
            recipientCode: "BCH_CN275",
            recipientName: "Nguyễn Văn Đã Xóa (BCH)",
            email: "dup@example.test",
            status: "SkippedDuplicate",
            emailStatus: "SkippedDuplicate",
            emailErrorMessage:
              "Trùng email với CN275 (dup@example.test) nên bỏ qua.",
            participationStatus: "Unconfirmed",
            isDeleted: true,
          } as NotificationRecipientLog,
        ],
      },
    );

    const view = mountNotification("/notifications/1");
    try {
      await screen.findAllByText("Nguyễn Văn Đã Xóa", {}, { timeout: 5000 });
      const [recipientTable, logsTable] = screen.getAllByRole("table");

      const getRowByCode = (tbl: HTMLElement, code: string) => {
        const row = within(tbl)
          .getAllByRole("row")
          .find((item) => within(item).queryByText(code, { exact: true }));
        if (!row) throw new Error(`Không tìm thấy hàng ${code}`);
        return row;
      };

      const cnRow = getRowByCode(recipientTable, "CN275");
      expect(within(cnRow).getByText("Nguyễn Văn Đã Xóa")).toBeInTheDocument();
      expect(within(cnRow).getByText("Đã xóa")).toBeInTheDocument();
      expect(within(cnRow).getByText("Khách hàng cá nhân")).toBeInTheDocument();
      expect(within(cnRow).getByText("Đã gửi")).toBeInTheDocument();
      expect(within(cnRow).queryByText("Tham gia")).not.toBeInTheDocument();

      const bchRow = getRowByCode(recipientTable, "BCH_CN275");
      expect(
        within(bchRow).getByText("Nguyễn Văn Đã Xóa (BCH)"),
      ).toBeInTheDocument();
      expect(within(bchRow).getByText("Đã xóa")).toBeInTheDocument();
      expect(within(bchRow).getByText("Ban chấp hành")).toBeInTheDocument();
      expect(within(bchRow).getByText("Trùng email")).toBeInTheDocument();
      expect(within(bchRow).queryByText("Chưa xác nhận")).not.toBeInTheDocument();
      const duplicateNote = within(bchRow).getByText(
        "Trùng email với CN275 (dup@example.test) nên bỏ qua.",
      );
      expect(duplicateNote).toHaveAttribute(
        "title",
        "Trùng email với CN275 (dup@example.test) nên bỏ qua.",
      );

      expect(within(logsTable).getByText("Bỏ qua (trùng)")).toBeInTheDocument();
      expect(api.searches).toHaveLength(0);
    } finally {
      view.unmount();
    }
  });

  test("IT-NOTIF-02-14-LOCKED-ACTIONS: chỉ Pending (Chờ gửi) mới hiện Sửa/Xóa; Sending/Sent/PartialFailed/Failed ẩn cả Sửa và Xóa", async () => {
    api = setupNotificationApi([
      makeNotification(1, { status: "Pending" }),
      makeNotification(2, { status: "Sending" }),
      makeNotification(3, { status: "Sent" }),
      makeNotification(4, { status: "PartialFailed" }),
      makeNotification(5, { status: "Failed" }),
    ]);

    const view = mountNotification();
    try {
      const pendingRow = await notificationRow(1);
      expect(
        within(pendingRow).getByRole("button", { name: /Chỉnh sửa thông báo/ }),
      ).toBeEnabled();
      expect(
        within(pendingRow).getByRole("button", { name: /Xóa thông báo/ }),
      ).toBeEnabled();
      expect(
        within(pendingRow).queryByRole("button", { name: /Chi tiết thông báo/ }),
      ).not.toBeInTheDocument();

      for (const id of [2, 3, 4, 5]) {
        const lockedRow = await notificationRow(id);
        expect(
          within(lockedRow).queryByRole("button", { name: /Chỉnh sửa thông báo/ }),
        ).not.toBeInTheDocument();
        expect(
          within(lockedRow).queryByRole("button", { name: /Xóa thông báo/ }),
        ).not.toBeInTheDocument();
        expect(
          within(lockedRow).getByRole("button", { name: /Chi tiết thông báo/ }),
        ).toBeEnabled();
      }
    } finally {
      view.unmount();
    }
  });

  test.each([
    { status: "Sending", expected: "Thông báo đang gửi không thể chỉnh sửa." },
    { status: "PartialFailed", expected: "Thông báo đã gửi không thể chỉnh sửa." },
    { status: "Failed", expected: "Thông báo đã gửi không thể chỉnh sửa." },
  ])(
    "IT-NOTIF-03-14-LOCKED-$status: truy cập trực tiếp màn Sửa bị chặn cho trạng thái $status",
    async ({ status, expected }) => {
      api = setupNotificationApi([makeNotification(1, { status })]);
      const view = mountNotification("/notifications/1/edit");
      try {
        expect(
          await screen.findByText(expected, {}, { timeout: 5000 }),
        ).toBeInTheDocument();
        expect(
          screen.queryByRole("button", { name: "Lưu" }),
        ).not.toBeInTheDocument();
      } finally {
        view.unmount();
      }
    },
  );

  test.each([400, 404])(
    "IT-NOTIF-03-16-PUT-ERR-%s: hiển thị message từ BE khi PUT trả lỗi %s",
    async (status) => {
      const beMessage =
        status === 400
          ? "Thông báo đã chuyển sang trạng thái Đang gửi, không thể sửa."
          : "Thông báo không tồn tại trong hệ thống.";
      server.use(
        http.put("/api/Notification/:id", () =>
          HttpResponse.json({ message: beMessage }, { status }),
        ),
      );
      const view = mountNotification("/notifications/1/edit");
      try {
        const titleInput = await screen.findByRole(
          "textbox",
          { name: "Tiêu đề" },
          { timeout: 5000 },
        );
        await userEvent.clear(titleInput);
        await userEvent.type(titleInput, "Tiêu đề sửa khi BE vừa gửi");
        await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
        expect(
          await screen.findByRole("alert", {}, { timeout: 5000 }),
        ).toHaveTextContent(beMessage);
      } finally {
        view.unmount();
      }
    },
  );

  test.each([400, 404])(
    "IT-NOTIF-02-15-DELETE-ERR-%s: hiển thị message từ BE khi DELETE trả lỗi %s và làm mới danh sách",
    async (status) => {
      const beMessage =
        status === 400
          ? "Thông báo đã hoặc đang gửi, không thể xóa."
          : "Thông báo không còn tồn tại.";
      server.use(
        http.delete("/api/Notification/:id", () =>
          HttpResponse.json({ message: beMessage }, { status }),
        ),
      );
      const view = mountNotification();
      try {
        const dialog = await openDelete();
        await userEvent.click(
          within(dialog).getByRole("button", { name: "Đồng ý" }),
        );
        expect(
          await screen.findByRole("status", {}, { timeout: 5000 }),
        ).toHaveTextContent(beMessage);
        await waitFor(() =>
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
        );
      } finally {
        view.unmount();
      }
    },
  );

  test("IT-NOTIF-02-16-EXTRA-EMAILS: mục Khác cho phép nhập và thêm nhiều email ngoài gửi kèm POST", async () => {
    const view = mountNotification("/notifications/create");
    try {
      await fillNotification("Thông báo có email ngoài");
      expect(screen.getByText("Khác")).toBeInTheDocument();

      const firstEmailInput = screen.getByPlaceholderText("Nhập email");
      await userEvent.type(firstEmailInput, "external1@example.test");
      expect(
        screen.queryByRole("button", { name: /Xóa email ngoài/ }),
      ).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole("button", { name: /Thêm email/ }));
      expect(
        screen.getAllByRole("button", { name: /Xóa email ngoài/ }),
      ).toHaveLength(1);

      let emailInputs = screen.getAllByPlaceholderText("Nhập email");
      expect(emailInputs).toHaveLength(2);
      await userEvent.type(emailInputs[1], "external2@example.test");

      await userEvent.click(screen.getByRole("button", { name: /Thêm email/ }));
      emailInputs = screen.getAllByPlaceholderText("Nhập email");
      expect(emailInputs).toHaveLength(3);
      await userEvent.type(emailInputs[2], "external3@example.test");
      const removeButtons = screen.getAllByRole("button", {
        name: /Xóa email ngoài/,
      });
      expect(removeButtons).toHaveLength(2);
      await userEvent.click(removeButtons[1]);
      expect(screen.getAllByPlaceholderText("Nhập email")).toHaveLength(2);

      await userEvent.click(screen.getByRole("button", { name: "Gửi" }));
      expect(
        await createdRow(/Thông báo có email ngoài/),
      ).toBeInTheDocument();
      expect(api.posts[0]).toMatchObject({
        title: "Thông báo có email ngoài",
        recipientIds: [],
        externalEmails: ["external1@example.test", "external2@example.test"],
      });
    } finally {
      view.unmount();
    }
  });
});
