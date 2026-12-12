import {
  createActivity, editActivity, getActivities, getActivityById,
  getActivityByMemberType, getCountActivity, getListActivity, joinActivity, removeActivity,
} from "../apiActivity";
import type { ActivityRecord, ActivityValues } from "../../types/typesActivity";
import { createMockResponse } from "../../utils/testHelpers";
import { toast } from "../../utils/toast";

jest.mock("../../utils/toast", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const dto = { eventId: 1, eventTitle: "Hội thảo", eventStart: "2026-11-29T03:00:00.000Z", eventEnd: "2026-11-29T04:00:00.000Z", eventOrganizer: "Ban tổ chức", eventLocation: "Hội trường", eventAbstraction: "Nội dung", eventOptions: ["committee"], joinEvents: [] };
const values: ActivityValues = { name: " Hội thảo ", startsAt: dto.eventStart, endsAt: dto.eventEnd, location: " Hội trường ", content: " Nội dung ", audience: ["committee"], attachment: null, guests: [] };
const record: ActivityRecord = { ...values, id: "1", organizer: "Ban tổ chức", participants: [] };
const range = { from: "2026-11-01", to: "2026-11-30" };
const originalFetch = global.fetch;
beforeEach(() => { jest.clearAllMocks(); global.fetch = jest.fn().mockRejectedValue(new Error("Unexpected fetch")); });
afterEach(() => { global.fetch = originalFetch; jest.restoreAllMocks(); });

test("list/count gửi cùng ngày, từ khóa; phân trang lấy total từ API", async () => {
  const fetchMock = jest.fn().mockImplementation((url: string) => Promise.resolve(createMockResponse({ body: url.includes("/count/") ? { count: 14 } : [dto] })));
  global.fetch = fetchMock;
  const result = await getActivities({ ...range, searchText: "  Việt & An  ", pageNumber: 2, pageSize: 6 });
  expect(result.total).toBe(14);
  expect(result.items).toMatchObject([{ id: "1", name: "Hội thảo", organizer: "Ban tổ chức" }]);
  const urls = fetchMock.mock.calls.map(([url]) => new URL(url, window.location.origin));
  expect(urls.map((url) => url.pathname).sort()).toEqual([
    "/api/Event/count/2026-11-01/2026-11-30", "/api/Event/events/2026-11-01/2026-11-30/2/6",
  ]);
  expect(urls.map((url) => url.searchParams.get("searchText"))).toEqual(["Việt & An", "Việt & An"]);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test("không lọc dùng khoảng ngày mặc định và wildcard, không tải thêm API khác", async () => {
  const fetchMock = jest.fn().mockImplementation((url: string) => Promise.resolve(createMockResponse({ body: url.includes("/count/") ? 0 : [] })));
  global.fetch = fetchMock;
  await expect(getActivities()).resolves.toEqual({ items: [], total: 0 });
  const urls = fetchMock.mock.calls.map(([url]) => new URL(url, window.location.origin));
  expect(urls.map((url) => url.pathname).sort()).toEqual(["/api/Event/count/1900-01-01/2999-12-31", "/api/Event/events/1900-01-01/2999-12-31/1/6"]);
  expect(urls.map((url) => url.searchParams.get("searchText"))).toEqual(["___@_@___", "___@_@___"]);
});

test.each([
  { body: 0, expected: 0 }, { body: 14, expected: 14 },
  { body: { count: 0 }, expected: 0 }, { body: { count: 14 }, expected: 14 },
])("count nhận đúng $body", async ({ body, expected }) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getCountActivity(range)).resolves.toBe(expected);
});

test.each([null, {}, { count: "14" }])("count sai dạng %j không được thành tổng giả", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getCountActivity(range)).rejects.toThrow();
});

