import { addDocument, deleteDocument, downloadDocument, getListDocument } from "../apiDocument";
import { OpenAPI } from "../generated";
import { createMockResponse } from "../../utils/testHelpers";

const document = { fileName: "Thư", fileUpload: null, fileExtension: ".pdf" };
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

test("GET danh sách giữ metadata tài liệu", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: [document] }));
  global.fetch = fetchMock;
  await expect(getListDocument()).resolves.toEqual([document]);
  expect(fetchMock).toHaveBeenCalledWith("/api/Document", expect.objectContaining({ method: "GET" }));
});

test("GET không có tài liệu trả []", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));
  await expect(getListDocument()).resolves.toEqual([]);
});

test("GET trang HTML không được xem là không có tài liệu", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: "<html>Login</html>", isHtml: true }));
  await expect(getListDocument()).rejects.toThrow();
});

test("POST gửi đúng field multipart và giữ nguyên tệp", async () => {
  const file = new File(["pdf"], "Thư.pdf", { type: "application/pdf" });
  // JSDOM thiếu hai API Blob của trình duyệt; bổ sung trên riêng fixture này.
  Object.assign(file, {
    stream: () => new ReadableStream(),
    arrayBuffer: async () => new TextEncoder().encode("pdf").buffer,
  });
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: "Uploaded" }));
  global.fetch = fetchMock;
  await expect(addDocument({ fileName: "Thư", fileUpload: file, fileExtension: ".pdf" })).resolves.toBe("Uploaded");
  const [url, options] = fetchMock.mock.calls[0];
  const body = options.body as FormData;
  expect(url).toBe("/api/Document");
  expect(options.method).toBe("POST");
  expect(body.get("FileName")).toBe("Thư");
  expect(body.get("FileExtension")).toBe(".pdf");
  expect(body.get("FileUpload")).toBeInstanceOf(File);
  expect((body.get("FileUpload") as File).name).toBe("Thư.pdf");
  expect((body.get("FileUpload") as File).size).toBe(3);
  expect(options.headers.has("Content-Type")).toBe(false);
});

test("DELETE tên có ký tự đặc biệt gửi qua query, 204 không parse JSON rỗng", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
  global.fetch = fetchMock;
  await deleteDocument("Thư & A#.pdf");
  const url = new URL(fetchMock.mock.calls[0][0], window.location.origin);
  expect(url.pathname).toBe("/api/Document");
  expect(url.searchParams.get("fileName")).toBe("Thư & A#.pdf");
  expect(Array.from(url.searchParams.keys())).toEqual(["fileName"]);
  expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
});

test("download dùng base và cookie credentials chung và giữ nguyên Blob", async () => {
  OpenAPI.BASE = "https://api.example.test";
  OpenAPI.WITH_CREDENTIALS = true;
  const blob = new Blob(["pdf"], { type: "application/pdf" });
  const response = createMockResponse({ body: "" });
  response.blob = jest.fn().mockResolvedValue(blob);
  const fetchMock = jest.fn().mockResolvedValue(response);
  global.fetch = fetchMock;
  await expect(downloadDocument("Thư & A#.pdf")).resolves.toBe(blob);
  const [url, options] = fetchMock.mock.calls[0];
  const requestUrl = new URL(url, window.location.origin);
  expect(requestUrl.origin).toBe("https://api.example.test");
  expect(requestUrl.pathname).toBe("/api/Document/download");
  expect(requestUrl.searchParams.get("fileName")).toBe("Thư & A#.pdf");
  expect(new Headers(options.headers).get("Authorization")).toBeNull();
  expect(options.credentials).toBe("include");
});

test("download 404 không trả trang lỗi thành tệp", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 404 }));
  await expect(downloadDocument("missing.pdf")).rejects.toThrow(/404/);
});

test.each([
  { name: "GET", call: () => getListDocument() },
  { name: "POST", call: () => addDocument({ fileName: "A", fileUpload: new File(["pdf"], "A.pdf"), fileExtension: ".pdf" }) },
  { name: "DELETE", call: () => deleteDocument("A.pdf") },
])("$name giữ HTTP status khi thất bại", async ({ call }) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 500 }));
  await expect(call()).rejects.toMatchObject({ status: 500 });
});

test("GET đã hủy không phát request", async () => {
  const controller = new AbortController();
  controller.abort();
  await expect(getListDocument({ signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
  expect(global.fetch).not.toHaveBeenCalled();
});

test("download giữ lỗi network", async () => {
  const error = new TypeError("Failed to fetch");
  global.fetch = jest.fn().mockRejectedValue(error);
  await expect(downloadDocument("A.pdf")).rejects.toBe(error);
});
