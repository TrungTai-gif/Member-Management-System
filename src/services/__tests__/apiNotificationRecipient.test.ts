import { getNotificationRecipientCount, getNotificationRecipientPage, getNotificationRecipients } from "../apiNotificationRecipient";
import { createMockResponse } from "../../utils/testHelpers";

const query = { memberType: 0, field: "", market: "", targetCustomer: "", size: "", searchText: "", pageNumber: 1, pageSize: 6 };
const member = { loginCode: "DV001", memberName: "Công ty Việt An", email: "an@example.test", memberType: "Enterprise", field: "", market: null, targetCustomers: "", size: "" };
const firstPage = Array.from({ length: 100 }, (_, index) => ({ ...member, loginCode: `DV${index}` }));
const originalFetch = global.fetch;
beforeEach(() => { global.fetch = jest.fn().mockRejectedValue(new Error("Unexpected fetch")); });
afterEach(() => { global.fetch = originalFetch; jest.restoreAllMocks(); });

describe.each([
  { name: "page", call: getNotificationRecipientPage, prefix: "/api/Search", body: [member] },
  { name: "count", call: getNotificationRecipientCount, prefix: "/api/Search/count", body: { count: 17 } },
])("Notification recipients $name", ({ call, prefix, body }) => {
  test("gửi cùng bộ lọc, trang và wildcard Search", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body }));
    global.fetch = fetchMock;
    await call({ ...query, memberType: 2, field: " LV01 ", pageNumber: 3, pageSize: 12 });
    const url = new URL(fetchMock.mock.calls[0][0], window.location.origin);
    expect(decodeURIComponent(url.pathname)).toBe(`${prefix}/2/LV01/___@_@___/___@_@___/___@_@___/3/12`);
    expect(url.searchParams.get("searchText")).toBe("___@_@___");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("từ khóa toàn khoảng trắng phải gửi wildcard", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body }));
    global.fetch = fetchMock;
    await call({ ...query, searchText: " \t " });
    expect(new URL(fetchMock.mock.calls[0][0], window.location.origin).searchParams.get("searchText")).toBe("___@_@___");
  });

  test("trim từ khóa trước khi gửi và encode ký tự đặc biệt", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body }));
    global.fetch = fetchMock;
    await call({ ...query, searchText: "  Việt & An  " });
    const url = new URL(fetchMock.mock.calls[0][0], window.location.origin);
    expect(url.searchParams.get("searchText")).toBe("Việt & An");
    expect(url.searchParams.get("onlyActive")).toBe("true");
    expect(Array.from(url.searchParams.keys())).toEqual([
      "searchText",
      "onlyActive",
    ]);
  });

  test.each([400, 503])("HTTP %s không bị đổi thành kết quả rỗng", async (status) => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status }));
    await expect(call(query)).rejects.toMatchObject({ status });
  });

  test("network lỗi được trả cho nơi gọi", async () => {
    const error = new TypeError("Failed to fetch");
    global.fetch = jest.fn().mockRejectedValue(error);
    await expect(call(query)).rejects.toBe(error);
  });

  test("hủy sẵn không phát request", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(call(query, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

test("page dùng mapper thật, định danh bằng loginCode và giữ email/loại thành viên", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [{ ...member, loginCode: " DV001 " }] }));
  await expect(getNotificationRecipientPage(query)).resolves.toEqual([{
    id: "DV001", code: "DV001", name: "Công ty Việt An", email: "an@example.test",
    memberType: "Khách hàng doanh nghiệp", field: "", market: "", targetCustomer: "", scale: "",
  }]);
});

test.each([null, {}, "<html>error</html>"])("page sai dạng %j phải báo lỗi", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getNotificationRecipientPage(query)).rejects.toThrow();
});

test.each([
  { body: 0, expected: 0 }, { body: 17, expected: 17 },
  { body: { count: 0 }, expected: 0 }, { body: { count: 17 }, expected: 17 },
])("count nhận đúng $body", async ({ body, expected }) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getNotificationRecipientCount(query)).resolves.toBe(expected);
});

test.each([null, {}, { count: "17" }])("count sai dạng %j không được thành tổng 0", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getNotificationRecipientCount(query)).rejects.toThrow();
});

test("tải tất cả dừng ở trang ngắn và loại mã trùng giữa hai trang", async () => {
  const fetchMock = jest.fn()
    .mockResolvedValueOnce(createMockResponse({ body: firstPage }))
    .mockResolvedValueOnce(createMockResponse({ body: [{ ...member, loginCode: "DV99" }, { ...member, loginCode: "DV100" }] }));
  global.fetch = fetchMock;
  const records = await getNotificationRecipients();
  expect(records).toHaveLength(101);
  expect(new Set(records.map((record) => record.id)).size).toBe(101);
  expect(records[100].id).toBe("DV100");
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(new URL(fetchMock.mock.calls[1][0], window.location.origin).pathname).toMatch(/\/2\/100$/);
});

test("tải tất cả không lặp vô hạn khi backend trả lặp nguyên trang", async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce(createMockResponse({ body: firstPage }))
    .mockResolvedValueOnce(createMockResponse({ body: firstPage }))
    .mockRejectedValueOnce(new Error("Unexpected third request"));
  await expect(getNotificationRecipients()).rejects.toThrow("Không thể tải tiếp danh sách người nhận.");
  expect(global.fetch).toHaveBeenCalledTimes(2);
});

test("tải tất cả rỗng chỉ phát một request", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));
  await expect(getNotificationRecipients()).resolves.toEqual([]);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test("lỗi ở trang sau không trả danh sách thiếu như kết quả hoàn chỉnh", async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce(createMockResponse({ body: firstPage }))
    .mockResolvedValueOnce(createMockResponse({ status: 500 }));
  await expect(getNotificationRecipients()).rejects.toMatchObject({ status: 500 });
});