test.each([
  { name: "list", call: (signal: AbortSignal) => getListActivity({ ...range, signal }) },
  { name: "count", call: (signal: AbortSignal) => getCountActivity({ ...range, signal }) },
  { name: "detail", call: (signal: AbortSignal) => getActivityById("1", signal) },
  { name: "list and count", call: (signal: AbortSignal) => getActivities({ signal }) },
])("$name hủy sẵn không phát request", async ({ call }) => {
  const controller = new AbortController();
  controller.abort();
  await expect(call(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect(global.fetch).not.toHaveBeenCalled();
});

test("chi tiết gọi GET /api/Event/{id} và map fileNames + participants", async () => {
  const fetchMock = jest.fn().mockResolvedValueOnce(
    createMockResponse({
      body: {
        ...dto,
        eventId: 1001,
        fileNames: ["ke-hoach.pdf"],
      },
    }),
  );
  global.fetch = fetchMock;
  await expect(getActivityById("1001")).resolves.toMatchObject({
    id: "1001",
    name: "Hội thảo",
    attachment: { name: "ke-hoach.pdf" },
    fileNames: ["ke-hoach.pdf"],
  });
  expect(new URL(fetchMock.mock.calls[0][0], window.location.origin).pathname).toBe("/api/Event/1001");
});

test("chi tiết trả null khi HTTP 404 và giữ lỗi khi HTTP 500", async () => {
  global.fetch = jest.fn().mockResolvedValueOnce(createMockResponse({ status: 404 }));
  await expect(getActivityById("99999")).resolves.toBeNull();

  global.fetch = jest.fn().mockResolvedValueOnce(createMockResponse({ status: 500 }));
  await expect(getActivityById("99999")).rejects.toMatchObject({ status: 500 });
});

test("createActivity upload tệp đính kèm khi server trả eventId", async () => {
  const file = new File(["pdf"], "tai-lieu.pdf", { type: "application/pdf" });
  const fetchMock = jest.fn()
    .mockResolvedValueOnce(createMockResponse({ status: 201, body: { ...dto, eventId: 77 } }))
    .mockResolvedValueOnce(createMockResponse({ status: 200, body: ["tai-lieu.pdf"] }));
  global.fetch = fetchMock;
  await createActivity({ ...values, attachment: { name: "tai-lieu.pdf", file } }, "Ban tổ chức");
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(new URL(fetchMock.mock.calls[1][0], window.location.origin).pathname).toBe("/api/Event/77/files");
  expect(fetchMock.mock.calls[1][1].method).toBe("POST");
});

const mutations = [
  { name: "create", call: () => createActivity(values, " Ban tổ chức "), path: "/api/Event", method: "POST", expectedBody: { ...dto, eventId: 0 } },
  { name: "edit", call: () => editActivity(record, values), path: "/api/Event/1", method: "PUT", expectedBody: dto },
  { name: "delete", call: () => removeActivity(record), path: "/api/Event/1", method: "DELETE", expectedBody: undefined },
];

describe.each(mutations)("Activity $name", ({ call, path, method, expectedBody }) => {
  test("false phải reject và không phát Toast thành công", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
    await expect(call()).rejects.toThrow();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  test("204 thành công gửi đúng URL và payload qua mapper thật", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
    global.fetch = fetchMock;
    await expect(call()).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(path, expect.objectContaining({ method }));
    const body = fetchMock.mock.calls[0][1].body;
    expect(body === undefined ? undefined : JSON.parse(body)).toEqual(expectedBody);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledTimes(1);
  });
});

test("POST gửi đúng Event theo contract và giữ ngày, người tổ chức", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: dto }));
  global.fetch = fetchMock;
  await createActivity(values, " Ban tổ chức ");
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ ...dto, eventId: 0 });
});

test("GET theo loại thành viên không làm vỡ path khi có ký tự đặc biệt", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: [dto] }));
  global.fetch = fetchMock;
  await expect(getActivityByMemberType("Enterprise/A")).resolves.toEqual([dto]);
  expect(fetchMock).toHaveBeenCalledWith("/api/Event/eventbymembertype/Enterprise%2FA", expect.objectContaining({ method: "GET" }));
});

test("tham gia gửi đúng memberCode, eventId và ngày đăng ký", async () => {
  const join = { memberCode: "DV001", eventId: 1, registerDate: "2026-11-29T03:00:00Z" };
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: true }));
  global.fetch = fetchMock;
  await expect(joinActivity(join)).resolves.toBe(true);
  expect(fetchMock).toHaveBeenCalledWith("/api/Event/joinevent", expect.objectContaining({ method: "POST", body: JSON.stringify(join) }));
});

test.each([
  ...mutations,
  { name: "by type", call: () => getActivityByMemberType("Enterprise") },
  { name: "join", call: () => joinActivity({ memberCode: "DV001", eventId: 1 }) },
])("$name giữ HTTP 500, không báo thành công", async ({ call }) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 500 }));
  await expect(call()).rejects.toMatchObject({ status: 500 });
  expect(toast.success).not.toHaveBeenCalled();
});
