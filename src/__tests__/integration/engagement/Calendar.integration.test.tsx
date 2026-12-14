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
import { calendarRoutes } from "../../../routers/calendarRoutes";
import { server } from "../../../mocks/server";
import {
  mountMainLayoutRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";
import type { CurrentUser } from "../../../types/auth";
import type { MeetingDto, SearchMemberDto } from "../../../services/apiMeeting";
import type { EventType } from "../../../types/typesMeeting";

setupMswServer();
// Một case CRUD đi qua lịch, modal, form, danh mục và nhiều request MSW.
jest.setTimeout(60000);

const calendarUser: CurrentUser = {
  fullName: "Nguyễn Minh An",
  username: "calendar@example.test",
  permisions: ["11.1", "11.2", "11.3", "11.4"],
};
const today = new Date();
const currentMonth = today.getMonth() + 1;
const currentYear = today.getFullYear();
const leapYear = Array.from(
  { length: 11 },
  (_, index) => currentYear - 5 + index,
).find((year) => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0))!;
// Cùng tháng đang xem, cùng một ngày và luôn nằm ở tương lai để giữ trạng thái upcoming.
const fixtureStart =
  today.getHours() < 22
    ? new Date(currentYear, currentMonth - 1, today.getDate(), 22, 0)
    : new Date(
        currentYear,
        currentMonth - 1,
        today.getDate() < 28 ? today.getDate() + 1 : today.getDate(),
        18,
        0,
      );
const futureStart = new Date(
  currentYear,
  currentMonth - 1,
  today.getDate() + 2,
  10,
);
const futureEnd = new Date(futureStart.getTime() + 90 * 60000);
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const listPath = (kind: EventType) =>
  `/calendar/${kind === "meeting" ? "meetings" : "events"}`;
const titleFor = (kind: EventType) =>
  kind === "meeting" ? "Họp điều phối Calendar" : "Sự kiện kết nối Calendar";
const makeMeeting = (
  kind: EventType = "meeting",
  extra: Partial<MeetingDto> = {},
): MeetingDto => ({
  meetingId: kind === "meeting" ? 901 : 902,
  meetingTitle: titleFor(kind),
  meetingStart: fixtureStart.toISOString(),
  meetingDuration: 90,
  meetingOrganizer: "Ban điều phối",
  meetingLocation: "Phòng Hoa Sen",
  meetingAbstraction: "Kế hoạch hội viên tháng này",
  meetingType: kind,
  meetingOptions: ["DN001", "outside@example.test"],
  ...extra,
});
const makeMember = (index: number): SearchMemberDto => ({
  loginCode: `DN${String(index).padStart(3, "0")}`,
  memberName: `Thành viên ${index}`,
  email: `member${index}@example.test`,
  memberType: "Enterprise",
  field: "SW",
  market: "VN",
  targetCustomers: "SME",
  size: "50-100",
});
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

// Store riêng từng case: response false/lỗi không được ghi dữ liệu thành công giả.
function setupCalendarApi(
  initial = [makeMeeting(), makeMeeting("event")],
  members = [makeMember(1)],
) {
  const store = new Map(
    initial.map((item) => [
      Number(item.meetingId),
      { ...item, meetingOptions: [...(item.meetingOptions ?? [])] },
    ]),
  );
  const state = {
    store,
    reads: [] as Array<{
      month: number;
      year: number;
      memberCode: string;
      type: string;
    }>,
    detailReads: [] as number[],
    eventRequests: [] as string[],
    searches: [] as URL[],
    counts: [] as URL[],
    posts: [] as MeetingDto[],
    puts: [] as Array<{ id: number; body: MeetingDto }>,
    deletes: [] as number[],
    postResult: "success" as "success" | "false" | "error",
    putResult: "success" as "success" | "false" | "error",
    deleteResult: "success" as "success" | "false" | "error",
    postGate: null as Promise<void> | null,
    deleteGate: null as Promise<void> | null,
  };
  const searchMembers = (
    request: Request,
    params: Record<string, string | readonly string[] | undefined>,
  ) => {
    const wildcard = "___@_@___";
    const keyword =
      new URL(request.url).searchParams.get("searchText") || wildcard;
    return members.filter((member) => {
      const typeCodes: Record<string, string> = {
        Executive: "1",
        Enterprise: "2",
        IndividualPartner: "3",
        CustomerPartner: "4",
        Individual: "5",
      };
      if (
        String(params.memberType) !== "0" &&
        typeCodes[member.memberType] !== String(params.memberType)
      )
        return false;
      const criteria = [
        [member.field, params.field],
        [member.market, params.market],
        [member.targetCustomers, params.target],
        [member.size, params.size],
      ];
      return (
        criteria.every(
          ([value, filter]) =>
            filter === wildcard ||
            String(value)
              .split(";")
              .map((part) => part.trim())
              .includes(String(filter)),
        ) &&
        (keyword === wildcard ||
          `${member.loginCode} ${member.memberName} ${member.email}`
            .toLocaleLowerCase()
            .includes(keyword.toLocaleLowerCase()))
      );
    });
  };
  server.use(
    http.get(/\/api\/Event(?:\/|$)/, ({ request }) => {
      state.eventRequests.push(request.url);
      return HttpResponse.json([]);
    }),
    http.get("/api/Field", () =>
      HttpResponse.json([{ code: "SW", name: "Phần mềm", industryCode: "IT" }]),
    ),
    http.get("/api/Market", () =>
      HttpResponse.json([{ code: "VN", name: "Việt Nam" }]),
    ),
    http.get("/api/TargetCustomer", () =>
      HttpResponse.json([{ code: "SME", name: "Doanh nghiệp nhỏ" }]),
    ),
    http.get("/api/Meeting/:month/:year/:memberCode/:type", ({ params }) => {
      const read = {
        month: Number(params.month),
        year: Number(params.year),
        memberCode: String(params.memberCode),
        type: String(params.type),
      };
      state.reads.push(read);
      return HttpResponse.json(
        Array.from(store.values()).filter((item) => {
          const start = new Date(item.meetingStart || "");
          return (
            item.meetingType === read.type &&
            start.getMonth() + 1 === read.month &&
            start.getFullYear() === read.year
          );
        }),
      );
    }),
    http.get("/api/Meeting/:meetingId", ({ params }) => {
      const id = Number(params.meetingId);
      state.detailReads.push(id);
      const found = store.get(id);
      if (!found) {
        return HttpResponse.json(
          { message: "Không tìm thấy lịch" },
          { status: 404 },
        );
      }
      return HttpResponse.json(found);
    }),
    http.post("/api/Meeting", async ({ request }) => {
      const body = (await request.json()) as MeetingDto;
      state.posts.push(body);
      if (state.postGate) await state.postGate;
      if (state.postResult === "false") return HttpResponse.json(false);
      if (state.postResult === "error")
        return HttpResponse.json(
          { message: "Không thể lưu lịch" },
          { status: 500 },
        );
      if (
        body.meetingId !== 0 ||
        !body.meetingTitle ||
        !body.meetingStart ||
        !["meeting", "event"].includes(body.meetingType || "")
      ) {
        return HttpResponse.json(
          { message: "Payload lịch không hợp lệ" },
          { status: 400 },
        );
      }
      const meetingId = Math.max(0, ...store.keys()) + 1;
      const saved = {
        ...body,
        meetingId,
        meetingOptions: [...(body.meetingOptions ?? [])],
      };
      store.set(meetingId, saved);
      return HttpResponse.json(saved, { status: 201 });
    }),
    http.put("/api/Meeting/:id", async ({ params, request }) => {
      const id = Number(params.id),
        body = (await request.json()) as MeetingDto;
      state.puts.push({ id, body });
      if (state.putResult === "false") return HttpResponse.json(false);
      if (state.putResult === "error")
        return new HttpResponse(null, { status: 500 });
      if (!store.has(id)) return new HttpResponse(null, { status: 404 });
      if (body.meetingId !== id) return new HttpResponse(null, { status: 400 });
      store.set(id, {
        ...body,
        meetingOptions: [...(body.meetingOptions ?? [])],
      });
      return HttpResponse.json(store.get(id));
    }),
    http.delete("/api/Meeting/:id", async ({ params }) => {
      const id = Number(params.id);
      state.deletes.push(id);
      if (state.deleteGate) await state.deleteGate;
      if (state.deleteResult === "false") return HttpResponse.json(false);
      if (state.deleteResult === "error")
        return new HttpResponse(null, { status: 500 });
      return HttpResponse.json(store.delete(id));
    }),
    http.get(
      "/api/Search/count/:memberType/:field/:market/:target/:size/:page/:pageSize",
      ({ params, request }) => {
        state.counts.push(new URL(request.url));
        return HttpResponse.json({
          count: searchMembers(request, params).length,
        });
      },
    ),
    http.get(
      "/api/Search/:memberType/:field/:market/:target/:size/:page/:pageSize",
      ({ params, request }) => {
        state.searches.push(new URL(request.url));
        const result = searchMembers(request, params),
          page = Number(params.page),
          size = Number(params.pageSize);
        return HttpResponse.json(result.slice((page - 1) * size, page * size));
      },
    ),
  );
  return state;
}

