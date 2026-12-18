import { createNotification, deleteNotification, getNotificationById, getNotifications, updateNotification } from "../apiNotification";
import type { NotificationFormValues } from "../../types/typesNotification";
import { createMockResponse } from "../../utils/testHelpers";

const dto = { id: 1, title: "Thông báo", programCode: null, channel: "email", sendAt: "2026-11-28T03:00:00.000Z", content: "<p>Nội dung</p>", recipientIds: ["DV001"], creator: "admin", createdAt: "2026-11-28T03:00:00.000Z", status: "Sent" };
const values: NotificationFormValues = { title: " Thông báo ", programCode: " CT001 ", channel: "email", sendMode: "now", sendHour: "10", sendMinute: "00", sendDate: "2026-11-28", content: "<p>Nội dung</p>", recipientIds: ["DV001", " DV002 ", "DV001"], extraEmails: [] };
const firstPage = Array.from({ length: 100 }, (_, index) => ({ ...dto, id: index + 1 }));
const originalFetch = global.fetch;
beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-11-28T03:00:00Z"));
  global.fetch = jest.fn().mockRejectedValue(new Error("Unexpected fetch"));
});
afterEach(() => { global.fetch = originalFetch; jest.useRealTimers(); jest.restoreAllMocks(); });

test("GET dùng endpoint phân trang và map các field nullable/trạng thái", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: [{ ...dto, recipientIds: null }] }));
  global.fetch = fetchMock;
  await expect(getNotifications()).resolves.toEqual([{
    ...dto, id: "1", programCode: undefined, recipientIds: [], extraEmails: [], status: "sent",
  }]);
  const url = new URL(fetchMock.mock.calls[0][0], window.location.origin);
  expect(url.pathname).toBe("/api/Notification/1/100");
  expect(url.searchParams.get("fromDate")).toBe("0001-01-01T00:00:00Z");
  expect(url.searchParams.get("toDate")).toBe("9999-12-31T23:59:59Z");
  expect(url.searchParams.get("searchText")).toBe("__@_@__");
});

test("GET tải trang tiếp và loại id trùng", async () => {
  const fetchMock = jest.fn()
    .mockResolvedValueOnce(createMockResponse({ body: firstPage }))
    .mockResolvedValueOnce(createMockResponse({ body: [{ ...dto, id: 100 }, { ...dto, id: 101 }] }));
  global.fetch = fetchMock;
  const items = await getNotifications();
  expect(items).toHaveLength(101);
  expect(items[100].id).toBe("101");
  expect(new URL(fetchMock.mock.calls[1][0], window.location.origin).pathname).toBe("/api/Notification/2/100");
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test("GET dừng và báo lỗi khi backend trả lặp nguyên trang", async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce(createMockResponse({ body: firstPage }))
    .mockResolvedValueOnce(createMockResponse({ body: firstPage }))
    .mockRejectedValueOnce(new Error("Unexpected third request"));
  await expect(getNotifications()).rejects.toThrow("Không thể tải tiếp trang thông báo.");
  expect(global.fetch).toHaveBeenCalledTimes(2);
});

test("lỗi ở trang sau không trả danh sách thiếu như dữ liệu hoàn chỉnh", async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce(createMockResponse({ body: firstPage }))
    .mockResolvedValueOnce(createMockResponse({ status: 503 }));
  await expect(getNotifications()).rejects.toMatchObject({ status: 503 });
});

test.each([null, {}, "<html>error</html>"])("GET sai dạng %j phải báo lỗi", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getNotifications()).rejects.toThrow();
});

test("GET rỗng trả [] và chỉ gọi một trang", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));
  await expect(getNotifications()).resolves.toEqual([]);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test.each(["", "0", "-1", "abc", "1.5"])("chi tiết id không hợp lệ %s không gọi API", async (id) => {
  await expect(getNotificationById(id)).resolves.toBeNull();
  expect(global.fetch).not.toHaveBeenCalled();
});

test("chi tiết gọi GET /api/Notification/{id} và map recipientDetails nếu có", async () => {
  const recipientDetails = [
    {
      memberCode: "CN275",
      memberName: "Nguyễn Văn Đã Xóa",
      email: "cn275@example.test",
      memberTypeLabel: "Khách hàng cá nhân",
      participationStatus: "Confirmed",
      isDeleted: true,
      emailStatus: "Sent",
      emailErrorMessage: null,
    },
  ];
  const fetchMock = jest
    .fn()
    .mockResolvedValue(
      createMockResponse({
        body: { ...dto, id: 2, title: "Thông báo khác", recipientDetails },
      }),
    );
  global.fetch = fetchMock;
  await expect(getNotificationById("2")).resolves.toMatchObject({
    id: "2",
    title: "Thông báo khác",
    recipientDetails,
  });
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/Notification/2",
    expect.objectContaining({ method: "GET" }),
  );
});

