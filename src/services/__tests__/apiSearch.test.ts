import { search, searchCount } from "../apiSearch";
import { createMockResponse } from "../../utils/testHelpers";

const members = [{
  loginCode: "DV001",
  memberName: "Công ty Việt An",
  email: "vietan@example.test",
  memberType: "Enterprise",
  field: "CNTT",
  market: null,
  targetCustomers: "Doanh nghiệp",
  size: "50-100",
}];

const operations = [
  { name: "search", call: search, prefix: "/api/Search", body: members },
  { name: "searchCount", call: searchCount, prefix: "/api/Search/count", body: { count: 37 } },
];

// Chủ động trả phản hồi trễ để kiểm tra hủy request và thứ tự kết quả.
const createDeferred = <T>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((resolvePromise) => { resolve = resolvePromise; });
  return { promise, resolve };
};

const originalFetch = global.fetch;

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  global.fetch = jest.fn().mockRejectedValue(new Error("Chưa cấu hình fetch cho unit test"));
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe.each(operations)("$name: request và xử lý lỗi", ({ call, prefix, body }) => {
  test("gửi đúng GET mặc định, wildcard Search và trang 1/6; chỉ gọi một request", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body }));
    global.fetch = fetchMock;

    await call();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    const requestUrl = new URL(url, window.location.origin);
    expect(decodeURIComponent(requestUrl.pathname)).toBe(
      `${prefix}/0/___@_@___/___@_@___/___@_@___/___@_@___/1/6`,
    );
    expect(requestUrl.searchParams.get("searchText")).toBe("___@_@___");
    expect(options.method).toBe("GET");
    expect(options.body).toBeUndefined();
  });

  test("đổi bộ lọc và từ khóa toàn khoảng trắng thành wildcard", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body }));
    global.fetch = fetchMock;

    await call({ field: " ", market: "\t", targetCustomer: "", size: "\n", searchText: " \t " });

    const requestUrl = new URL(fetchMock.mock.calls[0][0], window.location.origin);
    expect(decodeURIComponent(requestUrl.pathname)).toBe(
      `${prefix}/0/___@_@___/___@_@___/___@_@___/___@_@___/1/6`,
    );
    expect(requestUrl.searchParams.get("searchText")).toBe("___@_@___");
  });

  test("giữ đúng bộ lọc, Unicode, trang, pageSize và cookie credentials từ API client chung", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body }));
    global.fetch = fetchMock;

    await call({
      memberType: 2, field: " Công nghệ ", market: " Việt Nam ",
      targetCustomer: " Doanh nghiệp ", size: " 50-100 ",
      pageNumber: 4, pageSize: 12, searchText: " Nguyễn  An ",
    });

    const [url, options] = fetchMock.mock.calls[0];
    const requestUrl = new URL(url, window.location.origin);
    expect(decodeURIComponent(requestUrl.pathname)).toBe(
      `${prefix}/2/Công nghệ/Việt Nam/Doanh nghiệp/50-100/4/12`,
    );
    expect(requestUrl.searchParams.get("searchText")).toBe("Nguyễn  An");
    expect(options.credentials).toBe("include");
  });

  test("encode ký tự đặc biệt, không biến bộ lọc thành đường dẫn hoặc query mới", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body }));
    global.fetch = fetchMock;
    const filter = "A/B?C#D%&+";

    await call({ field: filter, searchText: "An & pageSize=999 # +" });

    const requestUrl = new URL(fetchMock.mock.calls[0][0], window.location.origin);
    expect(requestUrl.pathname.split("/").map(decodeURIComponent)).toEqual([
      ...prefix.split("/"), "0", filter, "___@_@___", "___@_@___", "___@_@___", "1", "6",
    ]);
    expect(requestUrl.searchParams.get("searchText")).toBe("An & pageSize=999 # +");
    expect(requestUrl.searchParams.get("onlyActive")).toBe("true");
    expect(Array.from(requestUrl.searchParams.keys())).toEqual([
      "searchText",
      "onlyActive",
    ]);
    expect(requestUrl.hash).toBe("");
  });

  test.each([3, 5])("truyền nguyên mã loại %s, không tự đổi phân loại trong service", async (memberType) => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body }));
    global.fetch = fetchMock;

    await call({ memberType });

    expect(new URL(fetchMock.mock.calls[0][0], window.location.origin).pathname).toContain(`${prefix}/${memberType}/`);
  });

  test.each([400, 401, 404, 503])("giữ HTTP %s thành lỗi, không trả dữ liệu rỗng thành công", async (status) => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status, body: { message: "Request failed" } }));

    await expect(call()).rejects.toMatchObject({ name: "ApiStatusError", status });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test.each([
    { label: "network", error: new TypeError("Failed to fetch") },
    { label: "timeout", error: new DOMException("Request timed out", "TimeoutError") },
  ])("giữ nguyên lỗi $label", async ({ error }) => {
    global.fetch = jest.fn().mockRejectedValue(error);

    await expect(call()).rejects.toBe(error);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("signal đã hủy không phát request lên network", async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(call({ signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe("search: kết quả danh sách", () => {
  test("giữ nguyên record API và field nullable, không tự đổi tên/loại thành viên", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: members }));

    await expect(search()).resolves.toEqual(members);
  });

  test("mảng rỗng là kết quả không tìm thấy hợp lệ", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));

    await expect(search()).resolves.toEqual([]);
  });

  test.each<{ label: string; response: Parameters<typeof createMockResponse>[0] }>([
    { label: "null", response: { body: null } },
    { label: "body trống", response: {} },
    { label: "204 không có danh sách", response: { status: 204 } },
    { label: "object thông báo", response: { body: { message: "OK" } } },
    { label: "trang HTML", response: { body: "<html>Login</html>", isHtml: true } },
  ])("từ chối $label để nơi gọi không nhận dữ liệu sai dạng", async ({ response }) => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse(response));

    await expect(search()).rejects.toThrow("Phản hồi tìm kiếm không hợp lệ.");
  });
});