let api: ReturnType<typeof setupCalendarApi>;
beforeEach(() => {
  api = setupCalendarApi();
});
function mountCalendar(path = "/calendar", user: CurrentUser = calendarUser) {
  return mountMainLayoutRoutes(calendarRoutes, [path], user);
}
async function selectFilter(label: string, option: string) {
  const trigger = await screen.findByLabelText(label, {}, { timeout: 5000 });
  expect(trigger).toBeVisible();
  await userEvent.click(trigger);
  await userEvent.click(
    await screen.findByRole("option", { name: option }, { timeout: 5000 }),
  );
}
async function showMonth(date: Date) {
  const year = await screen.findByLabelText("Năm", {}, { timeout: 5000 });
  if (!within(year).queryByText(String(date.getFullYear()))) {
    await selectFilter("Năm", String(date.getFullYear()));
  }
  const month = screen.getByLabelText("Tháng");
  const value = String(date.getMonth() + 1).padStart(2, "0");
  if (!within(month).queryByText(value)) await selectFilter("Tháng", value);
}
async function findDay(title: string) {
  const main = within(await screen.findByRole("main", {}, { timeout: 5000 }));
  await main.findAllByText(title, { exact: true }, { timeout: 5000 });
  const day = main
    .getAllByRole("button", { hidden: true })
    .find(
      (button) =>
        button.tagName === "DIV" &&
        within(button).queryByText(title, { exact: true }),
    );
  if (!day) throw new Error(`Không tìm thấy ô ngày chứa lịch ${title}`);
  return day;
}
async function openDay(title: string) {
  const day = await findDay(title);
  expect(day).toBeVisible();
  await userEvent.click(day);
  return within(screen.getByRole("main")).getByRole("complementary");
}
async function findAction(text: string) {
  await screen.findByText(text, { exact: true }, { timeout: 5000 });
  const button = screen
    .getAllByRole("button", { hidden: true })
    .find(
      (element) =>
        element.tagName === "BUTTON" &&
        within(element).queryByText(text, { exact: true }),
    );
  if (!button) throw new Error(`Không tìm thấy nút ${text}`);
  expect(button).toHaveAccessibleName(text);
  expect(button).toBeVisible();
  return button;
}
async function openDetail(kind: EventType = "meeting", title = titleFor(kind)) {
  const panel = await openDay(title);
  await userEvent.click(within(panel).getByText(new RegExp(title), {}));
  return screen.findByRole(
    "dialog",
    {
      name: kind === "meeting" ? "Chi tiết lịch họp" : "Chi tiết lịch sự kiện",
    },
    { timeout: 5000 },
  );
}
async function openEdit(kind: EventType = "meeting") {
  const dialog = await openDetail(kind);
  // Bọc microtask đọc cache của CalendarEdit trong act ngay sau click điều hướng.
  userEvent.click(
    within(dialog).getByRole("button", { hidden: true, name: "Chỉnh sửa" }),
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await screen.findByRole(
    "heading",
    {
      name:
        kind === "meeting" ? "Chỉnh sửa lịch họp" : "Chỉnh sửa lịch sự kiện",
    },
    { timeout: 5000 },
  );
  await within(
    await screen.findByRole("table", {}, { timeout: 5000 }),
  ).findByText("DN001", {}, { timeout: 5000 });
}
async function attendeeRow(code: string) {
  const table = within(await screen.findByRole("table", {}, { timeout: 5000 }));
  await table.findByText(code, { exact: true }, { timeout: 5000 });
  const row = table
    .getAllByRole("row")
    .find((element) => within(element).queryByText(code, { exact: true }));
  if (!row) throw new Error(`Không tìm thấy hàng người tham dự ${code}`);
  return row;
}
async function replaceText(element: HTMLElement, value: string) {
  await userEvent.clear(element);
  if (value) await userEvent.paste(element, value);
}
async function setTime(index: number, date: Date) {
  const main = within(screen.getByRole("main"));
  await replaceText(
    main.getAllByPlaceholderText("Giờ")[index],
    String(date.getHours()),
  );
  await replaceText(
    main.getAllByPlaceholderText("Phút")[index],
    String(date.getMinutes()).padStart(2, "0"),
  );
  fireEvent.change(
    main.getAllByLabelText("Chọn ngày", { selector: "input" })[index],
    { target: { value: dateKey(date) } },
  );
}
async function fillForm(
  kind: EventType = "meeting",
  title = "Lịch vừa tạo qua giao diện",
) {
  await screen.findByRole(
    "heading",
    {
      name: kind === "meeting" ? "Thêm lịch họp mới" : "Thêm lịch sự kiện mới",
    },
    { timeout: 5000 },
  );
  await userEvent.paste(
    screen.getByRole("textbox", {
      name: kind === "meeting" ? /^Người chủ trì/ : /^Người tổ chức/,
    }),
    "  Nguyễn Minh An  ",
  );
  await userEvent.paste(
    screen.getByRole("textbox", { name: /^Tiêu đề/ }),
    title,
  );
  await userEvent.paste(
    screen.getByRole("textbox", { name: /^Địa điểm/ }),
    "  Phòng Trúc  ",
  );
  await userEvent.paste(
    screen.getByRole("textbox", {
      name: kind === "meeting" ? "Nội dung cuộc họp" : "Nội dung sự kiện",
    }),
    "  Trao đổi kế hoạch  ",
  );
  await setTime(0, futureStart);
  await setTime(1, futureEnd);
}
async function openCancelDialog() {
  await userEvent.click(
    screen.getByRole("button", { hidden: true, name: "Hủy lịch" }),
  );
  return screen.findByRole(
    "dialog",
    { name: /Bạn có chắc chắn muốn hủy lịch/ },
    { timeout: 5000 },
  );
}

describe("IT-CAL-01 – lịch tháng, loại lịch và chi tiết", () => {
  test("IT-CAL-01-INVALID-RESPONSE: response không phải mảng phải báo lỗi thay vì biến thành tháng rỗng", async () => {
    server.use(
      http.get("/api/Meeting/:month/:year/:memberCode/:type", () =>
        HttpResponse.json({ items: [] }),
      ),
    );
    mountCalendar("/calendar/meetings");
    await screen.findByText(
      "Dữ liệu danh sách lịch không hợp lệ.",
      {},
      { timeout: 5000 },
    );
    expect(screen.getByRole("status", { hidden: true })).toHaveTextContent(
      "Dữ liệu danh sách lịch không hợp lệ.",
    );
    expect(api.posts).toEqual([]);
  });
  test("IT-CAL-01-LOAD: gộp hai loại qua đúng month/year/All, không gọi Event API", async () => {
    mountCalendar();
    expect(await findDay(titleFor("meeting"))).toHaveTextContent(
      titleFor("event"),
    );
    expect(api.reads).toEqual(
      expect.arrayContaining([
        {
          month: currentMonth,
          year: currentYear,
          memberCode: "All",
          type: "meeting",
        },
        {
          month: currentMonth,
          year: currentYear,
          memberCode: "All",
          type: "event",
        },
      ]),
    );
    expect(api.reads).toHaveLength(2);
    expect(api.eventRequests).toEqual([]);
    await waitFor(
      () =>
        expect(
          api.searches.some((url) => url.pathname.endsWith("/1/1000")),
        ).toBe(true),
      { timeout: 5000 },
    );
    expect(await findAction("Thêm lịch họp")).toBeInTheDocument();
    expect(await findAction("Thêm lịch sự kiện")).toBeInTheDocument();
  });

  test("IT-CAL-01-TABS: đổi sang sự kiện bỏ chọn ngày và chỉ tải meetingType event", async () => {
    mountCalendar("/calendar/meetings");
    await openDay(titleFor("meeting"));
    const main = within(screen.getByRole("main"));
    await userEvent.click(main.getByRole("link", { name: "Lịch sự kiện" }));
    expect(
      await main.findByText(
        new RegExp(titleFor("event")),
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(
      main.queryByText(new RegExp(titleFor("meeting")), {}),
    ).not.toBeInTheDocument();
    expect(main.queryByRole("complementary")).not.toBeInTheDocument();
    expect(screen.queryByText("Thêm lịch họp", {})).not.toBeInTheDocument();
    expect(api.reads.map((read) => read.type)).toEqual(["meeting", "event"]);
  });

  test("IT-CAL-01-MONTH-YEAR-RACE: phản hồi tháng/năm cũ không ghi đè bộ lọc mới", async () => {
    const gate = deferred(),
      finished = deferred();
    const nextMonth = currentMonth === 12 ? 11 : currentMonth + 1;
    const nextDate = new Date(currentYear + 1, nextMonth - 1, 15, 10);
    const newest = makeMeeting("meeting", {
      meetingId: 990,
      meetingTitle: "Lịch năm mới đúng bộ lọc",
      meetingStart: nextDate.toISOString(),
    });
    let oldRequested = false;
    server.use(
      http.get(
        "/api/Meeting/:month/:year/:memberCode/:type",
        async ({ params }) => {
          const month = Number(params.month),
            year = Number(params.year);
          if (month === currentMonth && year === currentYear) {
            oldRequested = true;
            try {
              await gate.promise;
              return HttpResponse.json([makeMeeting()]);
            } finally {
              finished.resolve();
            }
          }
          return HttpResponse.json(
            month === nextMonth && year === currentYear + 1 ? [newest] : [],
          );
        },
      ),
    );
    mountCalendar("/calendar/meetings");
    try {
      await waitFor(() => expect(oldRequested).toBe(true), { timeout: 5000 });
      await showMonth(nextDate);
      expect(
        await within(screen.getByRole("main")).findByText(
          /Lịch năm mới đúng bộ lọc/,
          {},
          { timeout: 5000 },
        ),
      ).toBeInTheDocument();
    } finally {
      await act(async () => {
        gate.resolve();
        if (oldRequested) await finished.promise;
      });
    }
    const main = within(screen.getByRole("main"));
    expect(main.getByLabelText("Năm", {})).toHaveTextContent(
      String(currentYear + 1),
    );
    expect(main.getByLabelText("Tháng", {})).toHaveTextContent(
      String(nextMonth).padStart(2, "0"),
    );
    expect(main.getByText(/Lịch năm mới đúng bộ lọc/, {})).toBeInTheDocument();
    expect(
      main.queryByText(new RegExp(titleFor("meeting")), {}),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("IT-CAL-01-DETAIL: ngày mở đúng chi tiết, map người tham dự, danh mục và email ngoài", async () => {
    api = setupCalendarApi([
      makeMeeting("meeting", {
        meetingOptions: ["DN001", "MISSING", "outside@example.test"],
      }),
    ]);
    mountCalendar("/calendar/meetings");
    const dialog = await openDetail();
    expect(within(dialog).getByText("Phòng Hoa Sen")).toBeInTheDocument();
    expect(within(dialog).getByText("Ban điều phối")).toBeInTheDocument();
    const table = within(dialog).getByRole("table");
    const row = await within(table).findByRole(
      "row",
      { name: /DN001/ },
      { timeout: 5000 },
    );
    expect(
      await within(row).findByText(
        "member1@example.test",
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(
      await within(row).findByText("Phần mềm", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(within(row).getByText("Chưa xác nhận")).toBeInTheDocument();
    expect(
      within(table).getByRole("row", { name: /MISSING/ }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText("outside@example.test"),
    ).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test.each([
    {
      boundary: "LEAP-DAY",
      start: new Date(leapYear, 1, 28, 23),
      duration: 26 * 60,
      days: 3,
      endDay: "01/03",
      endYear: leapYear,
    },
    {
      boundary: "COMMON-FEBRUARY",
      start: new Date(leapYear + 1, 1, 28, 23),
      duration: 120,
      days: 2,
      endDay: "01/03",
      endYear: leapYear + 1,
    },
    {
      boundary: "MONTH-END",
      start: new Date(currentYear, 3, 30, 23),
      duration: 120,
      days: 2,
      endDay: "01/05",
      endYear: currentYear,
    },
    {
      boundary: "YEAR-END",
      start: new Date(currentYear, 11, 31, 23),
      duration: 120,
      days: 2,
      endDay: "01/01",
      endYear: currentYear + 1,
    },
  ])(
    "IT-CAL-01-DATES-$boundary: trải lịch qua đúng ngày và tính giờ kết thúc từ duration",
    async ({ start, duration, days, endDay, endYear }) => {
      const title = "Lịch đi qua ranh giới ngày";
      api = setupCalendarApi([
        makeMeeting("meeting", {
          meetingTitle: title,
          meetingStart: start.toISOString(),
          meetingDuration: duration,
        }),
      ]);
      mountCalendar("/calendar/meetings");
      await showMonth(start);
      const main = within(screen.getByRole("main"));
      const eventDays = await main.findAllByText(
        new RegExp(title),
        {},
        { timeout: 5000 },
      );
      expect(eventDays).toHaveLength(days);
      expect(
        main
          .getAllByRole("button", { hidden: true })
          .filter((element) => element.tagName === "DIV"),
      ).toHaveLength(42);
      await userEvent.click(eventDays[days - 1]);
      const panel = main.getByRole("complementary");
      await userEvent.click(within(panel).getByText(new RegExp(title), {}));
      const dialog = await screen.findByRole(
        "dialog",
        { name: "Chi tiết lịch họp" },
        { timeout: 5000 },
      );
      expect(
        within(dialog).getByText(`01:00 - ${endDay}/${endYear}`),
      ).toBeInTheDocument();
      expect(
        api.reads.some(
          (read) =>
            read.month === start.getMonth() + 1 &&
            read.year === start.getFullYear(),
        ),
      ).toBe(true);
    },
  );

  test("IT-CAL-01-EMPTY-DAY: lịch rỗng vẫn chọn được ngày và báo không có lịch", async () => {
    api = setupCalendarApi([]);
    mountCalendar("/calendar/meetings");
    await waitFor(() => expect(api.reads).toHaveLength(1), { timeout: 5000 });
    const main = within(await screen.findByRole("main", {}, { timeout: 5000 }));
    const day = main
      .getAllByRole("button", { hidden: true })
      .find((button) => button.tagName === "DIV");
    expect(day).toBeDefined();
    await userEvent.click(day!);
    expect(
      within(main.getByRole("complementary")).getByText(
        "Không có lịch trong ngày",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("IT-CAL-01-GET-ERROR: một loại lỗi không hiển thị lịch tổng thành công một phần", async () => {
    server.use(
      http.get(
        "/api/Meeting/:month/:year/:memberCode/event",
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    mountCalendar();
    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Lấy danh sách lịch thất bại");
    const main = within(screen.getByRole("main"));
    expect(
      main.queryByText(new RegExp(titleFor("meeting")), {}),
    ).not.toBeInTheDocument();
    expect(
      main.queryByText(new RegExp(titleFor("event")), {}),
    ).not.toBeInTheDocument();
  });

  test("IT-CAL-01-DAY-SPACE: Space trên ngày có role button phải mở panel", async () => {
    mountCalendar("/calendar/meetings");
    const main = within(await screen.findByRole("main", {}, { timeout: 5000 }));
    const day = await findDay(titleFor("meeting"));
    day.focus();
    await userEvent.keyboard(" ");
    // Regression: DayCell.tsx chỉ xử lý Enter, thiếu Space của role=button.
    expect(main.queryAllByRole("complementary")).toHaveLength(1);
  });

  test("IT-CAL-01-PANEL-SPACE: Space trên lịch trong panel phải mở đúng chi tiết", async () => {
    mountCalendar("/calendar/meetings");
    const panel = await openDay(titleFor("meeting"));
    const item = within(panel).getByRole("button", {
      name: new RegExp(titleFor("meeting")),
    });
    item.focus();
    await userEvent.keyboard(" ");
    await waitFor(
      () => expect(screen.queryAllByRole("dialog")).toHaveLength(1),
      { timeout: 5000 },
    );
    expect(
      screen.getByRole("dialog", { name: "Chi tiết lịch họp" }),
    ).toHaveTextContent(titleFor("meeting"));
  });
});

describe("IT-CAL-02 – tạo lịch qua form, service và MSW", () => {
  test.each(["meeting", "event"] as const)(
    "IT-CAL-02-CREATE-%s: đúng loại/payload, lưu rồi tải lại lịch",
    async (kind) => {
      const { router } = mountCalendar();
      await userEvent.click(
        await findAction(
          kind === "meeting" ? "Thêm lịch họp" : "Thêm lịch sự kiện",
        ),
      );
      await fillForm(kind);
      const table = screen.getByRole("table");
      await userEvent.click(
        within(
          await within(table).findByRole(
            "row",
            { name: /DN001/ },
            { timeout: 5000 },
          ),
        ).getByRole("checkbox"),
      );
      await userEvent.paste(
        screen.getByPlaceholderText("Nhập email"),
        " invited@example.test ",
      );
      await userEvent.click(
        screen.getByRole("button", { hidden: true, name: "Thêm" }),
      );
      await waitFor(
        () => expect(router.state.location.pathname).toBe(listPath(kind)),
        { timeout: 5000 },
      );
      await showMonth(futureStart);
      expect(
        await within(screen.getByRole("main")).findByText(
          /Lịch vừa tạo qua giao diện/,
          {},
          { timeout: 5000 },
        ),
      ).toBeInTheDocument();
      expect(api.posts).toEqual([
        {
          meetingId: 0,
          meetingTitle: "Lịch vừa tạo qua giao diện",
          meetingStart: futureStart.toISOString(),
          meetingDuration: 90,
          meetingOrganizer: "Nguyễn Minh An",
          meetingLocation: "Phòng Trúc",
          meetingAbstraction: "Trao đổi kế hoạch",
          meetingType: kind,
          meetingOptions: ["DN001", "invited@example.test"],
        },
      ]);
      const detail = await openDetail(kind, "Lịch vừa tạo qua giao diện");
      expect(within(detail).getByText("Phòng Trúc")).toBeInTheDocument();
      expect(
        within(detail).getByText("invited@example.test"),
      ).toBeInTheDocument();
    },
  );

  test("IT-CAL-02-REQUIRED: submit trống báo đủ trường bắt buộc, không POST", async () => {
    mountCalendar("/calendar/meetings/create");
    await screen.findByRole(
      "heading",
      { name: "Thêm lịch họp mới" },
      { timeout: 5000 },
    );
    await userEvent.click(
      screen.getByRole("button", { hidden: true, name: "Thêm" }),
    );
    for (const message of [
      "Vui lòng nhập người chủ trì",
      "Vui lòng nhập tiêu đề",
      "Vui lòng nhập địa điểm",
      "Vui lòng nhập thời gian bắt đầu",
      "Vui lòng nhập thời gian kết thúc",
    ]) {
      expect(screen.getByText(message)).toHaveAttribute("role", "alert");
    }
    expect(api.posts).toEqual([]);
  });

  test.each([
    ["PAST", "Thời gian bắt đầu phải từ hiện tại trở đi"],
    ["END", "Thời gian kết thúc phải sau thời gian bắt đầu"],
    ["HOUR", "Giờ (0-23) hoặc phút (0-59) không hợp lệ"],
  ])(
    "IT-CAL-02-TIME-%s: chặn thời gian sai trước khi gọi API",
    async (scenario, message) => {
      mountCalendar("/calendar/meetings/create");
      await fillForm();
      if (scenario === "PAST")
        await setTime(0, new Date(futureStart.getTime() - 4 * 86400000));
      if (scenario === "END") await setTime(1, futureStart);
      if (scenario === "HOUR")
        await replaceText(screen.getAllByPlaceholderText("Giờ")[0], "24");
      await userEvent.click(
        screen.getByRole("button", { hidden: true, name: "Thêm" }),
      );
      expect(screen.getByText(message)).toHaveAttribute("role", "alert");
      expect(api.posts).toEqual([]);
    },
  );

  test("IT-CAL-02-EMAIL: email sai chặn submit, sửa đúng và trùng hoa/thường chỉ gửi một", async () => {
    mountCalendar("/calendar/meetings/create");
    await fillForm();
    const email = screen.getByPlaceholderText("Nhập email");
    await userEvent.paste(email, "sai-email");
    await userEvent.click(
      screen.getByRole("button", { hidden: true, name: "Thêm" }),
    );
    expect(screen.getByText("Email không hợp lệ")).toHaveAttribute(
      "role",
      "alert",
    );
    expect(api.posts).toEqual([]);
    await replaceText(email, " valid@example.test ");
    await userEvent.click(screen.getByText(/Thêm email/, {}));
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes[checkboxes.length - 1]).toBeChecked();
    await userEvent.paste(
      screen.getAllByPlaceholderText("Nhập email")[1],
      "VALID@EXAMPLE.TEST",
    );
    await userEvent.click(
      screen.getByRole("button", { hidden: true, name: "Thêm" }),
    );
    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Đã thêm");
    await waitFor(() => expect(api.posts).toHaveLength(1), { timeout: 5000 });
    await screen.findByLabelText("Tháng", {}, { timeout: 5000 });
    expect(api.posts[0].meetingOptions).toEqual(["valid@example.test"]);
  });

  test("IT-CAL-02-ATTENDEES: chọn tất cả chọn đủ mọi trang, bỏ chọn bỏ hết mọi trang và giữ lựa chọn khi lọc", async () => {
    api = setupCalendarApi(
      [],
      Array.from({ length: 7 }, (_, index) => makeMember(index + 1)),
    );
    const { router } = mountCalendar("/calendar/meetings/create");
    await fillForm();
    const table = screen.getByRole("table");
    await within(table).findByText("DN001", {}, { timeout: 5000 });
    const clickSelectAllAndWait = async (expectedText: RegExp) => {
      const headerCheckbox = within(table).getAllByRole(
        "checkbox",
      )[0] as HTMLInputElement;
      await act(async () => {
        headerCheckbox.click();
        const deadline = Date.now() + 5000;
        do {
          await new Promise((resolve) => setTimeout(resolve, 10));
        } while (headerCheckbox.disabled && Date.now() < deadline);
      });
      await waitFor(
        () => expect(screen.getAllByText(expectedText).length).toBeGreaterThan(0),
        { timeout: 5000 },
      );
    };
    await clickSelectAllAndWait(/^Đã chọn 7$/);
    expect(screen.getAllByText(/^Đã chọn 7$/).length).toBeGreaterThan(0);
    await userEvent.click(
      within(screen.getByRole("navigation", { name: "Phân trang" })).getByRole(
        "button",
        { hidden: true, name: "2" },
      ),
    );
    await waitFor(
      () => expect(router.state.location.search).toContain("page=2"),
      { timeout: 5000 },
    );
    await waitFor(
      () =>
        expect(api.searches.some((url) => url.pathname.endsWith("/2/6"))).toBe(
          true,
        ),
      { timeout: 5000 },
    );
    const last = await attendeeRow("DN007");
    expect(within(last).getByRole("checkbox")).toBeChecked();
    expect(within(table).getAllByRole("checkbox")[0]).toBeChecked();
    await clickSelectAllAndWait(/^Đã chọn 0$/);
    expect(within(last).getByRole("checkbox")).not.toBeChecked();
    expect(screen.getAllByText(/^Đã chọn 0$/).length).toBeGreaterThan(0);
    await clickSelectAllAndWait(/^Đã chọn 7$/);
    expect(screen.getAllByText(/^Đã chọn 7$/).length).toBeGreaterThan(0);
    const search = screen.getByPlaceholderText("Từ khóa");
    await userEvent.paste(search, "Thành viên 1");
    fireEvent.keyDown(search, { key: "Enter" });
    await waitFor(
      () => expect(router.state.location.search).not.toContain("page=2"),
      { timeout: 5000 },
    );
    const first = await attendeeRow("DN001");
    expect(within(first).getByRole("checkbox")).toBeChecked();
    await selectFilter("Lĩnh vực", "Phần mềm");
    await waitFor(
      () =>
        expect(
          api.searches.some(
            (url) =>
              decodeURIComponent(url.pathname).includes("/2/SW/") &&
              url.searchParams.get("searchText") === "Thành viên 1",
          ),
        ).toBe(true),
      { timeout: 5000 },
    );
    expect(router.state.location.search).toContain("field=SW");
    await userEvent.click(
      screen.getByRole("button", { hidden: true, name: "Thêm" }),
    );
    expect(
      await screen.findByRole("status", {}, { timeout: 5000 }),
    ).toHaveTextContent("Đã thêm");
    await waitFor(
      () => expect(router.state.location.pathname).toBe("/calendar/meetings"),
      { timeout: 5000 },
    );
    await screen.findByLabelText("Tháng", {}, { timeout: 5000 });
    expect(api.posts[0].meetingOptions).toEqual(
      Array.from({ length: 7 }, (_, index) => makeMember(index + 1).loginCode),
    );
  });

  test.each(["false", "error"] as const)(
    "IT-CAL-02-POST-%s: giữ form và không ghi store khi lưu thất bại",
    async (result) => {
      api.postResult = result;
      const initialSize = api.store.size;
      const { router } = mountCalendar("/calendar/events/create");
      await fillForm("event");
      await userEvent.click(
        screen.getByRole("button", { hidden: true, name: "Thêm" }),
      );
      expect(
        await screen.findByRole("status", {}, { timeout: 5000 }),
      ).toHaveTextContent("Thêm lịch thất bại");
      expect(router.state.location.pathname).toBe("/calendar/events/create");
      expect(screen.getByRole("textbox", { name: /^Tiêu đề/ })).toHaveValue(
        "Lịch vừa tạo qua giao diện",
      );
      expect(
        screen.getByRole("button", { hidden: true, name: "Thêm" }),
      ).toBeEnabled();
      expect(api.posts).toHaveLength(1);
      expect(api.store.size).toBe(initialSize);
      expect(screen.queryByText(/Đã thêm/)).not.toBeInTheDocument();
    },
  );

  test("IT-CAL-02-POST-PENDING: double click chỉ gửi một POST, chờ server rồi mới rời form", async () => {
    const gate = deferred();
    api.postGate = gate.promise;
    const { router } = mountCalendar("/calendar/meetings/create");
    await fillForm();
    try {
      await userEvent.dblClick(
        screen.getByRole("button", { hidden: true, name: "Thêm" }),
      );
      await waitFor(() => expect(api.posts).toHaveLength(1), { timeout: 5000 });
      expect(
        screen.getByRole("button", { hidden: true, name: "Thêm" }),
      ).toBeDisabled();
      expect(router.state.location.pathname).toBe("/calendar/meetings/create");
      expect(api.store.size).toBe(2);
    } finally {
      await act(async () => {
        gate.resolve();
      });
    }
    await waitFor(
      () => expect(router.state.location.pathname).toBe("/calendar/meetings"),
      { timeout: 5000 },
    );
    expect(api.posts).toHaveLength(1);
    expect(api.store.size).toBe(3);
  });
});

describe("IT-CAL-02 – chỉnh sửa, hủy lịch và cache", () => {
  test.each(["meeting", "event"] as const)(
    "IT-CAL-02-EDIT-%s: modal tạo cache, prefill và PUT đúng ID/loại",
    async (kind) => {
      const { router } = mountCalendar(listPath(kind));
      await openEdit(kind);
      expect(screen.getByRole("textbox", { name: /^Tiêu đề/ })).toHaveValue(
        titleFor(kind),
      );
      expect(
        screen.queryByRole("textbox", { name: "Mã chương trình" }),
      ).not.toBeInTheDocument();
      expect(
        within(
          within(screen.getByRole("table")).getByRole("row", { name: /DN001/ }),
        ).getByRole("checkbox"),
      ).toBeChecked();
      expect(screen.getAllByPlaceholderText("Nhập email")[0]).toHaveValue(
        "outside@example.test",
      );
      await replaceText(
        screen.getByRole("textbox", { name: /^Tiêu đề/ }),
        "Lịch đã cập nhật",
      );
      await userEvent.click(
        screen.getByRole("button", { hidden: true, name: "Cập nhật" }),
      );
      await waitFor(
        () => expect(router.state.location.pathname).toBe(listPath(kind)),
        { timeout: 5000 },
      );
      expect(
        await within(screen.getByRole("main")).findByText(
          /Lịch đã cập nhật/,
          {},
          { timeout: 5000 },
        ),
      ).toBeInTheDocument();
      const id = kind === "meeting" ? 901 : 902;
      expect(api.puts).toEqual([
        {
          id,
          body: { ...makeMeeting(kind), meetingTitle: "Lịch đã cập nhật" },
        },
      ]);
      expect(api.store.get(id)?.meetingTitle).toBe("Lịch đã cập nhật");
    },
  );

  test.each(["false", "error"] as const)(
    "IT-CAL-02-PUT-%s: cập nhật thất bại giữ dữ liệu form và lịch cũ",
    async (result) => {
      api.putResult = result;
      const { router } = mountCalendar("/calendar/meetings");
      await openEdit();
      await replaceText(
        screen.getByRole("textbox", { name: /^Tiêu đề/ }),
        "Tiêu đề chưa lưu",
      );
      await userEvent.click(
        screen.getByRole("button", { hidden: true, name: "Cập nhật" }),
      );
      expect(
        await screen.findByRole("status", {}, { timeout: 5000 }),
      ).toHaveTextContent("Cập nhật thất bại");
      await waitFor(
        () =>
          expect(
            screen.getByRole("button", { hidden: true, name: "Cập nhật" }),
          ).toBeEnabled(),
        { timeout: 5000 },
      );
      expect(router.state.location.pathname).toBe(
        "/calendar/meetings/901/edit",
      );
      expect(screen.getByRole("textbox", { name: /^Tiêu đề/ })).toHaveValue(
        "Tiêu đề chưa lưu",
      );
      expect(api.puts).toHaveLength(1);
      expect(api.store.get(901)?.meetingTitle).toBe(titleFor("meeting"));
      expect(
        JSON.parse(sessionStorage.getItem("calendar:meeting:901") || "null"),
      ).toMatchObject({ title: titleFor("meeting") });
    },
  );

  test.each(["meeting", "event"] as const)(
    "IT-CAL-02-DELETE-%s: xác nhận xóa đúng ID rồi tải lại đúng loại",
    async (kind) => {
      const survivorTitle = "Lịch cần giữ sau khi xóa";
      api = setupCalendarApi([
        makeMeeting(kind),
        makeMeeting(kind, { meetingId: 903, meetingTitle: survivorTitle }),
      ]);
      const { router } = mountCalendar(listPath(kind));
      await openEdit(kind);
      const readsBefore = api.reads.length;
      const dialog = await openCancelDialog();
      await userEvent.click(
        within(dialog).getByRole("button", { hidden: true, name: "Đồng ý" }),
      );
      expect(
        await screen.findByRole("status", {}, { timeout: 5000 }),
      ).toHaveTextContent(`Đã hủy ${titleFor(kind)}`);
      await waitFor(
        () => expect(router.state.location.pathname).toBe(listPath(kind)),
        { timeout: 5000 },
      );
      await screen.findByLabelText("Tháng", {}, { timeout: 5000 });
      await waitFor(
        () => expect(api.reads.length).toBeGreaterThan(readsBefore),
        { timeout: 5000 },
      );
      expect(
        await within(screen.getByRole("main")).findByText(
          new RegExp(survivorTitle),
          {},
          { timeout: 5000 },
        ),
      ).toBeInTheDocument();
      expect(api.deletes).toEqual([kind === "meeting" ? 901 : 902]);
      expect(api.store.has(kind === "meeting" ? 901 : 902)).toBe(false);
      expect(api.store.has(903)).toBe(true);
      expect(
        within(screen.getByRole("main")).queryByText(
          new RegExp(titleFor(kind)),
          {},
        ),
      ).not.toBeInTheDocument();
    },
  );

  test("IT-CAL-02-DELETE-CANCEL: Hủy xác nhận không DELETE; Huỷ form quay lại lịch", async () => {
    const { router } = mountCalendar("/calendar/meetings");
    await openEdit();
    const dialog = await openCancelDialog();
    await userEvent.click(
      within(dialog).getByRole("button", { hidden: true, name: "Hủy" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.deletes).toEqual([]);
    await userEvent.click(
      screen.getByRole("button", { hidden: true, name: "Huỷ" }),
    );
    await waitFor(
      () => expect(router.state.location.pathname).toBe("/calendar/meetings"),
      { timeout: 5000 },
    );
    expect(api.puts).toEqual([]);
    expect(api.store.has(901)).toBe(true);
  });

  test.each(["false", "error"] as const)(
    "IT-CAL-02-DELETE-%s: hủy thất bại đóng xác nhận nhưng giữ lịch và trang sửa",
    async (result) => {
      api.deleteResult = result;
      const { router } = mountCalendar("/calendar/meetings");
      await openEdit();
      const dialog = await openCancelDialog();
      await userEvent.click(
        within(dialog).getByRole("button", { hidden: true, name: "Đồng ý" }),
      );
      expect(
        await screen.findByRole("status", {}, { timeout: 5000 }),
      ).toHaveTextContent("Hủy lịch thất bại");
      await waitFor(
        () => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
        { timeout: 5000 },
      );
      expect(router.state.location.pathname).toBe(
        "/calendar/meetings/901/edit",
      );
      expect(api.deletes).toEqual([901]);
      expect(api.store.has(901)).toBe(true);
      expect(screen.queryByText(/Đã hủy/)).not.toBeInTheDocument();
    },
  );

  test("IT-CAL-02-DELETE-PENDING: nhấn Đồng ý hai lần chỉ được gửi một DELETE", async () => {
    const gate = deferred();
    api.deleteGate = gate.promise;
    const { router } = mountCalendar("/calendar/meetings");
    await openEdit();
    const dialog = await openCancelDialog();
    try {
      await userEvent.dblClick(
        within(dialog).getByRole("button", { hidden: true, name: "Đồng ý" }),
      );
      await waitFor(() => expect(api.deletes.length).toBeGreaterThan(0), {
        timeout: 5000,
      });
      // Regression: CalendarEdit không khóa confirmation/handler khi DELETE đang chờ.
      expect(api.deletes).toEqual([901]);
      expect(
        within(dialog).getByRole("button", { hidden: true, name: "Đồng ý" }),
      ).toBeDisabled();
    } finally {
      await act(async () => {
        gate.resolve();
      });
      await waitFor(
        () => expect(router.state.location.pathname).toBe("/calendar/meetings"),
        { timeout: 5000 },
      );
    }
  });

  test("IT-CAL-02-COLD-EDIT: URL lạnh không có cache vẫn tải trực tiếp từ GET /api/Meeting/:id", async () => {
    mountCalendar("/calendar/meetings/901/edit");
    const titleInput = await screen.findByRole(
      "textbox",
      { name: /^Tiêu đề/ },
      { timeout: 5000 },
    );
    expect(titleInput).toHaveValue("Họp điều phối Calendar");
    expect(api.detailReads).toEqual([901]);
    expect(api.reads).toEqual([]);
    expect(
      screen.getByRole("button", { hidden: true, name: "Cập nhật" }),
    ).toBeInTheDocument();
  });

  test("IT-CAL-02-NOT-FOUND-EDIT: ID không tồn tại (404) báo không tìm thấy lịch", async () => {
    mountCalendar("/calendar/meetings/999/edit");
    expect(
      await screen.findByText("Không tìm thấy lịch", {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(api.detailReads).toEqual([999]);
    expect(
      screen.queryByRole("button", { hidden: true, name: "Cập nhật" }),
    ).not.toBeInTheDocument();
    expect(api.puts).toEqual([]);
  });

  test("IT-CAL-02-STALE-CACHE: mở lại URL sửa sau PUT phải giữ dữ liệu vừa lưu", async () => {
    const { router } = mountCalendar("/calendar/meetings");
    await openEdit();
    await replaceText(
      screen.getByRole("textbox", { name: /^Tiêu đề/ }),
      "Dữ liệu mới phải được giữ",
    );
    await userEvent.click(
      screen.getByRole("button", { hidden: true, name: "Cập nhật" }),
    );
    await waitFor(() => expect(api.puts).toHaveLength(1), { timeout: 5000 });
    await waitFor(
      () => expect(router.state.location.pathname).toBe("/calendar/meetings"),
      { timeout: 5000 },
    );
    await findDay("Dữ liệu mới phải được giữ");
    expect(api.store.get(901)?.meetingTitle).toBe("Dữ liệu mới phải được giữ");
    await act(async () => {
      await router.navigate("/calendar/meetings/901/edit");
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    // Regression: cacheMeeting chỉ được gọi từ modal, PUT không cập nhật/xóa cache.
    expect(
      await screen.findByRole(
        "textbox",
        { name: /^Tiêu đề/ },
        { timeout: 5000 },
      ),
    ).toHaveValue("Dữ liệu mới phải được giữ");
  });
});

describe("IT-CAL-01 – quyền truy cập và trạng thái", () => {
  test.each([
    ["/calendar/meetings", ["11.3", "11.4"]],
    ["/calendar/events/create", ["11.1", "11.3"]],
    ["/calendar/meetings/901/edit", ["11.1", "11.2", "11.4"]],
  ])(
    "IT-CAL-01-GUARD-%s: thiếu quyền tương ứng bị chặn trước API nghiệp vụ",
    async (path, permisions) => {
      mountCalendar(path as string, {
        ...calendarUser,
        permisions: permisions as string[],
      });
      expect(
        await screen.findByText("Trang không có quyền", {}, { timeout: 5000 }),
      ).toBeInTheDocument();
      expect(api.reads).toEqual([]);
      expect(api.searches).toEqual([]);
      expect(api.posts).toEqual([]);
      expect(api.puts).toEqual([]);
    },
  );

  test("IT-CAL-01-VIEWER: chỉ có 11.1 xem chi tiết nhưng không có Thêm/Chỉnh sửa", async () => {
    mountCalendar("/calendar/meetings", {
      ...calendarUser,
      permisions: ["11.1"],
    });
    const dialog = await openDetail();
    expect(
      within(dialog).queryByRole("button", { hidden: true, name: "Chỉnh sửa" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Thêm lịch họp", {})).not.toBeInTheDocument();
    expect(screen.queryByText("Thêm lịch sự kiện", {})).not.toBeInTheDocument();
  });

  test("IT-CAL-01-NO-CANCEL-PERMISSION: có 11.3 vẫn không được hủy nếu thiếu 11.2", async () => {
    mountCalendar("/calendar/meetings", {
      ...calendarUser,
      permisions: ["11.1", "11.3"],
    });
    await openEdit();
    expect(
      screen.getByRole("button", { hidden: true, name: "Cập nhật" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { hidden: true, name: "Hủy lịch" }),
    ).not.toBeInTheDocument();
    expect(api.deletes).toEqual([]);
  });

  test("IT-CAL-01-ONGOING: đang diễn ra không có Chỉnh sửa dù đủ quyền", async () => {
    const start = new Date(Date.now() - 5 * 60000);
    api = setupCalendarApi([
      makeMeeting("meeting", {
        meetingStart: start.toISOString(),
        meetingDuration: 60,
      }),
    ]);
    mountCalendar("/calendar/meetings");
    await showMonth(start);
    const dialog = await openDetail();
    expect(within(dialog).getByText("Đang diễn ra")).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { hidden: true, name: "Chỉnh sửa" }),
    ).not.toBeInTheDocument();
    expect(api.puts).toEqual([]);
  });

  test.each(["/calendar", "/calendar/meetings", "/calendar/events"])(
    "IT-CAL-LOADING (%s): hiển thị lớp phủ mờ cùng spinner và chữ khi đang tải lịch rồi tắt khi xong",
    async (path) => {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      server.use(
        http.get("/api/Meeting/:month/:year/:memberCode/:type", async () => {
          await gate;
          return HttpResponse.json([]);
        }),
      );

      mountCalendar(path);
      const overlay = await screen.findByLabelText("Đang tải dữ liệu");
      expect(within(overlay).getByText("Đang tải dữ liệu...")).toBeVisible();

      release();
      await waitFor(() =>
        expect(
          screen.queryByLabelText("Đang tải dữ liệu"),
        ).not.toBeInTheDocument(),
      );
    },
  );

  test("IT-CAL-SINGLE-TOAST: khi cả danh sách người tham dự và lịch đều lỗi chỉ thông báo 1 toast", async () => {
    server.use(
      http.get("/api/Search/*", () => new HttpResponse(null, { status: 500 })),
      http.get(
        "/api/Meeting/:month/:year/:memberCode/:type",
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    mountCalendar("/calendar/meetings");
    const toasts = await screen.findAllByRole("status");
    expect(toasts).toHaveLength(1);
    expect(toasts[0]).toHaveTextContent("Lấy danh sách lịch thất bại");
  });

  test("IT-CAL-03-ATTENDANCE-STATUS: chi tiết lịch hiển thị đủ 3 trạng thái Tham gia / Chưa xác nhận / Không tham gia", async () => {
    api = setupCalendarApi(
      [
        makeMeeting("meeting", {
          meetingOptions: ["KH01", "KH02", "KH03"],
          joinMeetings: [
            { memberCode: "KH01", meetingId: 901, status: "Confirmed" },
            { memberCode: "KH02", meetingId: 901, status: "Declined" },
            { memberCode: "KH03", meetingId: 901, status: "Pending" },
          ],
        }),
      ],
      [makeMember(1), makeMember(2), makeMember(3)],
    );
    mountCalendar("/calendar/meetings");
    const dialog = await openDetail();
    const table = within(dialog).getByRole("table");
    expect(within(table).getByText("Tham gia")).toBeInTheDocument();
    expect(within(table).getByText("Không tham gia")).toBeInTheDocument();
    expect(within(table).getByText("Chưa xác nhận")).toBeInTheDocument();
  });

  test("IT-CAL-04-FULL-UPDATE: cập nhật gửi đầy đủ tiêu đề, nội dung, người chủ trì, địa điểm và thời gian", async () => {
    mountCalendar("/calendar/meetings/901/edit");
    const titleInput = await screen.findByRole(
      "textbox",
      { name: /^Tiêu đề/ },
      { timeout: 5000 },
    );
    await replaceText(titleInput, "Tiêu đề đã sửa");
    await replaceText(
      screen.getByRole("textbox", { name: /^Nội dung/ }),
      "Nội dung mới đầy đủ",
    );
    await replaceText(
      screen.getByRole("textbox", { name: /^Địa điểm/ }),
      "Phòng họp B2",
    );
    await userEvent.click(
      screen.getByRole("button", { hidden: true, name: "Cập nhật" }),
    );
    await waitFor(() => expect(api.puts).toHaveLength(1), { timeout: 5000 });
    expect(api.puts[0].body).toMatchObject({
      meetingId: 901,
      meetingTitle: "Tiêu đề đã sửa",
      meetingAbstraction: "Nội dung mới đầy đủ",
      meetingLocation: "Phòng họp B2",
      meetingOrganizer: "Ban điều phối",
      meetingType: "meeting",
    });
  });

  test("IT-CAL-05-DELETED-HISTORY: hiển thị thành viên đã xóa từ Meeting.participants kèm badge Đã xóa dù không còn trong Search active", async () => {
    api = setupCalendarApi(
      [
        makeMeeting("meeting", {
          meetingOptions: ["CN275"],
          participants: [
            {
              memberCode: "CN275",
              memberName: "Nguyễn Văn Đã Xóa",
              memberType: "Individual",
              memberTypeLabel: "Khách hàng cá nhân",
              email: "cn275@example.test",
              status: "Confirmed",
              isDeleted: true,
              isActive: false,
              isExternal: false,
            } as any,
            {
              memberCode: "guest@example.test",
              memberName: "Khách Ngoài",
              memberType: "Khách ngoài",
              email: "guest@example.test",
              status: "Invited",
              isExternal: true,
            } as any,
          ],
        }),
      ],
      [],
    );
    mountCalendar("/calendar/meetings");
    const dialog = await openDetail();
    const table = within(dialog).getByRole("table");
    const row = await within(table).findByRole(
      "row",
      { name: /CN275/ },
      { timeout: 5000 },
    );
    expect(within(row).getByText("Nguyễn Văn Đã Xóa")).toBeInTheDocument();
    expect(within(row).getByText("Đã xóa")).toBeInTheDocument();
    expect(within(row).getByText("cn275@example.test")).toBeInTheDocument();
    expect(within(row).getByText("Khách hàng cá nhân")).toBeInTheDocument();
    expect(within(row).getByText("Tham gia")).toBeInTheDocument();
    expect(within(dialog).getByText("guest@example.test")).toBeInTheDocument();
  });

  test("IT-CAL-01-ENDED: lịch đã kết thúc ẩn nút Chỉnh sửa và chặn truy cập route /edit", async () => {
    const start = new Date(Date.now() - 3 * 3600000);
    api = setupCalendarApi([
      makeMeeting("meeting", {
        meetingStart: start.toISOString(),
        meetingDuration: 60,
      }),
    ]);
    mountCalendar("/calendar/meetings");
    await showMonth(start);
    const dialog = await openDetail();
    expect(within(dialog).getByText("Đã kết thúc")).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { hidden: true, name: "Chỉnh sửa" }),
    ).not.toBeInTheDocument();

    const { router } = mountCalendar("/calendar/meetings/901/edit");
    await waitFor(
      () => expect(router.state.location.pathname).toBe("/calendar/meetings"),
      { timeout: 5000 },
    );
    expect(api.puts).toEqual([]);
    expect(api.deletes).toEqual([]);
  });

  test("IT-CAL-06-EDIT-LOCK-AND-CANCEL-NOTICE: khóa bỏ chọn hội viên/email ngoài cũ, cho thêm mới và hiện nhắc gửi hủy", async () => {
    api = setupCalendarApi(
      [makeMeeting("meeting", { meetingOptions: ["DN001", "outside@example.test"] })],
      [makeMember(1), makeMember(2)],
    );
    mountCalendar("/calendar/meetings/901/edit");

    const dn1Row = await within(
      await screen.findByRole("table", {}, { timeout: 5000 }),
    ).findByRole("row", { name: /DN001/ }, { timeout: 5000 });
    const dn1Checkbox = within(dn1Row).getByRole("checkbox");
    expect(dn1Checkbox).toBeChecked();
    expect(dn1Checkbox).toBeDisabled();

    const dn2Row = within(screen.getByRole("table")).getByRole("row", {
      name: /DN002/,
    });
    const dn2Checkbox = within(dn2Row).getByRole("checkbox");
    expect(dn2Checkbox).toBeEnabled();
    await userEvent.click(dn2Checkbox);
    expect(dn2Checkbox).toBeChecked();

    const oldEmailInput = screen.getAllByPlaceholderText("Nhập email")[0];
    expect(oldEmailInput).toHaveValue("outside@example.test");
    expect(oldEmailInput).toHaveAttribute("readonly");
    expect(
      screen.queryByRole("button", { name: /Xóa email ngoài outside@example\.test/ }),
    ).not.toBeInTheDocument();

    const newEmailInput = screen.getAllByPlaceholderText("Nhập email")[1];
    expect(newEmailInput).toBeEnabled();
    await userEvent.type(newEmailInput, "newguest@example.test");
    expect(
      screen.queryByRole("button", { name: /Xóa email ngoài/ }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Thêm email/ }));
    const thirdEmailInput = screen.getAllByPlaceholderText("Nhập email")[2];
    await userEvent.type(thirdEmailInput, "removeme@example.test");
    const removeThirdBtn = screen.getByRole("button", {
      name: /Xóa email ngoài removeme@example\.test/,
    });
    await userEvent.click(removeThirdBtn);
    expect(screen.getAllByPlaceholderText("Nhập email")).toHaveLength(2);

    await userEvent.click(
      screen.getByRole("button", { hidden: true, name: "Cập nhật" }),
    );
    await waitFor(() => expect(api.puts).toHaveLength(1), { timeout: 5000 });
    expect(api.puts[0].body.meetingOptions).toEqual([
      "DN001",
      "DN002",
      "outside@example.test",
      "newguest@example.test",
    ]);

    mountCalendar("/calendar/meetings/901/edit");
    await screen.findByRole("textbox", { name: /^Tiêu đề/ }, { timeout: 5000 });
    const cancelDialog = await openCancelDialog();
    expect(
      within(cancelDialog).getByText(
        /Xóa lịch sẽ tự động gửi thông báo hủy qua App\/Email tới các thành viên và khách ngoài đã mời/,
      ),
    ).toBeInTheDocument();
  });

  test("IT-CAL-07-EXTERNAL-STATUS-AND-SUMMARY: hiển thị xác nhận của khách ngoài và số liệu attendanceSummary", async () => {
    api = setupCalendarApi([
      makeMeeting("meeting", {
        meetingOptions: ["DN001", "ext1@example.test", "ext2@example.test", "ext3@example.test"],
        attendanceSummary: {
          totalParticipants: 4,
          invitedCount: 4,
          confirmedCount: 2,
          unconfirmedCount: 1,
          declinedCount: 1,
          externalGuestCount: 3,
        },
        participants: [
          { memberCode: "DN001", memberName: "Thành viên 1", status: "Confirmed", isExternal: false } as any,
          { email: "ext1@example.test", status: "Confirmed", isExternal: true } as any,
          { email: "ext2@example.test", status: "Declined", isExternal: true } as any,
          { email: "ext3@example.test", status: "Unconfirmed", isExternal: true } as any,
        ],
      }),
    ]);
    mountCalendar("/calendar/meetings");
    const dialog = await openDetail();
    const summaryBar = within(dialog).getByLabelText("Thống kê tham dự");
    expect(summaryBar).toHaveTextContent("Tổng: 4");
    expect(summaryBar).toHaveTextContent("Tham gia: 2");
    expect(summaryBar).toHaveTextContent("Chưa xác nhận: 1");
    expect(summaryBar).toHaveTextContent("Không tham gia: 1");
    expect(summaryBar).toHaveTextContent("Khách ngoài: 3");

    const ext1Row = within(dialog).getByRole("listitem", {
      name: "ext1@example.test",
    });
    expect(within(ext1Row).getByText("Tham gia")).toBeInTheDocument();
    const ext2Row = within(dialog).getByRole("listitem", {
      name: "ext2@example.test",
    });
    expect(within(ext2Row).getByText("Không tham gia")).toBeInTheDocument();
    const ext3Row = within(dialog).getByRole("listitem", {
      name: "ext3@example.test",
    });
    expect(within(ext3Row).getByText("Chưa xác nhận")).toBeInTheDocument();
  });

  test.each([400, 404])(
    "IT-CAL-08-ERR-%s: PUT và DELETE hiển thị nguyên văn error.message từ BE",
    async (status) => {
      const putMsg = `PUT lỗi ${status}: Lịch không còn ở trạng thái Chưa diễn ra.`;
      const delMsg = `DELETE lỗi ${status}: Không thể hủy lịch này.`;
      server.use(
        http.put("/api/Meeting/:id", () =>
          HttpResponse.json({ message: putMsg }, { status }),
        ),
        http.delete("/api/Meeting/:id", () =>
          HttpResponse.json({ message: delMsg }, { status }),
        ),
      );
      mountCalendar("/calendar/meetings/901/edit");
      const titleInput = await screen.findByRole(
        "textbox",
        { name: /^Tiêu đề/ },
        { timeout: 5000 },
      );
      await replaceText(titleInput, "Thử sửa khi lỗi");
      await userEvent.click(
        screen.getByRole("button", { hidden: true, name: "Cập nhật" }),
      );
      expect(
        await screen.findByRole("status", {}, { timeout: 5000 }),
      ).toHaveTextContent(putMsg);

      const cancelDialog = await openCancelDialog();
      await userEvent.click(
        within(cancelDialog).getByRole("button", { hidden: true, name: "Đồng ý" }),
      );
      await waitFor(
        () =>
          expect(
            screen
              .getAllByRole("status")
              .some((el) => el.textContent?.includes(delMsg)),
          ).toBe(true),
        { timeout: 5000 },
      );
    },
  );
});