test("id không tồn tại (404) trả null", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 404 }));
  await expect(getNotificationById("999")).resolves.toBeNull();
});

test("POST dùng validator/payload thật, trim và loại id trùng trước khi gửi", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: { ...dto, status: "Pending" } }));
  global.fetch = fetchMock;
  await expect(createNotification(values, " admin ")).resolves.toMatchObject({ id: "1", status: "unsent" });
  expect(fetchMock.mock.calls[0][0]).toBe("/api/Notification");
  expect(fetchMock.mock.calls[0][1].method).toBe("POST");
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
    id: 0, title: "Thông báo", programCode: "CT001", channel: "email",
    sendAt: "2026-11-28T03:00:00.000Z", content: "<p>Nội dung</p>",
    recipientIds: ["DV001", "DV002"], creator: "admin", createdAt: "2026-11-28T03:00:00.000Z", status: "Pending",
  });
});

test.each([
  { label: "thiếu tiêu đề", changes: { title: " " } },
  { label: "tiêu đề quá dài", changes: { title: "x".repeat(121) } },
  { label: "thiếu nội dung", changes: { content: "<p><br></p>" } },
  { label: "thiếu người nhận", changes: { recipientIds: [] } },
  { label: "thiếu mã chương trình", changes: { programCode: "" } },
])("POST $label bị chặn trước khi gửi", async ({ changes }) => {
  await expect(createNotification({ ...values, ...changes }, "admin")).rejects.toThrow();
  expect(global.fetch).not.toHaveBeenCalled();
});

test("POST không có người tạo bị chặn", async () => {
  await expect(createNotification(values, " ")).rejects.toThrow(/đăng nhập/);
  expect(global.fetch).not.toHaveBeenCalled();
});

test("PUT trả false phải báo thất bại thay vì trả dữ liệu form như đã lưu", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
  await expect(updateNotification("1", values, "admin")).rejects.toThrow(/thất bại|không thể/i);
  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(global.fetch).toHaveBeenCalledWith("/api/Notification/1", expect.objectContaining({ method: "PUT" }));
});

test.each([null, { ...dto, id: 0 }])("POST không xác nhận lưu khi response %j", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(createNotification(values, "admin")).rejects.toThrow("Không thể xác nhận thông báo đã được lưu.");
});

test.each([
  { body: true, status: 200, expected: true },
  { body: undefined, status: 204, expected: true },
])("DELETE status $status/body $body không báo thành công sai", async ({ body, status, expected }) => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body, status }));
  global.fetch = fetchMock;
  await expect(deleteNotification("1")).resolves.toBe(expected);
  expect(fetchMock).toHaveBeenCalledWith("/api/Notification/1", expect.objectContaining({ method: "DELETE" }));
});

test("DELETE body false phải reject để page không hiện Toast thành công", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
  await expect(deleteNotification("1")).rejects.toThrow(/xóa thông báo/i);
});

test("DELETE id không hợp lệ không gọi backend", async () => {
  await expect(deleteNotification("invalid")).rejects.toThrow(/không hợp lệ/);
  expect(global.fetch).not.toHaveBeenCalled();
});

test.each([
  { name: "GET", call: () => getNotifications() },
  { name: "POST", call: () => createNotification(values, "admin") },
  { name: "DELETE", call: () => deleteNotification("1") },
])("$name giữ lỗi HTTP 500", async ({ call }) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 500 }));
  await expect(call()).rejects.toMatchObject({ status: 500 });
});

test("GET đã hủy không gửi request", async () => {
  const controller = new AbortController();
  controller.abort();
  await expect(getNotifications(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect(global.fetch).not.toHaveBeenCalled();
});

test.each(["Sending", "PartialFailed", "Failed"])(
  "GET giữ nguyên rawStatus=%s ngay cả khi BE không trả statusText",
  async (status) => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(createMockResponse({ body: [{ ...dto, status }] }));
    const [item] = await getNotifications();
    expect(item.rawStatus).toBe(status);
  },
);

test.each([
  { status: 400, msg: "Thông báo đã gửi, không thể chỉnh sửa." },
  { status: 404, msg: "Không tìm thấy thông báo." },
])(
  "PUT lỗi $status giữ nguyên message từ BE",
  async ({ status, msg }) => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(createMockResponse({ status, body: { message: msg } }));
    await expect(updateNotification("1", values, "admin")).rejects.toMatchObject({
      status,
      message: expect.stringContaining(msg),
    });
  },
);

test.each([
  { status: 400, msg: "Thông báo đang gửi hoặc đã gửi, không thể xóa." },
  { status: 404, msg: "Không tìm thấy thông báo." },
])(
  "DELETE lỗi $status giữ nguyên message từ BE",
  async ({ status, msg }) => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(createMockResponse({ status, body: { message: msg } }));
    await expect(deleteNotification("1")).rejects.toMatchObject({
      status,
      message: expect.stringContaining(msg),
    });
  },
);
