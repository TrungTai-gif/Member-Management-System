import { addClubMember, createClub, deleteClub, deleteClubMember, getClubByCode, getClubs, updateClub } from "../apiClub";
import { clearCategoryCache, fetchCategoryWithCache, isCategoryCacheFresh } from "../categoryCache";
import { createMockResponse } from "../../utils/testHelpers";

const club = { code: "CLB001", nameVi: "Câu lạc bộ công nghệ", members: ["DV001"], contacts: [] };
const originalFetch = global.fetch;

beforeEach(() => {
  clearCategoryCache();
  global.fetch = jest.fn().mockRejectedValue(new Error("Unexpected fetch"));
});
afterEach(() => { global.fetch = originalFetch; clearCategoryCache(); jest.restoreAllMocks(); });

test("GET danh sách trả dữ liệu API, không tự dựng hoặc thay đổi số thành viên", async () => {
  const data = [{ ...club, memberCount: 99 }];
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: data }));
  global.fetch = fetchMock;
  await expect(getClubs()).resolves.toEqual(data);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock.mock.calls[0][0]).toBe("/api/Club");
  expect(fetchMock.mock.calls[0][1].method).toBe("GET");
});

test("GET danh sách rỗng vẫn là thành công", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));
  await expect(getClubs()).resolves.toEqual([]);
});

test.each([null, { message: "OK" }, "<html>error</html>"])("danh sách sai dạng %j phải báo lỗi trước khi map", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getClubs()).rejects.toThrow();
});

test("GET chi tiết encode code và giữ đầy đủ members dạng object", async () => {
  const data = { ...club, members: [{ loginCode: "DV001", memberName: "Việt An", memberType: "Enterprise", email: "an@example.test" }] };
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: data }));
  global.fetch = fetchMock;
  await expect(getClubByCode("CLB/A #")).resolves.toEqual(data);
  expect(fetchMock.mock.calls[0][0]).toBe("/api/Club/bycode/CLB%2FA%20%23");
});

test.each([null, {}, [], "<html>error</html>"])("chi tiết sai dạng %j không được tạo hồ sơ rỗng", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getClubByCode("CLB001")).rejects.toThrow();
});

const operations = [
  { name: "list", call: () => getClubs(), method: "GET", path: "/api/Club" },
  { name: "detail", call: () => getClubByCode("CLB001"), method: "GET", path: "/api/Club/bycode/CLB001" },
  { name: "create", call: () => createClub(club), method: "POST", path: "/api/Club" },
  { name: "update", call: () => updateClub("CLB001", club), method: "PUT", path: "/api/Club/CLB001" },
  { name: "delete", call: () => deleteClub("CLB001"), method: "DELETE", path: "/api/Club/CLB001" },
  { name: "add member", call: () => addClubMember("CLB001", "DV001"), method: "GET", path: "/api/Club/member/CLB001/DV001" },
  { name: "delete member", call: () => deleteClubMember("CLB001", "DV001"), method: "DELETE", path: "/api/Club/member/CLB001/DV001" },
];

describe.each(operations)("Club $name", ({ call, method, path }) => {
  test("HTTP 500 giữ lỗi và không làm cache đang dùng hết hạn", async () => {
    await fetchCategoryWithCache("clubs", async () => [club]);
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 500, body: { title: "Server error" } }));
    await expect(call()).rejects.toMatchObject({ status: 500 });
    expect(isCategoryCacheFresh("clubs")).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(path, expect.objectContaining({ method }));
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("lỗi network được trả cho nơi gọi, không báo thành công", async () => {
    const error = new TypeError("Failed to fetch");
    global.fetch = jest.fn().mockRejectedValue(error);
    await expect(call()).rejects.toBe(error);
  });
});

test.each([
  { name: "create", call: () => createClub(club), path: "/api/Club", method: "POST" },
  { name: "update", call: () => updateClub("CLB001", club), path: "/api/Club/CLB001", method: "PUT" },
])("$name gửi nguyên payload và chỉ làm hết hạn cache clubs sau thành công", async ({ call, path, method }) => {
  await fetchCategoryWithCache("clubs", async () => [club]);
  await fetchCategoryWithCache("industries", async () => [{ code: "CN01" }]);
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
  global.fetch = fetchMock;
  await call();
  expect(fetchMock.mock.calls[0][0]).toBe(path);
  expect(fetchMock.mock.calls[0][1].method).toBe(method);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(club);
  expect(isCategoryCacheFresh("clubs")).toBe(false);
  expect(isCategoryCacheFresh("industries")).toBe(true);
});

test.each([
  { body: true, status: 200, expected: true },
  { body: false, status: 200, expected: false },
  { body: undefined, status: 204, expected: true },
])("xóa Club status $status/body $body trả đúng kết quả", async ({ body, status, expected }) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body, status }));
  await expect(deleteClub("CLB001")).resolves.toBe(expected);
});

test.each([
  { body: true, status: 200, expected: true },
  { body: false, status: 200, expected: false },
  { body: undefined, status: 204, expected: true },
])("xóa liên kết status $status/body $body chỉ gọi API member", async ({ body, status, expected }) => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body, status }));
  global.fetch = fetchMock;
  await expect(deleteClubMember("CLB/A", "DV/01")).resolves.toBe(expected);
  expect(fetchMock.mock.calls[0][0]).toBe("/api/Club/member/CLB%2FA/DV%2F01");
  expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("thêm liên kết dùng GET đã được backend quy định và không dùng cache HTTP", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
  global.fetch = fetchMock;
  await addClubMember("CLB/A", "DV/01");
  expect(fetchMock.mock.calls[0][0]).toBe("/api/Club/member/CLB%2FA/DV%2F01");
  expect(fetchMock.mock.calls[0][1].method).toBe("GET");
  expect(fetchMock.mock.calls[0][1].headers.get("Cache-Control")).toBe("no-cache");
  expect(fetchMock.mock.calls[0][1].body).toBeUndefined();
});

test.each([
  { name: "list", call: (signal: AbortSignal) => getClubs(signal) },
  { name: "detail", call: (signal: AbortSignal) => getClubByCode("CLB001", signal) },
])("$name đã hủy không gọi fetch", async ({ call }) => {
  const controller = new AbortController();
  controller.abort();
  await expect(call(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect(global.fetch).not.toHaveBeenCalled();
});
