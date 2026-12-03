import {
  addSponsor, deleteSponsor, downloadSponsor, getCountSponsor,
  getListSponsor, getSponsorHistory, getSponsorHistoryByYear, updateSponsor,
} from "../apiSponsor";
import { OpenAPI } from "../generated";
import { createMockResponse } from "../../utils/testHelpers";

const sponsor = {
  id: 12, memberCode: "DV001", memberName: "Công ty Việt An", quantity: 2,
  unitPrice: 125000, sponsorContent: "Học bổng", productName: "Hiện kim",
  unitCalculation: "VNĐ", sponsorDate: "2026-11-28T00:00:00", fileNames: ["thu.pdf"],
};
const params = { memberCode: " All ", from: "2026-11-01", to: "2026-11-30", searchText: "" };
const originalFetch = global.fetch;
const originalBase = OpenAPI.BASE;
const originalCredentials = OpenAPI.WITH_CREDENTIALS;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  global.fetch = jest.fn().mockRejectedValue(new Error("Unexpected fetch"));
});
afterEach(() => {
  global.fetch = originalFetch;
  OpenAPI.BASE = originalBase;
  OpenAPI.WITH_CREDENTIALS = originalCredentials;
  localStorage.clear();
  sessionStorage.clear();
  jest.restoreAllMocks();
});

const listRequests = [
  { name: "list", call: (signal?: AbortSignal) => getListSponsor({ ...params, signal }), path: "/api/Sponsor/admin/2026-11-01/2026-11-30/All/1/6" },
  { name: "quarter", call: (signal?: AbortSignal) => getSponsorHistory({ memberCode: " DV001 ", quarter: 4, year: 2026, signal }), path: "/api/Sponsor/DV001/4/2026" },
  { name: "year", call: (signal?: AbortSignal) => getSponsorHistoryByYear({ memberCode: " DV001 ", year: 2026, signal }), path: "/api/Sponsor/DV001/2026" },
];

describe.each(listRequests)("Sponsor GET $name", ({ call, path }) => {
  test("gửi đúng endpoint, chỉ một GET và giữ nguyên dữ liệu backend", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: [sponsor] }));
    global.fetch = fetchMock;
    await expect(call()).resolves.toEqual([sponsor]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(new URL(fetchMock.mock.calls[0][0], window.location.origin).pathname).toBe(path);
    expect(fetchMock.mock.calls[0][1].method).toBe("GET");
  });

  test("không có dữ liệu trả mảng rỗng", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));
    await expect(call()).resolves.toEqual([]);
  });

  test("response null không được xem là danh sách hợp lệ", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: null }));
    await expect(call()).rejects.toThrow();
  });

  test("lỗi 500 vẫn là lỗi HTTP, không fallback dữ liệu giả", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 500, body: { title: "Server error" } }));
    await expect(call()).rejects.toMatchObject({ status: 500 });
  });

  test("signal hủy sẵn không gửi request", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(call(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

test("list/count dùng cùng bộ lọc và wildcard Sponsor hai dấu gạch dưới", async () => {
  const fetchMock = jest.fn()
    .mockResolvedValueOnce(createMockResponse({ body: [sponsor] }))
    .mockResolvedValueOnce(createMockResponse({ body: { count: 25 } }));
  global.fetch = fetchMock;
  await getListSponsor({ ...params, searchText: "  ", pageNumber: 3, pageSize: 12 });
  await getCountSponsor({ ...params, searchText: "  " });
  const listUrl = new URL(fetchMock.mock.calls[0][0], window.location.origin);
  const countUrl = new URL(fetchMock.mock.calls[1][0], window.location.origin);
  expect(listUrl.pathname).toBe("/api/Sponsor/admin/2026-11-01/2026-11-30/All/3/12");
  expect(countUrl.pathname).toBe("/api/Sponsor/admin/count/2026-11-01/2026-11-30/All");
  expect(listUrl.searchParams.get("searchText")).toBe("__@_@__");
  expect(countUrl.searchParams.get("searchText")).toBe("__@_@__");
});

test("encode mã thành viên/từ khóa, không thêm query ngoài ý muốn", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));
  global.fetch = fetchMock;
  await getListSponsor({ ...params, memberCode: " DV/01 ", searchText: "  Học bổng & pageSize=99  " });
  const url = new URL(fetchMock.mock.calls[0][0], window.location.origin);
  expect(url.pathname.split("/").map(decodeURIComponent)).toContain("DV/01");
  expect(url.searchParams.get("searchText")).toBe("Học bổng & pageSize=99");
  expect(url.searchParams.has("pageSize")).toBe(false);
});

test.each([
  { body: 0, expected: { count: 0 } },
  { body: 25, expected: { count: 25 } },
  { body: { count: 0 }, expected: { count: 0 } },
  { body: { count: 25 }, expected: { count: 25 } },
])("count nhận đúng response $body", async ({ body, expected }) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getCountSponsor(params)).resolves.toEqual(expected);
});

test.each([null, {}, { count: "25" }])("count sai dạng %j phải báo lỗi", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getCountSponsor(params)).rejects.toThrow();
});

