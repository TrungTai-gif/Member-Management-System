import { waitForMatchedRequests } from "./environment.cjs";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { activityRoutes } from "../../../routers/activityRoutes";
import { server } from "../../../mocks/server";
import {
  mountMainLayoutRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";
import type { Event as EventDto } from "../../../services/generated";
import type { SearchMemberDto } from "../../../services/apiMeeting";
import type { CurrentUser } from "../../../types/auth";

setupMswServer();
// Các luồng nhiều màn hình chạy thật Router + fetch trong JSDOM, không dùng service mock.
jest.setTimeout(60000);

const activityUser: CurrentUser = {
  fullName: "Người tổ chức MBA125",
  username: "activity@example.test",
  permisions: ["7.1", "7.2", "7.3", "7.4"],
};
const listPath = "/api/Event/events/:from/:to/:page/:size";
const countPath = "/api/Event/count/:from/:to";
const searchPath =
  "/api/Search/:type/:field/:market/:target/:size/:page/:pageSize";
const futureStart = "2090-01-15T03:00:00.000Z";
const futureEnd = "2090-01-15T05:00:00.000Z";
const makeEvent = (id = 1, extra: Partial<EventDto> = {}): EventDto => ({
  eventId: id,
  eventTitle: `Hoạt động tích hợp ${id}`,
  eventStart: futureStart,
  eventEnd: futureEnd,
  eventOrganizer: "Ban tổ chức gốc",
  eventLocation: "Hội trường HCA",
  eventAbstraction: `Nội dung riêng ${id}`,
  eventOptions: ["committee"],
  joinEvents: [],
  ...extra,
});
const makeMember = (
  index: number,
  memberType = "Enterprise",
): SearchMemberDto => ({
  loginCode: `KH${index}`,
  memberName: `Khách mời ${index}`,
  email: `guest${index}@example.test`,
  memberType,
  field: "IT",
  market: "VN",
  targetCustomers: "SME",
  size: "20",
});
const makeParticipantEvent = (id = 1, upcoming = false) =>
  makeEvent(id, {
    eventStart: upcoming ? futureStart : "2000-01-01T03:00:00.000Z",
    eventEnd: upcoming ? futureEnd : "2000-01-01T05:00:00.000Z",
    joinEvents: Array.from({ length: 9 }, (_, index) => ({
      eventId: id,
      memberCode: index === 0 ? " kh1 " : `KH${index + 1}`,
      registerDate: index < 6 ? "1999-12-31T03:00:00.000Z" : null,
    })),
  });
const deferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
};

