import * as categoryApi from "../apiCategory";
import { clearCategoryCache, fetchCategoryWithCache, isCategoryCacheFresh } from "../categoryCache";
import { createMockResponse } from "../../utils/testHelpers";

const item = { code: "DM/01", name: "Danh mục thử", description: "Mô tả" };
const updated = { name: "Tên mới", description: "" };
const categories = [
  { key: "industries" as const, path: "/api/Industry", list: categoryApi.getIndustries, create: () => categoryApi.createIndustry(item), update: () => categoryApi.updateIndustry(item.code, updated), remove: () => categoryApi.deleteIndustry(item.code) },
  { key: "markets" as const, path: "/api/Market", list: categoryApi.getMarkets, create: () => categoryApi.createMarket(item), update: () => categoryApi.updateMarket(item.code, updated), remove: () => categoryApi.deleteMarket(item.code) },
  { key: "targetCustomers" as const, path: "/api/TargetCustomer", list: categoryApi.getTargetCustomers, create: () => categoryApi.createTargetCustomer(item), update: () => categoryApi.updateTargetCustomer(item.code, updated), remove: () => categoryApi.deleteTargetCustomer(item.code) },
  { key: "certificates" as const, path: "/api/Certificate", list: categoryApi.getCertificates, create: () => categoryApi.createCertificate(item), update: () => categoryApi.updateCertificate(item.code, updated), remove: () => categoryApi.deleteCertificate(item.code) },
];
const originalFetch = global.fetch;
beforeEach(() => {
  clearCategoryCache();
  global.fetch = jest.fn().mockRejectedValue(new Error("Unexpected fetch"));
});
afterEach(() => { global.fetch = originalFetch; clearCategoryCache(); jest.restoreAllMocks(); });

describe.each(categories)("Category $key", ({ key, path, list, create, update, remove }) => {
  test("GET giữ nguyên dữ liệu nullable và encode query tìm kiếm", async () => {
    const records = [{ ...item, description: null }];
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: records }));
    global.fetch = fetchMock;
    await expect(list("Việt & name=other")).resolves.toEqual(records);
    const url = new URL(fetchMock.mock.calls[0][0], window.location.origin);
    expect(url.pathname).toBe(path);
    expect(url.searchParams.get("searchText")).toBe("Việt & name=other");
    expect(Array.from(url.searchParams.keys())).toEqual(["searchText"]);
    expect(fetchMock.mock.calls[0][1].method).toBe("GET");
  });

  test("GET không truyền tìm kiếm không thêm query undefined và nhận được []", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));
    global.fetch = fetchMock;
    await expect(list()).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0][0]).toBe(path);
  });

  test.each(["create", "update", "remove"] as const)("%s gửi đúng payload, chỉ invalidate đúng danh mục", async (action) => {
    await fetchCategoryWithCache(key, async () => [item]);
    await fetchCategoryWithCache("clubs", async () => [{ code: "CLB001" }]);
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: item }));
    global.fetch = fetchMock;
    const calls = { create, update, remove };
    await calls[action]();
    const [url, options] = fetchMock.mock.calls[0];
    const expected = {
      create: { url: path, method: "POST", body: JSON.stringify(item) },
      update: { url: `${path}/DM%2F01`, method: "PUT", body: JSON.stringify(key === "certificates" ? { ...updated, code: item.code } : updated) },
      remove: { url: `${path}/DM%2F01`, method: "DELETE", body: undefined },
    };
    expect(url).toBe(expected[action].url);
    expect(options.method).toBe(expected[action].method);
    expect(options.body).toBe(expected[action].body);
    expect(isCategoryCacheFresh(key)).toBe(false);
    expect(isCategoryCacheFresh("clubs")).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test.each(["list", "create", "update", "remove"] as const)("%s lỗi HTTP không báo thành công hoặc invalidate cache", async (action) => {
    await fetchCategoryWithCache(key, async () => [item]);
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 500, body: { title: "Server error" } }));
    const calls = { list: () => list(), create, update, remove };
    await expect(calls[action]()).rejects.toMatchObject({ status: 500 });
    expect(isCategoryCacheFresh(key)).toBe(true);
  });

  test("DELETE 204 không parse JSON rỗng và trả thành công", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
    await expect(remove()).resolves.toBe(true);
  });

  test("GET hủy sẵn không gửi request", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(list(undefined, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test("GET lỗi network không bị chuyển thành danh sách rỗng", async () => {
    const error = new TypeError("Failed to fetch");
    global.fetch = jest.fn().mockRejectedValue(error);
    await expect(list()).rejects.toBe(error);
  });
});

const field = { ...item, industryCode: "CN01", groups: [{ id: 1, name: "Nhóm con", description: null }] };
const fieldOperations = [
  { name: "list", call: (signal?: AbortSignal) => categoryApi.getFields({ industryCode: "CN/01", searchText: "Việt & An", signal }), path: "/api/Field?industryCode=CN%2F01&searchText=Vi%E1%BB%87t%20%26%20An", method: "GET", body: undefined, response: [field] },
  { name: "detail", call: (signal?: AbortSignal) => categoryApi.getFieldByCode("DM/01", signal), path: "/api/Field/DM%2F01", method: "GET", body: undefined, response: field },
  { name: "create", call: () => categoryApi.createField(field), path: "/api/Field", method: "POST", body: JSON.stringify(field), response: field },
  { name: "update", call: () => categoryApi.updateField("DM/01", { ...updated, industryCode: "CN02", groups: [] }), path: "/api/Field/DM%2F01", method: "PUT", body: JSON.stringify({ ...updated, industryCode: "CN02", groups: [] }), response: field },
  { name: "delete", call: () => categoryApi.deleteField("DM/01"), path: "/api/Field/DM%2F01", method: "DELETE", body: undefined, response: true },
];

describe.each(fieldOperations)("Field $name", ({ call, path, method, body, response }) => {
  test("giữ nhóm con và gửi đúng request của lĩnh vực", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: response }));
    global.fetch = fetchMock;
    await expect(call()).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledWith(path, expect.objectContaining({ method, body }));
  });

  test("HTTP 404 không fallback sang lĩnh vực khác", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 404 }));
    await expect(call()).rejects.toMatchObject({ status: 404 });
  });
});

test("getFields không tham số chỉ gọi /api/Field", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));
  global.fetch = fetchMock;
  await expect(categoryApi.getFields()).resolves.toEqual([]);
  expect(fetchMock.mock.calls[0][0]).toBe("/api/Field");
});

test.each([
  { call: (signal: AbortSignal) => categoryApi.getFields({ signal }) },
  { call: (signal: AbortSignal) => categoryApi.getFieldByCode("DM01", signal) },
])("lĩnh vực nhận signal hủy", async ({ call }) => {
  const controller = new AbortController();
  controller.abort();
  await expect(call(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect(global.fetch).not.toHaveBeenCalled();
});

test.each([
  "23503: FK_Fields_Industries_IndustryCode",
  { detail: "23503: FK_Fields_Industries_IndustryCode" },
])("xóa ngành đang có lĩnh vực báo lỗi nghiệp vụ và giữ cache", async (body) => {
  await fetchCategoryWithCache("industries", async () => [item]);
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 409, body }));
  await expect(categoryApi.deleteIndustry("CN01")).rejects.toThrow("Không thể xóa ngành nghề đang chứa các lĩnh vực trực thuộc.");
  expect(isCategoryCacheFresh("industries")).toBe(true);
});