describe("searchCount: tổng bản ghi", () => {
  test.each([
    { body: 0, expected: 0 },
    { body: 37, expected: 37 },
    { body: { count: 0 }, expected: 0 },
    { body: { count: 37 }, expected: 37 },
  ])("nhận đúng tổng $expected từ response $body, không giới hạn theo pageSize", async ({ body, expected }) => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));

    await expect(searchCount({ pageNumber: 2, pageSize: 6 })).resolves.toBe(expected);
  });

  test.each<{ label: string; response: Parameters<typeof createMockResponse>[0] }>([
    { label: "null", response: { body: null } },
    { label: "body trống", response: {} },
    { label: "204 không có count", response: { status: 204 } },
    { label: "object thiếu count", response: { body: { message: "OK" } } },
    { label: "mảng", response: { body: [] } },
    { label: "count dạng chuỗi", response: { body: { count: "37" } } },
    { label: "count null", response: { body: { count: null } } },
    { label: "count boolean", response: { body: { count: false } } },
    { label: "trang HTML", response: { body: "<html>Login</html>", isHtml: true } },
  ])("từ chối $label, không giả thành tổng 0 hoặc kiểu dữ liệu khác", async ({ response }) => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse(response));

    await expect(searchCount()).rejects.toThrow("Phản hồi số lượng tìm kiếm không hợp lệ.");
  });
});

describe.each(operations)("$name: JSON không đọc được", ({ call }) => {
  test("báo lỗi response thay vì thành công với undefined hoặc tổng 0", async () => {
    const parseError = new SyntaxError("Invalid JSON");
    const response = createMockResponse({ body: {} });
    response.json = jest.fn().mockRejectedValue(parseError);
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = jest.fn().mockResolvedValue(response);

    await expect(call()).rejects.toThrow(/Phản hồi .*không hợp lệ\./);
    expect(consoleError).toHaveBeenCalledWith(parseError);
  });
});

test("hủy đồng thời list/count đang chờ và không nhận phản hồi đến sau khi hủy", async () => {
  const listResponse = createDeferred<Response>();
  const countResponse = createDeferred<Response>();
  const started = createDeferred<void>();
  const fetchMock = jest.fn()
    .mockImplementationOnce(() => listResponse.promise)
    .mockImplementationOnce(() => { started.resolve(); return countResponse.promise; });
  global.fetch = fetchMock;
  const controller = new AbortController();
  const list = search({ signal: controller.signal });
  const count = searchCount({ signal: controller.signal });
  await started.promise;

  controller.abort();
  listResponse.resolve(createMockResponse({ body: members }));
  countResponse.resolve(createMockResponse({ body: { count: 37 } }));

  await expect(list).rejects.toMatchObject({ name: "AbortError" });
  await expect(count).rejects.toMatchObject({ name: "AbortError" });
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
  expect(fetchMock.mock.calls[1][1].signal.aborted).toBe(true);
});

test("hủy tìm kiếm cũ không hủy request mới hoặc đổi kết quả của request mới", async () => {
  const oldResponse = createDeferred<Response>();
  const oldStarted = createDeferred<void>();
  const fetchMock = jest.fn()
    .mockImplementationOnce(() => { oldStarted.resolve(); return oldResponse.promise; })
    .mockResolvedValueOnce(createMockResponse({ body: members }));
  global.fetch = fetchMock;
  const controller = new AbortController();
  const oldRequest = search({ searchText: "Cũ", signal: controller.signal });
  await oldStarted.promise;
  controller.abort();
  const newRequest = search({ searchText: "Việt An", signal: new AbortController().signal });
  oldResponse.resolve(createMockResponse({ body: [] }));

  await expect(oldRequest).rejects.toMatchObject({ name: "AbortError" });
  await expect(newRequest).resolves.toEqual(members);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(fetchMock.mock.calls[1][1].signal.aborted).toBe(false);
});