// Fresh storage per case; default MSW module arrays are never mutated.
const setupActivityApi = (
  initial = [makeEvent()],
  members: SearchMemberDto[] = [],
) => {
  const records: EventDto[] = JSON.parse(JSON.stringify(initial));
  const reads: URL[] = [],
    counts: URL[] = [],
    searches: URL[] = [],
    detailReads: number[] = [];
  const posts: EventDto[] = [],
    puts: Array<{ id: number; body: EventDto }> = [],
    deletes: number[] = [],
    uploads: Array<{ id: number; files: string[] }> = [],
    downloads: Array<{ id: number; fileName: string }> = [],
    fileDeletes: Array<{ id: number; fileName: string }> = [],
    invitations: Array<{
      id: number;
      externalEmails?: string[] | null;
      publicBaseUrl?: string | null;
    }> = [],
    qrScans: Array<{ id: number; qrToken: string }> = [];
  const filtered = (request: Request, from: string, to: string) => {
    const keyword =
      new URL(request.url).searchParams.get("searchText") || "___@_@___";
    const dateKey = (value: string) => {
      const date = new Date(value);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
        2,
        "0",
      )}-${String(date.getDate()).padStart(2, "0")}`;
    };
    return records.filter(
      (item) =>
        dateKey(item.eventEnd || item.eventStart || "") >= from &&
        dateKey(item.eventStart || item.eventEnd || "") <= to &&
        (keyword === "___@_@___" ||
          [item.eventTitle, item.eventLocation, item.eventOrganizer].some(
            (value) =>
              value?.toLocaleLowerCase().includes(keyword.toLocaleLowerCase()),
          )),
    );
  };
  server.use(
    http.get(listPath, ({ request, params }) => {
      reads.push(new URL(request.url));
      const result = filtered(request, String(params.from), String(params.to));
      const page = Number(params.page),
        size = Number(params.size);
      return HttpResponse.json(result.slice((page - 1) * size, page * size));
    }),
    http.get(countPath, ({ request, params }) => {
      counts.push(new URL(request.url));
      return HttpResponse.json({
        count: filtered(request, String(params.from), String(params.to)).length,
      });
    }),
    http.get(searchPath, ({ request }) => {
      searches.push(new URL(request.url));
      return HttpResponse.json(members);
    }),
    http.get("/api/Event/:id", ({ params }) => {
      const id = Number(params.id);
      detailReads.push(id);
      const found = records.find((item) => item.eventId === id);
      if (!found) {
        return HttpResponse.json(
          { message: "Hoạt động không tồn tại" },
          { status: 404 },
        );
      }
      return HttpResponse.json(found);
    }),
    http.post("/api/Event/:eventId/files", async ({ params, request }) => {
      const id = Number(params.eventId);
      const formData = await request.formData();
      const files: string[] = [];
      formData.forEach((value) => {
        if (
          typeof value === "object" &&
          value !== null &&
          "name" in value &&
          typeof (value as File).name === "string" &&
          (value as File).name
        ) {
          files.push((value as File).name);
        }
      });
      uploads.push({ id, files });
      const found = records.find((item) => item.eventId === id);
      if (found) {
        found.fileNames = Array.from(
          new Set([...(found.fileNames ?? []), ...files]),
        );
      }
      return HttpResponse.json(found?.fileNames ?? files, { status: 200 });
    }),
    http.get("/api/Event/download/:eventId/:fileName", ({ params }) => {
      const id = Number(params.eventId);
      const fileName = decodeURIComponent(String(params.fileName ?? ""));
      downloads.push({ id, fileName });
      const found = records.find((item) => item.eventId === id);
      if (!found || !found.fileNames?.includes(fileName)) {
        return new HttpResponse("Not found", { status: 404 });
      }
      return new HttpResponse(new Blob([`file:${fileName}`]), {
        status: 200,
        headers: { "Content-Type": "application/octet-stream" },
      });
    }),
    http.delete("/api/Event/:eventId/files/:fileName", ({ params }) => {
      const id = Number(params.eventId);
      const fileName = decodeURIComponent(String(params.fileName ?? ""));
      fileDeletes.push({ id, fileName });
      const found = records.find((item) => item.eventId === id);
      if (found) {
        found.fileNames = (found.fileNames ?? []).filter(
          (name) => name !== fileName,
        );
      }
      return HttpResponse.json(found?.fileNames ?? []);
    }),
    http.post("/api/Event", async ({ request }) => {
      const body = (await request.json()) as EventDto;
      posts.push(body);
      const saved = {
        ...body,
        eventId: Math.max(0, ...records.map((item) => item.eventId || 0)) + 1,
        fileNames: body.fileNames ?? [],
      };
      records.unshift(saved);
      return HttpResponse.json(saved, { status: 201 });
    }),
    http.put("/api/Event/:id", async ({ request, params }) => {
      const id = Number(params.id),
        body = (await request.json()) as EventDto;
      puts.push({ id, body });
      const index = records.findIndex((item) => item.eventId === id);
      if (index < 0)
        return HttpResponse.json(
          { message: "Hoạt động không tồn tại" },
          { status: 404 },
        );
      records[index] = { ...records[index], ...body };
      return HttpResponse.json(records[index]);
    }),
    http.delete("/api/Event/:id", ({ params }) => {
      const id = Number(params.id);
      deletes.push(id);
      const index = records.findIndex((item) => item.eventId === id);
      if (index < 0) return HttpResponse.json(false);
      records.splice(index, 1);
      return HttpResponse.json(true);
    }),
    http.post(
      "/api/Event/:eventId/send-invitations",
      async ({ params, request }) => {
        const id = Number(params.eventId);
        const body = (await request.json()) as {
          externalEmails?: string[];
          publicBaseUrl?: string;
        };
        invitations.push({
          id,
          externalEmails: body.externalEmails ?? [],
          publicBaseUrl: body.publicBaseUrl ?? null,
        });
        const count = body.externalEmails?.length ?? 0;
        return HttpResponse.json({
          targetId: id,
          targetType: "Event",
          totalTargeted: count,
          sentCount: count,
          skippedOrFailedCount: 0,
        });
      },
    ),
    http.post("/api/Event/:eventId/check-in-qr", async ({ params, request }) => {
      const id = Number(params.eventId);
      const body = (await request.json()) as { qrToken?: string };
      const qrToken = String(body.qrToken || "").trim();
      qrScans.push({ id, qrToken });
      if (qrToken === "BAD_400") {
        return HttpResponse.json(
          { message: "Mã QR không hợp lệ hoặc đã hết hạn." },
          { status: 400 },
        );
      }
      if (qrToken === "FORBIDDEN_403") {
        return HttpResponse.json(
          { message: "Bạn không có quyền điểm danh sự kiện này." },
          { status: 403 },
        );
      }
      if (qrToken === "DUP_TOKEN") {
        return HttpResponse.json({
          success: true,
          alreadyCheckedIn: true,
          eventId: id,
          participantName: "Công ty Đã Check-in",
          memberTypeLabel: "Khách hàng doanh nghiệp",
          checkedInAt: "2026-06-15T08:15:00.000Z",
          checkedInBy: "BCH01",
          message: "Hội viên đã điểm danh lúc 08:15 trước đó.",
        });
      }
      return HttpResponse.json({
        success: true,
        alreadyCheckedIn: false,
        eventId: id,
        participantName: "Nguyễn Văn An",
        memberTypeLabel: "Khách hàng doanh nghiệp",
        checkedInAt: "2026-06-15T08:30:00.000Z",
        checkedInBy: "Trần Quản Trị",
        message: "Điểm danh thành công.",
      });
    }),
  );
  return {
    records,
    reads,
    detailReads,
    counts,
    searches,
    posts,
    puts,
    deletes,
    uploads,
    downloads,
    fileDeletes,
    invitations,
    qrScans,
  };
};
let api: ReturnType<typeof setupActivityApi>;
beforeEach(() => {
  api = setupActivityApi();
});
const mountActivity = (path = "/activities", user = activityUser) =>
  mountMainLayoutRoutes(activityRoutes, [path], user);
const findRow = async (name: string | RegExp = "Hoạt động tích hợp 1") =>
  within(await screen.findByRole("table", {}, { timeout: 5000 })).findByRole(
    "row",
    { name: typeof name === "string" ? new RegExp(name) : name },
    { timeout: 5000 },
  );
const paste = async (element: HTMLElement, text: string) => {
  await userEvent.click(element);
  await userEvent.clear(element);
  await userEvent.paste(element, text);
};
const chooseAudience = async (label = "Ban chấp hành") => {
  const trigger = screen.getByRole("button", { name: "Chọn đối tượng" });
  await userEvent.click(trigger);
  await userEvent.click(
    within(screen.getByRole("group", { name: "Chọn đối tượng" })).getByRole(
      "checkbox",
      { name: label },
    ),
  );
  await userEvent.click(screen.getByRole("heading", { level: 1 }));
};
const fillCreate = async (name = "Hoạt động vừa tạo") => {
  await screen.findByRole(
    "heading",
    { name: "Thêm hoạt động", level: 1 },
    { timeout: 5000 },
  );
  await paste(screen.getByRole("textbox", { name: /^Tên hoạt động/ }), name);
  fireEvent.change(screen.getByLabelText(/^Thời gian bắt đầu/), {
    target: { value: "2090-01-15T10:00" },
  });
  fireEvent.change(screen.getByLabelText(/^Thời gian kết thúc/), {
    target: { value: "2090-01-15T12:00" },
  });
  await paste(
    screen.getByRole("textbox", { name: /^Địa điểm/ }),
    "Hội trường HCA",
  );
  await chooseAudience();
};
const openDelete = async (name = "Hoạt động tích hợp 1") => {
  await userEvent.click(
    within(await findRow(name)).getByRole("button", { name: `Xóa ${name}` }),
  );
  return screen.findByRole(
    "dialog",
    { name: `Bạn có muốn xóa ${name}?` },
    { timeout: 5000 },
  );
};

describe("IT-ACT-01 – list, request contracts and access", () => {
  test("LOAD: maps the real Event DTO, status gates and parallel list/count contracts", async () => {
    api = setupActivityApi([
      makeEvent(),
      makeEvent(2, { eventStart: "2000-01-01T00:00:00Z" }),
      makeEvent(3, {
        eventStart: "2000-01-01T00:00:00Z",
        eventEnd: "2000-01-02T00:00:00Z",
      }),
    ]);
    mountActivity();
    const row = await findRow();
    expect(within(row).getByText("Nội dung riêng 1")).toBeInTheDocument();
    expect(within(row).getByText("Chưa diễn ra")).toBeInTheDocument();
    expect(
      within(row).getByRole("link", { name: "Cập nhật Hoạt động tích hợp 1" }),
    ).toHaveAttribute("href", "/activities/1/edit");
    const ongoing = await findRow("Hoạt động tích hợp 2"),
      ended = await findRow("Hoạt động tích hợp 3");
    expect(within(ongoing).getByText("Đang diễn ra")).toBeInTheDocument();
    expect(within(ended).getByText("Đã kết thúc")).toBeInTheDocument();
    expect(
      within(ongoing).queryByRole("button", { name: /Xóa/ }),
    ).not.toBeInTheDocument();
    expect(
      within(ended).queryByRole("link", { name: /Cập nhật/ }),
    ).not.toBeInTheDocument();
    expect(api.reads.map((url) => url.pathname)).toEqual([
      "/api/Event/events/1900-01-01/2999-12-31/1/6",
    ]);
    expect(api.counts.map((url) => url.pathname)).toEqual([
      "/api/Event/count/1900-01-01/2999-12-31",
    ]);
    expect(api.reads[0].searchParams.get("searchText")).toBe("___@_@___");
    expect(api.counts[0].searchParams.get("searchText")).toBe("___@_@___");
  });
  test("EMPTY: an empty result hides pagination without an error toast", async () => {
    api = setupActivityApi([]);
    mountActivity();
    expect(
      await within(
        await screen.findByRole("table", {}, { timeout: 5000 }),
      ).findByText("Không có dữ liệu phù hợp", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Phân trang" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
  test("LIST-ERROR: a matched HTTP 500 replaces rows with error state and a real toast", async () => {
    server.use(
      http.get(listPath, () =>
        HttpResponse.json({ message: "Danh sách tạm ngưng" }, { status: 500 }),
      ),
    );
    mountActivity();
    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Danh sách tạm ngưng");
    expect(
      await within(screen.getByRole("table")).findByText(
        "Không thể tải dữ liệu",
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).queryByText("Hoạt động tích hợp 1"),
    ).not.toBeInTheDocument();
  });
  test("COUNT-SHAPE: an invalid count cannot present a successful partial list", async () => {
    server.use(http.get(countPath, () => HttpResponse.json({ count: "7" })));
    mountActivity();
    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Số lượng hoạt động không hợp lệ");
    expect(
      within(screen.getByRole("table")).getByText("Không thể tải dữ liệu"),
    ).toBeInTheDocument();
  });
  test("SEARCH: debounces, trims and encodes the keyword and resets page 2", async () => {
    api = setupActivityApi(
      Array.from({ length: 7 }, (_, index) =>
        makeEvent(
          index + 1,
          index === 6 ? { eventTitle: "Kết nối Việt & An" } : {},
        ),
      ),
    );
    mountActivity();
    await findRow();
    await userEvent.click(screen.getByRole("button", { name: "Trang sau" }));
    await findRow("Kết nối Việt & An");
    await paste(screen.getByPlaceholderText("Từ khóa"), "  Việt & An  ");
    await waitFor(
      () =>
        expect(
          api.reads[api.reads.length - 1].searchParams.get("searchText"),
        ).toBe("Việt & An"),
      { timeout: 5000 },
    );
    const row = await findRow("Kết nối Việt & An");
    expect(within(row).getByRole("cell", { name: "1" })).toBeInTheDocument();
    expect(api.reads[api.reads.length - 1].pathname).toMatch(/\/1\/6$/);
    expect(
      api.counts[api.counts.length - 1].searchParams.get("searchText"),
    ).toBe("Việt & An");
    expect(
      api.reads.filter(
        (url) => url.searchParams.get("searchText") === "Việt & An",
      ),
    ).toHaveLength(1);
  });
  test("PERIOD: a date interval filters overlapping events and reaches both endpoints", async () => {
    api = setupActivityApi([
      makeEvent(),
      makeEvent(2, {
        eventStart: "2090-02-01T03:00:00Z",
        eventEnd: "2090-02-01T05:00:00Z",
      }),
    ]);
    mountActivity();
    await findRow();
    await paste(screen.getByRole("textbox", { name: "Từ ngày" }), "15/01/2090");
    await paste(
      screen.getByRole("textbox", { name: "Đến ngày" }),
      "15/01/2090",
    );
    await waitFor(
      () =>
        expect(api.counts[api.counts.length - 1].pathname).toBe(
          "/api/Event/count/2090-01-15/2090-01-15",
        ),
      { timeout: 5000 },
    );
    await findRow();
    expect(
      within(screen.getByRole("table")).queryByText("Hoạt động tích hợp 2"),
    ).not.toBeInTheDocument();
    expect(api.reads[api.reads.length - 1].pathname).toBe(
      "/api/Event/events/2090-01-15/2090-01-15/1/6",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Mở lịch từ ngày" }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Xóa khoảng ngày",
      }),
    );
    await waitFor(
      () =>
        expect(api.counts[api.counts.length - 1].pathname).toBe(
          "/api/Event/count/1900-01-01/2999-12-31",
        ),
      { timeout: 5000 },
    );
    await findRow("Hoạt động tích hợp 2");
    expect(screen.getByRole("textbox", { name: "Từ ngày" })).toHaveValue("");
    expect(screen.getByRole("textbox", { name: "Đến ngày" })).toHaveValue("");
  });
  test("PAGE-999: ignores unsupported URL pagination and uses bounded local pagination", async () => {
    const originalSetTimeout = window.setTimeout;
    const nativeSetTimeout = originalSetTimeout.bind(window);
    const searchTimers: Array<() => void> = [];
    // Giữ riêng debounce tìm kiếm để tái hiện người dùng đổi trang trước khi timer chạy.
    const controlledSetTimeout = (
      handler: TimerHandler,
      timeout?: number,
      ...args: unknown[]
    ) => {
      if (timeout === 300 && typeof handler === "function") {
        searchTimers.push(() => handler(...args));
        return nativeSetTimeout(() => {}, 0);
      }
      return nativeSetTimeout(handler, timeout, ...args);
    };
    Object.defineProperty(window, "setTimeout", {
      configurable: true,
      writable: true,
      value: controlledSetTimeout,
    });
    try {
      api = setupActivityApi(
        Array.from({ length: 7 }, (_, index) => makeEvent(index + 1)),
      );
      mountActivity("/activities?page=999");
      await findRow();
      expect(api.reads[0].pathname).toMatch(/\/1\/6$/);
      await userEvent.click(screen.getByRole("button", { name: "Trang sau" }));
      await findRow("Hoạt động tích hợp 7");
      await act(async () => {
        searchTimers.forEach((runTimer) => runTimer());
      });
      expect(screen.getByRole("button", { name: "2" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      const row = await findRow("Hoạt động tích hợp 7");
      expect(within(row).getByRole("cell", { name: "7" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Trang sau" })).toBeDisabled();
      expect(api.reads.map((url) => url.pathname)).toEqual([
        "/api/Event/events/1900-01-01/2999-12-31/1/6",
        "/api/Event/events/1900-01-01/2999-12-31/2/6",
      ]);
    } finally {
      Object.defineProperty(window, "setTimeout", {
        configurable: true,
        writable: true,
        value: originalSetTimeout,
      });
    }
  });
  test("STALE: a delayed old search cannot overwrite the latest keyword result", async () => {
    const release = deferred(),
      finished = deferred();
    let oldRequestStarted = false;
    server.use(
      http.get(listPath, async ({ request }) => {
        const keyword = new URL(request.url).searchParams.get("searchText");
        if (keyword === "cũ") {
          oldRequestStarted = true;
          await release.promise;
          finished.resolve();
          return HttpResponse.json([
            makeEvent(2, { eventTitle: "Kết quả cũ" }),
          ]);
        }
        return HttpResponse.json([
          makeEvent(3, {
            eventTitle: keyword === "mới" ? "Kết quả mới" : "Ban đầu",
          }),
        ]);
      }),
      http.get(countPath, () => HttpResponse.json(1)),
    );
    mountActivity();
    await findRow("Ban đầu");
    try {
      await paste(screen.getByPlaceholderText("Từ khóa"), "cũ");
      await waitFor(() => expect(oldRequestStarted).toBe(true), {
        timeout: 5000,
      });
      await paste(screen.getByPlaceholderText("Từ khóa"), "mới");
      await findRow("Kết quả mới");
      await act(async () => {
        release.resolve();
        await finished.promise;
      });
      expect(await findRow("Kết quả mới")).toBeInTheDocument();
      expect(
        within(screen.getByRole("table")).queryByText("Kết quả cũ"),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    } finally {
      release.resolve();
    }
  });
  test.each(["/activities", "/activities/new", "/activities/1/edit"])(
    "PERMISSION: denies %s before any module request",
    async (path) => {
      const { router } = mountActivity(path, {
        ...activityUser,
        permisions: [],
      });
      expect(
        await screen.findByText("Trang không có quyền", {}, { timeout: 5000 }),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe("/403");
      expect(api.reads).toEqual([]);
      expect(api.counts).toEqual([]);
      expect(api.posts).toEqual([]);
    },
  );
  test("VIEWER: hides mutations while keeping readable detail links", async () => {
    mountActivity("/activities", { ...activityUser, permisions: ["7.1"] });
    const row = await findRow();
    expect(
      screen.queryByRole("button", { name: "Thêm hoạt động" }),
    ).not.toBeInTheDocument();
    expect(
      within(row).queryByRole("button", { name: /Xóa/ }),
    ).not.toBeInTheDocument();
    expect(
      within(row).queryByRole("link", { name: /Cập nhật/ }),
    ).not.toBeInTheDocument();
    expect(
      within(row).getByRole("link", { name: "Chi tiết Hoạt động tích hợp 1" }),
    ).toHaveAttribute("href", "/activities/1");
  });
  test("SESSION: a matched module 401 clears the verified session and redirects", async () => {
    server.use(
      http.get(listPath, () => new HttpResponse(null, { status: 401 })),
    );
    const { router } = mountActivity();
    expect(
      await screen.findByText("Trang đăng nhập", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
    expect(localStorage.getItem("currentUser")).toBeNull();
  });
});

describe("IT-ACT-02 – CRUD, validation and mutation races", () => {
  test("CREATE: preserves a trimmed guest and selected audiences through POST, reload and detail", async () => {
    const { router } = mountActivity();
    await findRow();
    await userEvent.click(
      screen.getByRole("button", { name: "Thêm hoạt động" }),
    );
    await fillCreate("  Hoạt động vừa tạo  ");
    await paste(
      screen.getByRole("textbox", { name: /^Địa điểm/ }),
      "  Phòng A  ",
    );
    await chooseAudience("Tất cả");
    await userEvent.click(
      screen.getByRole("button", { name: "+ Thêm người nhận" }),
    );
    const table = screen.getByRole("table");
    await paste(
      within(table).getByRole("textbox", { name: "Họ và tên người tham dự 1" }),
      "  Hà | An  ",
    );
    await paste(
      within(table).getByRole("textbox", { name: "Email người tham dự 1" }),
      "  ha@example.test  ",
    );
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    await waitFor(() => expect(api.posts).toHaveLength(1), { timeout: 5000 });
    await waitFor(
      () => expect(router.state.location.pathname).toBe("/activities"),
      { timeout: 5000 },
    );
    await screen.findByRole(
      "heading",
      { name: "Danh sách hoạt động", level: 1 },
      { timeout: 5000 },
    );
    const row = await findRow("Hoạt động vừa tạo");
    expect(api.posts).toHaveLength(1);
    expect(api.posts[0]).toEqual({
      eventId: 0,
      eventTitle: "Hoạt động vừa tạo",
      eventStart: new Date("2090-01-15T10:00").toISOString(),
      eventEnd: new Date("2090-01-15T12:00").toISOString(),
      eventOrganizer: "Người tổ chức MBA125",
      eventLocation: "Phòng A",
      eventAbstraction: "",
      eventOptions: [
        "committee",
        "unit",
        "individual",
        "business-partner",
        "individual-partner",
        "guest:Hà   An|ha@example.test",
      ],
      joinEvents: [],
    });
    expect(router.state.historyAction).toBe("POP");
    await userEvent.click(
      within(row).getByRole("link", { name: "Chi tiết Hoạt động vừa tạo" }),
    );
    await screen.findByRole(
      "heading",
      { name: "Chi tiết hoạt động", level: 1 },
      { timeout: 5000 },
    );
    expect(
      await within(screen.getByRole("main")).findByText(
        "Hoạt động vừa tạo",
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(
      within(await screen.findByRole("table", {}, { timeout: 5000 })).getByText(
        "ha@example.test",
      ),
    ).toBeInTheDocument();
  });
  test("REQUIRED: blank name and missing audience block POST, then correction clears errors", async () => {
    mountActivity("/activities/new");
    await screen.findByRole(
      "heading",
      { name: "Thêm hoạt động", level: 1 },
      { timeout: 5000 },
    );
    await paste(screen.getByRole("textbox", { name: /^Tên hoạt động/ }), "   ");
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    expect(
      screen.getByText("Vui lòng nhập tên hoạt động."),
    ).toBeInTheDocument();
    expect(screen.getByText("Vui lòng nhập địa điểm.")).toBeInTheDocument();
    expect(
      screen.getByText("Vui lòng chọn đối tượng được tham gia."),
    ).toBeInTheDocument();
    expect(api.posts).toEqual([]);
    await paste(
      screen.getByRole("textbox", { name: /^Tên hoạt động/ }),
      "Đã sửa",
    );
    await paste(screen.getByRole("textbox", { name: /^Địa điểm/ }), "Phòng B");
    await chooseAudience();
    expect(
      screen.queryByText("Vui lòng nhập tên hoạt động."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Vui lòng nhập địa điểm."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Vui lòng chọn đối tượng được tham gia."),
    ).not.toBeInTheDocument();
  });
  test("REQUIRED-TIME: blank start and end block POST, then picking both clears the errors", async () => {
    mountActivity("/activities/new");
    await screen.findByRole(
      "heading",
      { name: "Thêm hoạt động", level: 1 },
      { timeout: 5000 },
    );
    await paste(
      screen.getByRole("textbox", { name: /^Tên hoạt động/ }),
      "Thiếu thời gian",
    );
    await paste(
      screen.getByRole("textbox", { name: /^Địa điểm/ }),
      "Phòng C",
    );
    await chooseAudience();
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    expect(
      screen.getByText("Vui lòng chọn thời gian bắt đầu."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Vui lòng chọn thời gian kết thúc."),
    ).toBeInTheDocument();
    expect(api.posts).toEqual([]);
    fireEvent.change(screen.getByLabelText(/^Thời gian bắt đầu/), {
      target: { value: "2090-01-15T10:00" },
    });
    fireEvent.change(screen.getByLabelText(/^Thời gian kết thúc/), {
      target: { value: "2090-01-15T12:00" },
    });
    expect(
      screen.queryByText("Vui lòng chọn thời gian bắt đầu."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Vui lòng chọn thời gian kết thúc."),
    ).not.toBeInTheDocument();
  });
  test.each([
    {
      start: "2000-01-01T10:00",
      end: "2000-01-01T12:00",
      error: "Thời gian bắt đầu không được ở quá khứ.",
    },
    {
      start: "2090-01-15T12:00",
      end: "2090-01-15T10:00",
      error: "Thời gian kết thúc không được trước thời gian bắt đầu.",
    },
  ])(
    "TIME: blocks invalid interval $start / $end",
    async ({ start, end, error }) => {
      mountActivity("/activities/new");
      await fillCreate();
      fireEvent.change(screen.getByLabelText(/^Thời gian bắt đầu/), {
        target: { value: start },
      });
      fireEvent.change(screen.getByLabelText(/^Thời gian kết thúc/), {
        target: { value: end },
      });
      await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
      expect(screen.getByText(error)).toBeInTheDocument();
      expect(api.posts).toEqual([]);
    },
  );
  test("GUEST: validates added guest fields; removing the invalid guest permits saving", async () => {
    mountActivity("/activities/new");
    await fillCreate();
    await userEvent.click(
      screen.getByRole("button", { name: "+ Thêm người nhận" }),
    );
    let table = screen.getByRole("table");
    await paste(
      within(table).getByRole("textbox", { name: "Email người tham dự 1" }),
      "sai-email",
    );
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    expect(
      within(table).getByText("Vui lòng nhập họ và tên."),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("textbox", { name: "Email người tham dự 1" }),
    ).toHaveAttribute("aria-invalid", "true");
    expect(api.posts).toEqual([]);
    await userEvent.click(
      within(table).getByRole("button", { name: "Xóa người tham dự 1" }),
    );
    table = screen.getByRole("table");
    expect(within(table).queryByRole("textbox")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    await screen.findByRole(
      "heading",
      { name: "Danh sách hoạt động", level: 1 },
      { timeout: 5000 },
    );
    await findRow("Hoạt động vừa tạo");
    expect(api.posts[0].eventOptions).toEqual(["committee"]);
  });
  test("DETAIL: loads activity directly via GET /api/Event/:id without scanning paged lists", async () => {
    api = setupActivityApi([makeEvent(1001)]);
    mountActivity("/activities/1001");
    expect(
      await within(
        await screen.findByRole("main", {}, { timeout: 5000 }),
      ).findByText("Hoạt động tích hợp 1001", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("main")).getByText("Nội dung riêng 1001"),
    ).toBeInTheDocument();
    expect(within(screen.getByRole("main")).getAllByRole("textbox")).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ textContent: "Hoạt động tích hợp 1001" }),
      ]),
    );
    expect(
      within(screen.getByRole("main"))
        .getAllByRole("textbox")
        .every((field) => field.getAttribute("aria-readonly") === "true"),
    ).toBe(true);
    expect(api.detailReads).toEqual([1001]);
    expect(api.reads).toEqual([]);
    expect(
      screen.queryByRole("button", { name: "Cập nhật" }),
    ).not.toBeInTheDocument();
  });
  test("EDIT: prefilled data produces the real numeric PUT and keeps the original organizer", async () => {
    const { router } = mountActivity("/activities/1/edit");
    const name = await screen.findByRole(
      "textbox",
      { name: /^Tên hoạt động/ },
      { timeout: 5000 },
    );
    expect(name).toHaveValue("Hoạt động tích hợp 1");
    await paste(name, "  Hoạt động đã cập nhật  ");
    await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));
    await waitFor(() => expect(api.puts).toHaveLength(1), { timeout: 5000 });
    await waitFor(
      () => expect(router.state.location.pathname).toBe("/activities"),
      { timeout: 5000 },
    );
    await screen.findByRole(
      "heading",
      { name: "Danh sách hoạt động", level: 1 },
      { timeout: 5000 },
    );
    await findRow("Hoạt động đã cập nhật");
    expect(api.puts).toHaveLength(1);
    expect(api.puts[0]).toMatchObject({
      id: 1,
      body: {
        eventId: 1,
        eventTitle: "Hoạt động đã cập nhật",
        eventOrganizer: "Ban tổ chức gốc",
        eventStart: futureStart,
        eventEnd: futureEnd,
      },
    });
    expect(router.state.location.pathname).toBe("/activities");
    expect(router.state.historyAction).toBe("REPLACE");
  });
  test("DETAIL-LABEL: ô chỉ đọc vẫn phải có tên truy cập từ nhãn Tên hoạt động", async () => {
    mountActivity("/activities/1");
    const main = within(await screen.findByRole("main", {}, { timeout: 5000 }));
    await main.findByText("Hoạt động tích hợp 1", {}, { timeout: 5000 });
    expect(
      main.getByRole("textbox", { name: /^Tên hoạt động/ }),
    ).toBeInTheDocument();
  });
  test("CANCEL: leaving a dirty create form does not POST", async () => {
    const { router } = mountActivity("/activities/new");
    await fillCreate();
    await userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Đồng ý",
      }),
    );
    await screen.findByRole(
      "heading",
      { name: "Danh sách hoạt động", level: 1 },
      { timeout: 5000 },
    );
    await findRow();
    expect(router.state.location.pathname).toBe("/activities");
    expect(api.posts).toEqual([]);
  });
  test.each(["false", "http"])(
    "SAVE-ERROR-%s: retains input and permits retry without false success",
    async (failure) => {
      server.use(
        http.post("/api/Event", () =>
          failure === "false"
            ? HttpResponse.json(false)
            : HttpResponse.json(
                { message: "Không lưu được hoạt động" },
                { status: 500 },
              ),
        ),
      );
      const { router } = mountActivity("/activities/new");
      await fillCreate();
      await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
      expect(
        await screen.findByRole("status", {}, { timeout: 5000 }),
      ).toHaveTextContent(/Thêm hoạt động thất bại/);
      await waitFor(
        () =>
          expect(screen.getByRole("button", { name: "Thêm" })).toBeEnabled(),
        { timeout: 5000 },
      );
      expect(router.state.location.pathname).toBe("/activities/new");
      expect(
        screen.getByRole("textbox", { name: /^Tên hoạt động/ }),
      ).toHaveValue("Hoạt động vừa tạo");
      expect(
        screen.queryByText("Đã thêm Hoạt động vừa tạo"),
      ).not.toBeInTheDocument();
      server.use(
        http.post("/api/Event", async ({ request }) => {
          const body = (await request.json()) as EventDto;
          api.posts.push(body);
          api.records.unshift({ ...body, eventId: 2 });
          return new HttpResponse(null, { status: 204 });
        }),
      );
      await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
      await waitFor(() => expect(api.posts).toHaveLength(1), { timeout: 5000 });
      await waitFor(
        () => expect(router.state.location.pathname).toBe("/activities"),
        { timeout: 5000 },
      );
      await screen.findByRole(
        "heading",
        { name: "Danh sách hoạt động", level: 1 },
        { timeout: 5000 },
      );
      await findRow("Hoạt động vừa tạo");
      expect(api.posts).toHaveLength(1);
    },
  );
  test("DELETE-CANCEL: dismissing confirmation leaves the event and sends no DELETE", async () => {
    mountActivity();
    const dialog = await openDelete();
    await userEvent.click(within(dialog).getByRole("button", { name: "Hủy" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.deletes).toEqual([]);
    expect(
      within(screen.getByRole("table")).getByRole("link", {
        name: "Chi tiết Hoạt động tích hợp 1",
      }),
    ).toBeInTheDocument();
  });
  test("DELETE: confirmation deletes the last row of page 2 and returns to page 1", async () => {
    api = setupActivityApi(
      Array.from({ length: 7 }, (_, index) => makeEvent(index + 1)),
    );
    mountActivity();
    await findRow();
    await userEvent.click(screen.getByRole("button", { name: "Trang sau" }));
    const dialog = await openDelete("Hoạt động tích hợp 7");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Đồng ý" }),
    );
    await waitFor(() => expect(api.deletes).toEqual([7]), { timeout: 5000 });
    await waitFor(
      () => expect(api.reads[api.reads.length - 1].pathname).toMatch(/\/1\/6$/),
      { timeout: 5000 },
    );
    expect(await findRow()).toBeInTheDocument();
    expect(api.deletes).toEqual([7]);
    expect(
      within(screen.getByRole("table")).queryByText("Hoạt động tích hợp 7"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Phân trang" }),
    ).not.toBeInTheDocument();
  });
  test("DELETE-ERROR: a false response leaves the row and does not reload or claim success", async () => {
    server.use(http.delete("/api/Event/:id", () => HttpResponse.json(false)));
    mountActivity();
    const dialog = await openDelete();
    const readsBefore = api.reads.length;
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Đồng ý" }),
    );
    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Xóa hoạt động thất bại");
    expect(await findRow()).toBeInTheDocument();
    expect(api.reads).toHaveLength(readsBefore);
    expect(
      screen.queryByText("Đã xóa Hoạt động tích hợp 1"),
    ).not.toBeInTheDocument();
  });
  test.each(["ongoing", "ended"])(
    "STATUS-%s: direct editing is denied with a working return to detail",
    async (status) => {
      api = setupActivityApi([
        makeEvent(1, {
          eventStart: "2000-01-01T00:00:00Z",
          eventEnd: status === "ended" ? "2000-01-02T00:00:00Z" : futureEnd,
        }),
      ]);
      const { router } = mountActivity("/activities/1/edit");
      expect(
        await screen.findByText(
          "Chỉ có thể cập nhật hoạt động chưa diễn ra.",
          {},
          { timeout: 5000 },
        ),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Cập nhật" }),
      ).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Đóng" }));
      await screen.findByRole(
        "heading",
        { name: "Chi tiết hoạt động", level: 1 },
        { timeout: 5000 },
      );
      expect(
        await within(screen.getByRole("main")).findByText(
          "Hoạt động tích hợp 1",
          {},
          { timeout: 5000 },
        ),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe("/activities/1");
      expect(api.puts).toEqual([]);
    },
  );
  test("STATUS-RACE: an event starting while the edit form is open blocks PUT", async () => {
    mountActivity("/activities/1/edit");
    await screen.findByRole(
      "textbox",
      { name: /^Tên hoạt động/ },
      { timeout: 5000 },
    );
    jest
      .spyOn(Date, "now")
      .mockReturnValue(new Date(futureStart).getTime() + 60000);
    userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Chỉ có thể cập nhật hoạt động chưa diễn ra.");
    await waitFor(
      () =>
        expect(screen.getByRole("button", { name: "Cập nhật" })).toBeEnabled(),
      { timeout: 5000 },
    );
    expect(api.puts).toEqual([]);
  });
  test("DUPLICATE-SUBMIT: a pending POST accepts only one submission", async () => {
    const release = deferred();
    let submissions = 0;
    server.use(
      http.post("/api/Event", async () => {
        submissions += 1;
        await release.promise;
        return HttpResponse.json(false);
      }),
    );
    mountActivity("/activities/new");
    await fillCreate();
    const submit = screen.getByRole("button", { name: "Thêm" });
    try {
      await userEvent.click(submit);
      await waitFor(() => expect(submissions).toBe(1), { timeout: 5000 });
      await userEvent.click(submit);
      // Flush request matching before checking the externally observable count.
      await act(async () => {
        release.resolve();
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      await waitForMatchedRequests();
      await screen.findByText(/Thêm hoạt động thất bại/, {}, { timeout: 5000 });
      await waitFor(() => expect(submit).toBeEnabled(), { timeout: 5000 });
      expect(submissions).toBe(1);
    } finally {
      release.resolve();
    }
  });
  test("KEEP-PAGE: navigates back to page 2 after viewing or editing an item on page 2", async () => {
    api = setupActivityApi(
      Array.from({ length: 7 }, (_, index) => makeEvent(index + 1)),
    );
    mountActivity();
    await findRow();
    await userEvent.click(screen.getByRole("button", { name: "Trang sau" }));
    const row7 = await findRow("Hoạt động tích hợp 7");

    await userEvent.click(
      within(row7).getByRole("link", { name: "Cập nhật Hoạt động tích hợp 7" }),
    );
    const nameInput = await screen.findByRole(
      "textbox",
      { name: /^Tên hoạt động/ },
      { timeout: 5000 },
    );
    await paste(nameInput, "Hoạt động trang 2 đã sửa");
    await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));

    await screen.findByRole(
      "heading",
      { name: "Danh sách hoạt động", level: 1 },
      { timeout: 5000 },
    );
    expect(await findRow("Hoạt động trang 2 đã sửa")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});

describe("IT-ACT-03 – participants, enrichment and export", () => {
  const members = () =>
    Array.from({ length: 9 }, (_, index) =>
      makeMember(index + 1, index < 7 ? "Individual" : "IndividualPartner"),
    );
  test("ENRICH: joins by normalized code, derives attendance and renders global totals", async () => {
    api = setupActivityApi([makeParticipantEvent()], members());
    mountActivity("/activities/1/participants");
    const row = await findRow(/Khách mời 1\b/);
    expect(within(row).getByText("guest1@example.test")).toBeInTheDocument();
    expect(within(row).getByText("Tham gia")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent(
      /Tổng số Khách hàng\s*9/,
    );
    expect(screen.getByRole("main")).toHaveTextContent(
      /Số lượng Khách hàng tham gia\s*6/,
    );
    expect(screen.getByRole("main")).toHaveTextContent(
      /Số lượng Khách hàng không tham gia\s*3/,
    );
    expect(api.searches.map((url) => url.pathname)).toEqual([
      "/api/Search/0/___%40_%40___/___%40_%40___/___%40_%40___/___%40_%40___/1/1000",
    ]);
    expect(api.searches[0].searchParams.get("searchText")).toBe("___@_@___");
    expect(api.counts).toEqual([]);
  });
  test("FILTER-PAGE: local audience filtering resets pagination and preserves global totals", async () => {
    api = setupActivityApi([makeParticipantEvent()], members());
    mountActivity("/activities/1/participants");
    await findRow(/Khách mời 1\b/);
    await userEvent.click(screen.getByRole("button", { name: "Trang sau" }));
    expect(
      within(await findRow(/Khách mời 7\b/)).getByRole("cell", { name: "7" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Đối tượng" }));
    await userEvent.click(
      screen.getByRole("option", { name: "Đối tác cá nhân" }),
    );
    const row = await findRow(/Khách mời 8\b/);
    expect(within(row).getByRole("cell", { name: "1" })).toBeInTheDocument();
    expect(within(row).getByText("Không tham gia")).toBeInTheDocument();
    expect(within(row).getByText("--")).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Phân trang" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent(
      /Tổng số Khách hàng\s*9/,
    );
    expect(api.detailReads).toEqual([1]);
    expect(api.reads).toEqual([]);
    expect(api.searches).toHaveLength(1);
  });
  test("UPCOMING: registered participants remain not started, with no attendance time or absence", async () => {
    api = setupActivityApi([makeParticipantEvent(1, true)], members());
    mountActivity("/activities/1/participants");
    const registeredRow = await findRow(/Khách mời 1\b/);
    expect(within(registeredRow).getByText("Đã đăng ký")).toBeInTheDocument();
    expect(within(registeredRow).getByText("--")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Trang sau" }));
    const invitedRow = await findRow(/Khách mời 7\b/);
    expect(within(invitedRow).getByText("Chưa xác nhận")).toBeInTheDocument();
    expect(within(invitedRow).getByText("--")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent(
      /Số lượng Khách hàng tham gia\s*0/,
    );
    expect(screen.getByRole("main")).toHaveTextContent(
      /Số lượng Khách hàng không tham gia\s*0/,
    );
  });
  test("CSV: exports every filtered page with correct event filename, quoting and URL cleanup", async () => {
    const data = members();
    data[0].memberName = 'Khách, "Một"';
    api = setupActivityApi([makeParticipantEvent()], data);
    let csvBlob: Blob | undefined,
      downloadedName = "";
    const originalCreate = Object.getOwnPropertyDescriptor(
      URL,
      "createObjectURL",
    );
    const originalRevoke = Object.getOwnPropertyDescriptor(
      URL,
      "revokeObjectURL",
    );
    const create = jest.fn((blob: Blob) => {
      csvBlob = blob;
      return "blob:activity-export";
    });
    const revoke = jest.fn();
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: create,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: revoke,
    });
    jest
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloadedName = this.download;
      });
    try {
      mountActivity("/activities/1/participants");
      await findRow(/Khách, "Một"/);
      await userEvent.click(screen.getByRole("button", { name: "Đối tượng" }));
      await userEvent.click(
        screen.getByRole("option", { name: "Khách hàng cá nhân" }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: "Xuất file (.csv)" }),
      );
      expect(create).toHaveBeenCalledTimes(1);
      expect(csvBlob).toBeInstanceOf(Blob);
      const text = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsText(csvBlob as Blob);
      });
      expect(downloadedName).toBe("khach-hang-tham-gia-1.csv");
      expect(text).toContain(
        '"Mã Khách hàng","Tên Khách hàng","Email","Trạng thái tham gia","Thời gian tham gia"',
      );
      expect(text).toContain('"Khách, ""Một"""');
      expect(text).toContain(
        '"7","KH7","Khách mời 7","guest7@example.test","Không tham gia",""',
      );
      expect(text).not.toContain("guest8@example.test");
      expect(text.split("\r\n")).toHaveLength(8);
      expect(revoke).toHaveBeenCalledWith("blob:activity-export");
    } finally {
      if (originalCreate)
        Object.defineProperty(URL, "createObjectURL", originalCreate);
      else Reflect.deleteProperty(URL, "createObjectURL");
      if (originalRevoke)
        Object.defineProperty(URL, "revokeObjectURL", originalRevoke);
      else Reflect.deleteProperty(URL, "revokeObjectURL");
    }
  });
  test("EMPTY-NAVIGATION: no participants skips Search and closes through the real detail route", async () => {
    const { router } = mountActivity("/activities/1");
    await within(
      await screen.findByRole("main", {}, { timeout: 5000 }),
    ).findByText("Hoạt động tích hợp 1", {}, { timeout: 5000 });
    await userEvent.click(
      screen.getByRole("button", { name: "Danh sách Khách hàng" }),
    );
    await screen.findByRole(
      "heading",
      { name: "Danh sách Khách hàng", level: 1 },
      { timeout: 5000 },
    );
    const participantTable = await screen.findByRole("table", {}, { timeout: 5000 });
    expect(
      await within(participantTable).findByText(
        "Không có dữ liệu phù hợp",
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(api.searches).toEqual([]);
    const header = screen.getByRole("banner");
    expect(
      within(header).getByRole("link", { name: "Chi tiết hoạt động" }),
    ).toHaveAttribute("href", "/activities/1");
    await userEvent.click(screen.getByRole("button", { name: "Đóng" }));
    await screen.findByRole(
      "heading",
      { name: "Chi tiết hoạt động", level: 1 },
      { timeout: 5000 },
    );
    expect(
      await within(screen.getByRole("main")).findByText(
        "Hoạt động tích hợp 1",
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/activities/1");
  });
  test("MISSING: an unknown event does not show participants from another activity", async () => {
    api = setupActivityApi([makeParticipantEvent()], members());
    mountActivity("/activities/999/participants");
    expect(
      await screen.findByRole(
        "heading",
        { name: "Không tìm thấy hoạt động" },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(api.searches).toEqual([]);
  });
  test("ENRICHMENT-ERROR: a matched Search failure retains event codes and real counts", async () => {
    api = setupActivityApi([makeParticipantEvent()], members());
    server.use(
      http.get(searchPath, () =>
        HttpResponse.json(
          { message: "Không đọc được hội viên" },
          { status: 500 },
        ),
      ),
    );
    mountActivity("/activities/1/participants");
    const row = await findRow(/KH2\b/);
    expect(within(row).getAllByText("--")).toHaveLength(2);
    expect(within(row).getByText("Tham gia")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent(
      /Tổng số Khách hàng\s*9/,
    );
  });
  test("ID-RACE: delayed enrichment for the previous event cannot replace a new participant list", async () => {
    const release = deferred(),
      finished = deferred();
    let enrichmentStarted = false;
    api = setupActivityApi([makeParticipantEvent(), makeEvent(2)]);
    server.use(
      http.get(searchPath, async () => {
        enrichmentStarted = true;
        await release.promise;
        finished.resolve();
        return HttpResponse.json(members());
      }),
    );
    const { router } = mountActivity("/activities/1/participants");
    try {
      await waitFor(() => expect(enrichmentStarted).toBe(true), {
        timeout: 5000,
      });
      await act(async () => {
        await router.navigate("/activities/2/participants");
      });
      await screen.findByRole(
        "heading",
        { name: "Danh sách Khách hàng", level: 1 },
        { timeout: 5000 },
      );
      expect(
        await within(screen.getByRole("table")).findByText(
          "Không có dữ liệu phù hợp",
          {},
          { timeout: 5000 },
        ),
      ).toBeInTheDocument();
      await act(async () => {
        release.resolve();
        await finished.promise;
      });
      expect(
        within(screen.getByRole("table")).queryByText("Khách mời 1"),
      ).not.toBeInTheDocument();
      expect(screen.getByRole("main")).toHaveTextContent(
        /Tổng số Khách hàng\s*0/,
      );
      expect(
        within(screen.getByRole("banner")).getByRole("link", {
          name: "Chi tiết hoạt động",
        }),
      ).toHaveAttribute("href", "/activities/2");
    } finally {
      release.resolve();
    }
  });
});

describe("IT-ACT-04 – file attachments & invited/check-in participant statuses", () => {
  const origCreateObjectUrl = URL.createObjectURL;
  const origRevokeObjectUrl = URL.revokeObjectURL;

  beforeEach(() => {
    URL.createObjectURL = jest.fn(() => "blob:mock-url");
    URL.revokeObjectURL = jest.fn();
  });

  afterEach(() => {
    URL.createObjectURL = origCreateObjectUrl;
    URL.revokeObjectURL = origRevokeObjectUrl;
  });

  test("ATTACHMENT: create uploads attachment, detail triggers download endpoint, edit replaces file", async () => {
    const clickAnchorSpy = jest
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    try {
      const { router } = mountActivity("/activities/new");
      await fillCreate("Hoạt động có tài liệu");
      const fileInput = screen.getByLabelText("Chọn tệp đính kèm");
      const firstFile = new File(["hello"], "ke-hoach.pdf", {
        type: "application/pdf",
      });
      await userEvent.upload(fileInput, firstFile);
      await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
      await waitFor(() => expect(api.uploads).toHaveLength(1), {
        timeout: 5000,
      });
      const createdId = api.uploads[0].id;
      expect(api.uploads[0].files).toEqual(["ke-hoach.pdf"]);

      await act(async () => {
        await router.navigate(`/activities/${createdId}`);
      });
      const fileButton = await screen.findByRole(
        "button",
        { name: "ke-hoach.pdf" },
        { timeout: 5000 },
      );
      await userEvent.click(fileButton);
      await waitFor(() => expect(api.downloads).toHaveLength(1), {
        timeout: 5000,
      });
      expect(api.downloads[0]).toEqual({
        id: createdId,
        fileName: "ke-hoach.pdf",
      });

      await act(async () => {
        await router.navigate(`/activities/${createdId}/edit`);
      });
      const editInput = await screen.findByLabelText(
        "Chọn tệp đính kèm",
        {},
        { timeout: 5000 },
      );
      const nextFile = new File(["updated"], "chuong-trinh-v2.pdf", {
        type: "application/pdf",
      });
      await userEvent.upload(editInput, nextFile);
      await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));
      await waitFor(() => expect(api.fileDeletes).toHaveLength(1), {
        timeout: 5000,
      });
      expect(api.fileDeletes[0]).toEqual({
        id: createdId,
        fileName: "ke-hoach.pdf",
      });
      expect(api.uploads[1]).toEqual({
        id: createdId,
        files: ["chuong-trinh-v2.pdf"],
      });
    } finally {
      clickAnchorSpy.mockRestore();
    }
  });

  test("PARTICIPANTS-STATUS: renders invited/registered/checked-in rows without calling Search and shows real absent count", async () => {
    api = setupActivityApi([
      makeEvent(1, {
        eventStart: "2000-01-01T08:00:00Z",
        eventEnd: "2000-01-01T12:00:00Z",
        participants: [
          {
            memberCode: "DN01",
            memberName: "Công ty A",
            memberType: "Enterprise",
            email: "a@co.vn",
            status: "Attended",
            checkedInAt: "2000-01-01T08:15:00Z",
          },
          {
            memberCode: "DN02",
            memberName: "Công ty B",
            memberType: "Enterprise",
            email: "b@co.vn",
            status: "Registered",
            registerDate: "1999-12-20T09:00:00Z",
            checkedInAt: null,
          },
          {
            memberCode: "DN03",
            memberName: "Công ty C",
            memberType: "Enterprise",
            email: "c@co.vn",
            status: "Invited",
            isInvited: true,
          },
        ],
        attendanceSummary: {
          totalParticipants: 3,
          invitedCount: 1,
          registeredCount: 1,
          attendedCount: 1,
        },
      }),
    ]);

    mountActivity("/activities/1/participants");
    const table = await screen.findByRole("table", {}, { timeout: 5000 });
    expect(within(table).getByText("Công ty A")).toBeInTheDocument();
    expect(within(table).getByText("Công ty B")).toBeInTheDocument();
    expect(within(table).getByText("Công ty C")).toBeInTheDocument();
    expect(within(table).getByText("Tham gia")).toBeInTheDocument();
    expect(within(table).getAllByText("Không tham gia")).toHaveLength(2);
    expect(screen.getByRole("main")).toHaveTextContent(/Tổng số Khách hàng\s*3/);
    expect(screen.getByRole("main")).toHaveTextContent(
      /Số lượng Khách hàng tham gia\s*1/,
    );
    expect(screen.getByRole("main")).toHaveTextContent(
      /Số lượng Khách hàng không tham gia\s*2/,
    );
    expect(api.searches).toEqual([]);
  });

  test("PARTICIPANTS-EXTERNAL: blanks Mã Khách hàng for external guests even when BE sends email in memberCode", async () => {
    api = setupActivityApi([
      makeEvent(1, {
        participants: [
          {
            memberCode: "nganxi7402@gmail.com",
            memberName: "Ngân Trần",
            memberType: "Khách ngoài",
            email: "nganxi7402@gmail.com",
            isExternal: true,
            status: "Attended",
            checkedInAt: "2026-12-13T07:19:00Z",
          },
          {
            memberCode: "BCH01",
            memberName: "Lâm Nguyễn Hải Long",
            memberType: "Ban chấp hành",
            email: "long.lam@qtsc.com.vn",
            isExternal: false,
            status: "Registered",
          },
        ],
        attendanceSummary: {
          totalParticipants: 2,
          invitedCount: 0,
          registeredCount: 1,
          attendedCount: 1,
        },
      }),
    ]);

    mountActivity("/activities/1/participants");
    const table = await screen.findByRole("table", {}, { timeout: 5000 });
    const rows = within(table).getAllByRole("row");
    const externalRow = rows.find((row) =>
      row.textContent?.includes("Ngân Trần"),
    );
    expect(externalRow).toBeDefined();
    const externalCells = within(externalRow!).getAllByRole("cell");
    expect(externalCells[1]).toHaveTextContent("--");
    expect(externalCells[2]).toHaveTextContent("Ngân Trần");
    expect(externalCells[3]).toHaveTextContent("nganxi7402@gmail.com");

    const memberRow = rows.find((row) =>
      row.textContent?.includes("Lâm Nguyễn Hải Long"),
    );
    expect(memberRow).toBeDefined();
    expect(within(memberRow!).getAllByRole("cell")[1]).toHaveTextContent(
      "BCH01",
    );
  });

  test("AUDIENCE-UNIT: creates event with Khách hàng doanh nghiệp (unit)", async () => {
    mountActivity("/activities/new");
    await fillCreate("Hoạt động doanh nghiệp");
    await chooseAudience("Khách hàng doanh nghiệp");
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    await waitFor(() => expect(api.posts).toHaveLength(1), { timeout: 5000 });
    expect(api.posts[0].eventOptions).toEqual(["committee", "unit"]);
  });

  test("QR-VISIBILITY: shows Quét QR Điểm danh only when user.canCheckIn === true and activity is not ended", async () => {
    api = setupActivityApi([
      makeEvent(1),
      makeEvent(2, {
        eventTitle: "Hoạt động đã kết thúc",
        eventStart: "2000-01-01T08:00:00.000Z",
        eventEnd: "2000-01-01T10:00:00.000Z",
      }),
    ]);

    const viewNoPerm = mountActivity("/activities", {
      ...activityUser,
      roleName: "VT013",
      canCheckIn: false,
    });
    const rowNoPerm = await findRow("Hoạt động tích hợp 1");
    expect(
      within(rowNoPerm).queryByRole("button", { name: /Quét QR Điểm danh/i }),
    ).not.toBeInTheDocument();
    viewNoPerm.unmount();

    const viewWithPerm = mountActivity("/activities", {
      ...activityUser,
      canCheckIn: true,
    });
    const rowWithPerm = await findRow("Hoạt động tích hợp 1");
    expect(
      within(rowWithPerm).getByRole("button", {
        name: "Quét QR Điểm danh Hoạt động tích hợp 1",
      }),
    ).toBeInTheDocument();
    const endedRow = await findRow("Hoạt động đã kết thúc");
    expect(
      within(endedRow).queryByRole("button", { name: /Quét QR Điểm danh/i }),
    ).not.toBeInTheDocument();
    viewWithPerm.unmount();
  });

  test("QR-CHECKIN-INLINE-RESULTS: updates inline green, yellow and red result cards inside the same modal and resets input immediately without clicking Quét tiếp", async () => {
    mountActivity("/activities", { ...activityUser, canCheckIn: true });
    const row = await findRow("Hoạt động tích hợp 1");

    await userEvent.click(
      within(row).getByRole("button", {
        name: "Quét QR Điểm danh Hoạt động tích hợp 1",
      }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Quét QR Điểm danh" });
    const usbInput = within(dialog).getByLabelText("Mã QR / Máy quét USB");

    // 1. 200 + alreadyCheckedIn: false -> Card Xanh inline trong cùng modal
    await paste(usbInput, "VALID_QR");
    await userEvent.click(within(dialog).getByRole("button", { name: "Điểm danh" }));
    const successCard = await within(dialog).findByTestId("qr-checkin-result-card");
    expect(successCard).toHaveAttribute("data-tone", "success");
    expect(within(successCard).getByText("Nguyễn Văn An")).toBeInTheDocument();
    expect(within(successCard).getByText("Khách hàng doanh nghiệp")).toBeInTheDocument();
    expect(within(successCard).getByText("Trần Quản Trị")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Quét tiếp" })).not.toBeInTheDocument();
    expect(usbInput).toHaveValue("");
    await waitFor(() => expect(usbInput).toHaveFocus(), { timeout: 500 });

    // 2. 200 + alreadyCheckedIn: true -> Card Vàng/Cam inline, bắn tiếp ngay không cần nhấn nút
    await paste(usbInput, "DUP_TOKEN");
    await userEvent.click(within(dialog).getByRole("button", { name: "Điểm danh" }));
    await waitFor(() =>
      expect(within(dialog).getByTestId("qr-checkin-result-card")).toHaveAttribute(
        "data-tone",
        "warning",
      ),
    );
    const warnCard = within(dialog).getByTestId("qr-checkin-result-card");
    expect(
      within(warnCard).getByText("Hội viên đã điểm danh lúc 08:15 trước đó."),
    ).toBeInTheDocument();
    expect(usbInput).toHaveValue("");
    await waitFor(() => expect(usbInput).toHaveFocus(), { timeout: 500 });

    // 3. 400 / 403 -> Card Đỏ inline và vẫn tự xóa ô nhập để quét mã tiếp theo ngay
    await paste(usbInput, "FORBIDDEN_403");
    await userEvent.click(within(dialog).getByRole("button", { name: "Điểm danh" }));
    await waitFor(() =>
      expect(within(dialog).getByTestId("qr-checkin-result-card")).toHaveAttribute(
        "data-tone",
        "error",
      ),
    );
    const errCard = within(dialog).getByTestId("qr-checkin-result-card");
    expect(
      within(errCard).getByText("Bạn không có quyền điểm danh sự kiện này."),
    ).toBeInTheDocument();
    expect(within(errCard).getByText("FORBIDDEN_403")).toBeInTheDocument();
    expect(usbInput).toHaveValue("");
    await waitFor(() => expect(usbInput).toHaveFocus(), { timeout: 500 });

    const history = within(dialog).getByLabelText("Lịch sử quét gần đây");
    expect(within(history).getByText("Nguyễn Văn An")).toBeInTheDocument();
    expect(within(history).getByText("FORBIDDEN_403")).toBeInTheDocument();

    expect(api.qrScans).toEqual([
      { id: 1, qrToken: "VALID_QR" },
      { id: 1, qrToken: "DUP_TOKEN" },
      { id: 1, qrToken: "FORBIDDEN_403" },
    ]);
  });

  test("QR-CHECKIN-CONTINUOUS-ENTER: submits via Enter, renders inline result and immediately prepares input for next scan", async () => {
    mountActivity("/activities", { ...activityUser, canCheckIn: true });
    const row = await findRow("Hoạt động tích hợp 1");

    await userEvent.click(
      within(row).getByRole("button", {
        name: "Quét QR Điểm danh Hoạt động tích hợp 1",
      }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Quét QR Điểm danh" });
    const usbInput = within(dialog).getByLabelText("Mã QR / Máy quét USB");

    await paste(usbInput, "VALID_QR");
    fireEvent.keyDown(usbInput, { key: "Enter", code: "Enter" });

    const successCard = await within(dialog).findByTestId("qr-checkin-result-card");
    expect(successCard).toHaveAttribute("data-tone", "success");
    expect(usbInput).toHaveValue("");
    await waitFor(() => expect(usbInput).toHaveFocus(), { timeout: 500 });
  });

  test("QR-CHECKIN-AUTO-SUBMIT-NO-ENTER: auto-submits 32-char HCA token at 0ms without Enter and ignores partial tokens", async () => {
    mountActivity("/activities", { ...activityUser, canCheckIn: true });
    const row = await findRow("Hoạt động tích hợp 1");

    await userEvent.click(
      within(row).getByRole("button", {
        name: "Quét QR Điểm danh Hoạt động tích hợp 1",
      }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Quét QR Điểm danh" });
    const usbInput = within(dialog).getByLabelText("Mã QR / Máy quét USB");
    const partial31 = "HCACE00000L000000530252E17A9CE0";
    const fullLower32 = "hcace00000l000000530252e17a9ce05";
    const expected32 = "HCACE00000L000000530252E17A9CE05";

    await paste(usbInput, partial31);
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(api.qrScans).toEqual([]);

    await paste(usbInput, fullLower32);

    const successCard = await within(dialog).findByTestId(
      "qr-checkin-result-card",
      {},
      { timeout: 1000 },
    );
    expect(successCard).toHaveAttribute("data-tone", "success");
    expect(usbInput).toHaveValue("");
    expect(api.qrScans).toEqual([{ id: 1, qrToken: expected32 }]);
  });

  test("PARTICIPANTS-DELETED-HISTORY: renders deleted participants directly from API with Đã xóa badge without Search", async () => {
    api = setupActivityApi([
      makeEvent(1, {
        eventStart: "2000-01-01T08:00:00Z",
        eventEnd: "2000-01-01T12:00:00Z",
        participants: [
          {
            memberCode: "CN275",
            memberName: "Nguyễn Văn Đã Xóa",
            memberType: "Individual",
            memberTypeLabel: "Khách hàng cá nhân",
            email: "cn275@example.test",
            status: "Attended",
            checkedInAt: "2000-01-01T08:15:00Z",
            isDeleted: true,
            isActive: false,
          } as any,
        ],
        attendanceSummary: {
          totalParticipants: 1,
          invitedCount: 0,
          registeredCount: 0,
          attendedCount: 1,
        },
      }),
    ]);

    mountActivity("/activities/1/participants");
    const table = await screen.findByRole("table", {}, { timeout: 5000 });
    expect(within(table).getByText("CN275")).toBeInTheDocument();
    expect(within(table).getByText("Nguyễn Văn Đã Xóa")).toBeInTheDocument();
    expect(within(table).getByText("Đã xóa")).toBeInTheDocument();
    expect(within(table).getByText("cn275@example.test")).toBeInTheDocument();
    expect(within(table).getByText("Tham gia")).toBeInTheDocument();
    expect(api.searches).toEqual([]);
  });

  test("UPCOMING-QR-CHECKIN: shows Tham gia, check-in time and attendedCount when QR check-in happens before startsAt", async () => {
    api = setupActivityApi([
      makeEvent(1, {
        eventStart: futureStart,
        eventEnd: futureEnd,
        participants: [
          {
            memberCode: "DN01",
            memberName: "Công ty A",
            memberType: "Enterprise",
            email: "a@co.vn",
            status: "Attended",
            checkedInAt: "2026-12-14T00:45:00",
          },
          {
            memberCode: "DN02",
            memberName: "Công ty B",
            memberType: "Enterprise",
            email: "b@co.vn",
            status: "Registered",
            registerDate: "2026-12-13T09:00:00Z",
            checkedInAt: null,
          },
          {
            memberCode: "DN03",
            memberName: "Công ty C",
            memberType: "Enterprise",
            email: "c@co.vn",
            status: "Declined",
          },
          {
            memberCode: "DN04",
            memberName: "Công ty D",
            memberType: "Enterprise",
            email: "d@co.vn",
            status: "Invited",
            isInvited: true,
          },
        ],
        attendanceSummary: {
          totalParticipants: 4,
          invitedCount: 1,
          registeredCount: 1,
          attendedCount: 1,
          declinedCount: 1,
        },
      }),
    ]);

    mountActivity("/activities/1/participants");
    const attendedRow = await findRow(/Công ty A\b/);
    expect(within(attendedRow).getByText("Tham gia")).toBeInTheDocument();
    expect(
      within(attendedRow).getByText("00:45 - 14/12/2026"),
    ).toBeInTheDocument();

    const registeredRow = await findRow(/Công ty B\b/);
    expect(within(registeredRow).getByText("Đã đăng ký")).toBeInTheDocument();
    expect(within(registeredRow).getByText("--")).toBeInTheDocument();

    const declinedRow = await findRow(/Công ty C\b/);
    expect(
      within(declinedRow).getByText("Không tham gia"),
    ).toBeInTheDocument();

    const invitedRow = await findRow(/Công ty D\b/);
    expect(within(invitedRow).getByText("Chưa xác nhận")).toBeInTheDocument();

    expect(screen.getByRole("main")).toHaveTextContent(/Tổng số Khách hàng\s*4/);
    expect(screen.getByRole("main")).toHaveTextContent(
      /Số lượng Khách hàng tham gia\s*1/,
    );
    expect(screen.getByRole("main")).toHaveTextContent(
      /Số lượng Khách hàng không tham gia\s*1/,
    );
  });

  test("ONGOING-PARTICIPANTS-STATUS: keeps NotResponded as Chưa xác nhận and counts only declinedCount for absent while event is ongoing", async () => {
    api = setupActivityApi([
      makeEvent(1, {
        eventStart: "2000-01-01T08:00:00Z",
        eventEnd: futureEnd,
        participants: [
          {
            memberCode: "DN01",
            memberName: "Công ty A",
            memberType: "Enterprise",
            email: "a@co.vn",
            status: "Attended",
            checkedInAt: "2000-01-01T08:15:00",
          },
          {
            memberCode: "DN02",
            memberName: "Công ty B",
            memberType: "Enterprise",
            email: "b@co.vn",
            status: "Registered",
          },
          {
            memberCode: "DN03",
            memberName: "Công ty C",
            memberType: "Enterprise",
            email: "c@co.vn",
            status: "Declined",
          },
          {
            memberCode: "DN04",
            memberName: "Công ty D",
            memberType: "Enterprise",
            email: "d@co.vn",
            status: "NotResponded",
          },
        ],
        attendanceSummary: {
          totalParticipants: 4,
          invitedCount: 4,
          registeredCount: 1,
          attendedCount: 1,
          declinedCount: 1,
          notRespondedCount: 1,
        },
      }),
    ]);

    mountActivity("/activities/1/participants");
    await screen.findByRole("table", {}, { timeout: 5000 });

    const attendedRow = await findRow(/Công ty A\b/);
    expect(within(attendedRow).getByText("Tham gia")).toBeInTheDocument();

    const registeredRow = await findRow(/Công ty B\b/);
    expect(within(registeredRow).getByText("Đã đăng ký")).toBeInTheDocument();

    const declinedRow = await findRow(/Công ty C\b/);
    expect(within(declinedRow).getByText("Không tham gia")).toBeInTheDocument();

    const notRespondedRow = await findRow(/Công ty D\b/);
    expect(within(notRespondedRow).getByText("Chưa xác nhận")).toBeInTheDocument();

    expect(screen.getByRole("main")).toHaveTextContent(/Tổng số Khách hàng\s*4/);
    expect(screen.getByRole("main")).toHaveTextContent(
      /Số lượng Khách hàng tham gia\s*1/,
    );
    expect(screen.getByRole("main")).toHaveTextContent(
      /Số lượng Khách hàng không tham gia\s*1/,
    );
  });

  test("EDIT-LOCKS-AUDIENCE-AND-EXISTING-GUESTS: locks prior audiences and existing guest emails while allowing new additions", async () => {
    api = setupActivityApi([
      makeEvent(1, {
        eventOptions: ["committee", "guest:Khách cũ|old@example.test"],
      }),
    ]);
    mountActivity("/activities/1/edit");
    await screen.findByRole(
      "textbox",
      { name: /^Tên hoạt động/ },
      { timeout: 5000 },
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Chọn đối tượng" }),
    );
    const committeeCheckbox = screen.getByRole("checkbox", {
      name: "Ban chấp hành",
    });
    const unitCheckbox = screen.getByRole("checkbox", {
      name: "Khách hàng doanh nghiệp",
    });
    expect(committeeCheckbox).toBeChecked();
    expect(committeeCheckbox).toBeDisabled();
    expect(unitCheckbox).toBeEnabled();
    await userEvent.click(unitCheckbox);
    expect(unitCheckbox).toBeChecked();

    expect(
      screen.getByRole("textbox", { name: /^Email người tham dự 1/ }),
    ).toHaveAttribute("aria-readonly", "true");
    expect(
      screen.queryByRole("button", { name: /Xóa người tham dự/ }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "+ Thêm người tham dự" }),
    );
    expect(
      within(screen.getByRole("table")).getByRole("button", {
        name: "Xóa người tham dự 2",
      }),
    ).toBeInTheDocument();
    const newEmail = screen.getByRole("textbox", {
      name: /^Email người tham dự 2/,
    });
    expect(newEmail).not.toHaveAttribute("aria-readonly", "true");
    await paste(
      screen.getByRole("textbox", { name: /^Họ và tên người tham dự 2/ }),
      "Khách mới",
    );
    await paste(newEmail, "new@example.test");

    await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));
    await waitFor(() => expect(api.puts).toHaveLength(1), { timeout: 5000 });
    expect(api.puts[0].body.eventOptions).toEqual([
      "committee",
      "unit",
      "guest:Khách cũ|old@example.test",
      "guest:Khách mới|new@example.test",
    ]);
  });

  test("EDIT-400-ERROR: displays backend 400 message on PUT /api/Event/{eventId} without navigating away", async () => {
    server.use(
      http.put("/api/Event/:id", () =>
        HttpResponse.json(
          { message: "Không được gỡ đối tượng đã gửi thông báo." },
          { status: 400 },
        ),
      ),
    );
    const { router } = mountActivity("/activities/1/edit");
    const name = await screen.findByRole(
      "textbox",
      { name: /^Tên hoạt động/ },
      { timeout: 5000 },
    );
    await paste(name, "Hoạt động lỗi 400");
    await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));

    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Không được gỡ đối tượng đã gửi thông báo.");
    expect(
      await screen.findByRole("alert", {}, { timeout: 5000 }),
    ).toHaveTextContent("Không được gỡ đối tượng đã gửi thông báo.");
    expect(router.state.location.pathname).toBe("/activities/1/edit");
  });

  test("DELETE-CONFIRM-WARNING-AND-400: shows cancellation notice and displays backend 400 message when delete fails", async () => {
    server.use(
      http.delete("/api/Event/:id", () =>
        HttpResponse.json(
          { msg: "Hoạt động vừa bắt đầu, không thể xóa." },
          { status: 400 },
        ),
      ),
    );
    mountActivity();
    const dialog = await openDelete();
    expect(dialog).toHaveTextContent(
      "Xóa hoạt động sẽ gửi thông báo hủy qua App cho hội viên và Email cho khách mời ngoài hệ thống",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Đồng ý" }),
    );
    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Hoạt động vừa bắt đầu, không thể xóa.");
    expect(await findRow()).toBeInTheDocument();
  });
});