test.each([
  { count: 25, sum: 9250000 },
  { count: 0, sum: 0 },
])("giữ tổng tiền toàn bộ kết quả từ API count: %j", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getCountSponsor(params)).resolves.toEqual(body);
});

test("POST giữ nguyên multipart, mọi file và tên field, dùng base và cookie credentials chung", async () => {
  OpenAPI.BASE = "https://api.example.test";
  OpenAPI.WITH_CREDENTIALS = true;
  const input = new FormData();
  input.append("MemberCode", "DV001");
  input.append("SponsorDate", "2026-11-28");
  input.append("Quantity", "2");
  input.append("UnitPrice", "125000");
  input.append("Files", new File(["pdf"], "thu.pdf", { type: "application/pdf" }));
  input.append("Files", new File(["png"], "anh.png", { type: "image/png" }));
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: sponsor }));
  global.fetch = fetchMock;

  await expect(addSponsor(input)).resolves.toEqual(sponsor);
  const [url, options] = fetchMock.mock.calls[0];
  expect(url).toBe("https://api.example.test/api/Sponsor");
  expect(options.method).toBe("POST");
  expect(options.body).toBe(input);
  expect((options.body as FormData).getAll("Files")).toHaveLength(2);
  expect(new Headers(options.headers).get("Authorization")).toBeNull();
  expect(new Headers(options.headers).has("Content-Type")).toBe(false);
  expect(options.credentials).toBe("include");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("POST giữ response nghiệp vụ để page không báo thành công khi mã không tồn tại", async () => {
  const body = { msg: "Member code does not exist" };
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(addSponsor(new FormData())).resolves.toEqual(body);
});

test("POST lỗi 400 giữ status và chi tiết lỗi qua xử lý HTTP chung", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 400, body: { detail: "File không hợp lệ" } }));
  await expect(addSponsor(new FormData())).rejects.toMatchObject({ status: 400, message: expect.stringContaining("File không hợp lệ") });
});

test("PUT dùng id trên URL, gửi đầy đủ ngày và các field cần lưu", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: sponsor }));
  global.fetch = fetchMock;
  await expect(updateSponsor(sponsor)).resolves.toEqual(sponsor);
  const [url, options] = fetchMock.mock.calls[0];
  expect(new URL(url, window.location.origin).pathname).toBe("/api/Sponsor/12");
  expect(options.method).toBe("PUT");
  expect(JSON.parse(options.body)).toEqual(sponsor);
});

test.each([
  { body: true, status: 200, expected: true },
  { body: false, status: 200, expected: false },
  { body: undefined, status: 204, expected: true },
])("DELETE status $status/body $body trả đúng kết quả", async ({ body, status, expected }) => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body, status }));
  global.fetch = fetchMock;
  await expect(deleteSponsor(12)).resolves.toBe(expected);
  expect(new URL(fetchMock.mock.calls[0][0], window.location.origin).pathname).toBe("/api/Sponsor/12");
  expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
});

test("DELETE 404 không được xem là đã xóa thành công", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 404 }));
  await expect(deleteSponsor(999)).rejects.toMatchObject({ status: 404 });
});

test("download trả nguyên Blob và encode tên file, dùng base và cookie credentials chung", async () => {
  OpenAPI.BASE = "https://api.example.test";
  const file = new Blob(["pdf-content"], { type: "application/pdf" });
  const response = createMockResponse({ body: "" });
  response.blob = jest.fn().mockResolvedValue(file);
  const fetchMock = jest.fn().mockResolvedValue(response);
  global.fetch = fetchMock;

  await expect(downloadSponsor(12, "Thư / A#.pdf")).resolves.toBe(file);
  const [url, options] = fetchMock.mock.calls[0];
  expect(url).toBe(`https://api.example.test/api/Sponsor/download/12/${encodeURIComponent("Thư / A#.pdf")}`);
  expect(new Headers(options.headers).get("Authorization")).toBeNull();
  expect(options.credentials).toBe("include");
  expect(options.method).toBe("GET");
});

test("download lỗi HTTP không trả trang lỗi thành file", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 404 }));
  await expect(downloadSponsor(12, "missing.pdf")).rejects.toThrow(/404/);
});

test("count đang chờ nhận AbortSignal và từ chối kết quả trễ sau khi hủy", async () => {
  let resolve!: (value: Response) => void;
  let started!: () => void;
  const ready = new Promise<void>((done) => { started = done; });
  const pending = new Promise<Response>((done) => { resolve = done; });
  const fetchMock = jest.fn().mockImplementation(() => { started(); return pending; });
  global.fetch = fetchMock;
  const controller = new AbortController();
  const result = getCountSponsor({ ...params, signal: controller.signal });
  await ready;
  controller.abort();
  resolve(createMockResponse({ body: { count: 25 } }));
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
  expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
});

test.each([
  { name: "POST", call: () => addSponsor(new FormData()) },
  { name: "PUT", call: () => updateSponsor(sponsor) },
  { name: "DELETE", call: () => deleteSponsor(12) },
  { name: "download", call: () => downloadSponsor(12, "thu.pdf") },
])("$name không nuốt lỗi network", async ({ call }) => {
  const error = new TypeError("Failed to fetch");
  global.fetch = jest.fn().mockRejectedValue(error);
  await expect(call()).rejects.toBe(error);
});
