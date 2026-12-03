import { getMembershipLevelById, getMembershipLevels, updateMembershipLevel } from "../membershipLevelService";
import { OpenAPI } from "../generated";
import { createMockResponse } from "../../utils/testHelpers";

const level = { id: "silver", name: "Bạc", description: "Hạng bạc", monthlyFee: 0, minimumContribution: 1000000 };
const values = { name: "Bạc mới", description: "", monthlyFee: 200000, minimumContribution: 0 };
const originalFetch = global.fetch;
const originalBase = OpenAPI.BASE;
const originalCredentials = OpenAPI.WITH_CREDENTIALS;
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear();
  global.fetch = jest.fn().mockRejectedValue(new Error("Unexpected fetch"));
});
afterEach(() => {
  global.fetch = originalFetch; OpenAPI.BASE = originalBase; OpenAPI.WITH_CREDENTIALS = originalCredentials;
  localStorage.clear(); sessionStorage.clear(); jest.restoreAllMocks();
});

// Endpoint chưa có trong Swagger; các request này dựa trên contract MSW hiện có.
const operations = [
  { name: "list", call: () => getMembershipLevels(), path: "/api/MembershipLevel", method: "GET", response: [level] },
  { name: "detail", call: () => getMembershipLevelById("level/A #"), path: "/api/MembershipLevel/level%2FA%20%23", method: "GET", response: level },
  { name: "update", call: () => updateMembershipLevel("level/A #", values), path: "/api/MembershipLevel/level%2FA%20%23", method: "PUT", response: level },
];

describe.each(operations)("MembershipLevel $name", ({ call, path, method, response }) => {
  test("dùng base và cookie credentials chung, giữ dữ liệu không âm thầm đổi số 0", async () => {
    OpenAPI.BASE = "https://api.example.test";
    OpenAPI.WITH_CREDENTIALS = true;
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: response }));
    global.fetch = fetchMock;
    await expect(call()).resolves.toEqual(response);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://api.example.test${path}`);
    expect(options.method ?? "GET").toBe(method);
    expect(new Headers(options.headers).get("Authorization")).toBeNull();
    expect(options.credentials).toBe("include");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("HTTP 404 giữ ApiStatusError", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 404 }));
    await expect(call()).rejects.toMatchObject({ name: "ApiStatusError", status: 404 });
  });

  test("lỗi network không tạo dữ liệu thành công", async () => {
    const error = new TypeError("Failed to fetch");
    global.fetch = jest.fn().mockRejectedValue(error);
    await expect(call()).rejects.toBe(error);
  });

  test("response null phải báo lỗi trước khi page sử dụng", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: null }));
    await expect(call()).rejects.toThrow();
  });
});

test("danh sách rỗng hợp lệ trả []", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));
  await expect(getMembershipLevels()).resolves.toEqual([]);
});

test("PUT chỉ gửi LevelValues, giữ nguyên phí 0 và mô tả trống", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: { ...level, ...values } }));
  global.fetch = fetchMock;
  await expect(updateMembershipLevel("silver", values)).resolves.toEqual({ ...level, ...values });
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(values);
  expect(new Headers(fetchMock.mock.calls[0][1].headers).get("Content-Type")).toBe("application/json");
});

test.each([
  { name: "list", call: (signal: AbortSignal) => getMembershipLevels(signal) },
  { name: "detail", call: (signal: AbortSignal) => getMembershipLevelById("silver", signal) },
])("$name giữ lỗi abort", async ({ call }) => {
  global.fetch = jest.fn().mockRejectedValue(new DOMException("Aborted", "AbortError"));
  await expect(call(new AbortController().signal)).rejects.toMatchObject({ name: "AbortError" });
});
