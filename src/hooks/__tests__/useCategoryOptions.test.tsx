import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useCategoryOptions, type CategoryOptionsConfig, type FieldOption } from "../useCategoryOptions";
import * as apiCategory from "../../services/apiCategory";
import * as apiClub from "../../services/apiClub";
import * as apiEnterprise from "../../services/apiEnterpriseCustomer";
import {
  clearCategoryCache,
  fetchCategoryWithCache,
  getCachedCategoryData,
  invalidateCategoryCache,
  SWR_REVALIDATE_COOLDOWN_MS,
  type CategoryCacheKey,
} from "../../services/categoryCache";

jest.mock("../../services/apiCategory", () => ({
  getIndustries: jest.fn(),
  getFields: jest.fn(),
  getMarkets: jest.fn(),
  getTargetCustomers: jest.fn(),
  getCertificates: jest.fn(),
}));

jest.mock("../../services/apiClub", () => ({
  getClubs: jest.fn(),
}));

jest.mock("../../services/apiEnterpriseCustomer", () => ({
  getListEnterprise: jest.fn(),
}));

const mockedApi = apiCategory as jest.Mocked<typeof apiCategory>;
const mockedClubApi = apiClub as jest.Mocked<typeof apiClub>;
const mockedEnterpriseApi = apiEnterprise as jest.Mocked<typeof apiEnterprise>;

const mockIndustries = [
  { code: "CN001", name: "Công nghệ thông tin" },
  { code: "GD003", name: "Giáo dục" },
];

const mockFields = [
  { code: "LV001", name: "Trí tuệ nhân tạo", industryCode: "CN001" },
  { code: "LV002", name: "Phần mềm giáo dục", industryCode: "GD003" },
];

const mockMarkets = [{ code: "TT_VN", name: "Việt Nam" }];
const mockTargets = [{ code: "KH_SME", name: "Doanh nghiệp vừa và nhỏ" }];
const mockCertificates = [{ code: "ISO9001", name: "ISO 9001" }];
const mockClubs = [{ code: "CLB0001", nameVi: "Câu lạc bộ CIO" }];
const mockEnterprises = [{ loginCode: "DN001", nameVi: "Công ty Alta" }];

type CategoryCase = {
  key: CategoryCacheKey;
  api:
    | typeof mockedApi.getIndustries
    | typeof mockedApi.getFields
    | typeof mockedClubApi.getClubs
    | typeof mockedEnterpriseApi.getListEnterprise;
  records: unknown[];
  expected: FieldOption[];
};

const categoryCases: CategoryCase[] = [
  { key: "industries", api: mockedApi.getIndustries, records: mockIndustries, expected: [{ value: "CN001", label: "Công nghệ thông tin" }, { value: "GD003", label: "Giáo dục" }] },
  { key: "fields", api: mockedApi.getFields, records: mockFields, expected: [{ value: "LV001", label: "Trí tuệ nhân tạo", industryCode: "CN001" }, { value: "LV002", label: "Phần mềm giáo dục", industryCode: "GD003" }] },
  { key: "markets", api: mockedApi.getMarkets, records: mockMarkets, expected: [{ value: "TT_VN", label: "Việt Nam" }] },
  { key: "targetCustomers", api: mockedApi.getTargetCustomers, records: mockTargets, expected: [{ value: "KH_SME", label: "Doanh nghiệp vừa và nhỏ" }] },
  { key: "certificates", api: mockedApi.getCertificates, records: mockCertificates, expected: [{ value: "ISO9001", label: "ISO 9001" }] },
  { key: "clubs", api: mockedClubApi.getClubs, records: mockClubs, expected: [{ value: "CLB0001", label: "Câu lạc bộ CIO" }] },
  { key: "enterprises", api: mockedEnterpriseApi.getListEnterprise, records: mockEnterprises, expected: [{ value: "DN001", label: "Công ty Alta" }] },
];

// Điều khiển thứ tự phản hồi, giữ nguyên cache thật thay vì giả lập cache.
function createDeferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

// Cho phép đổi config trên cùng một instance của hook.
function renderOptions(config: CategoryOptionsConfig = {}) {
  return renderHook((options: CategoryOptionsConfig) => useCategoryOptions(options), { initialProps: config });
}

describe("useCategoryOptions", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    clearCategoryCache();
    mockedApi.getIndustries.mockResolvedValue(mockIndustries);
    mockedApi.getFields.mockResolvedValue(mockFields);
    mockedApi.getMarkets.mockResolvedValue(mockMarkets);
    mockedApi.getTargetCustomers.mockResolvedValue(mockTargets);
    mockedApi.getCertificates.mockResolvedValue(mockCertificates);
    mockedClubApi.getClubs.mockResolvedValue(mockClubs as any);
    mockedEnterpriseApi.getListEnterprise.mockResolvedValue(
      mockEnterprises as any,
    );
  });

  afterEach(() => {
    cleanup();
    clearCategoryCache();
    jest.restoreAllMocks();
  });

  // Kiểm tra chế độ chọn lọc chỉ gọi đúng API được bật cờ và truyền AbortSignal.
  test("chỉ gọi API của các danh mục được bật trong config", async () => {
    const { result } = renderHook(() =>
      useCategoryOptions({
        fields: true,
        markets: true,
        clubs: true,
        enterprises: true,
      }),
    );

    await waitFor(() => {
      expect(result.current.fields).toHaveLength(2);
    });

    expect(result.current.markets).toHaveLength(1);
    expect(result.current.clubs).toEqual([
      { value: "CLB0001", label: "Câu lạc bộ CIO" },
    ]);
    expect(result.current.enterprises).toEqual([
      { value: "DN001", label: "Công ty Alta" },
    ]);
    expect(mockedApi.getFields).toHaveBeenCalledWith({
      signal: expect.any(AbortSignal),
    });
    expect(mockedApi.getMarkets).toHaveBeenCalledWith(
      undefined,
      expect.any(AbortSignal),
    );
    expect(mockedClubApi.getClubs).toHaveBeenCalledWith(expect.any(AbortSignal));
    expect(mockedEnterpriseApi.getListEnterprise).toHaveBeenCalledWith({
      pageNumber: 1,
      pageSize: 1000,
      signal: expect.any(AbortSignal),
    });
    expect(mockedApi.getIndustries).not.toHaveBeenCalled();
    expect(mockedApi.getTargetCustomers).not.toHaveBeenCalled();
    expect(mockedApi.getCertificates).not.toHaveBeenCalled();
  });

  // Kiểm tra cache-first dùng lại dữ liệu RAM trong thời hạn TTL, không gọi lại API.
  test("tái sử dụng cache ở chế độ cache-first và không gọi trùng API khi mount lại", async () => {
    const { result: firstResult } = renderHook(() =>
      useCategoryOptions({ markets: true }),
    );
    await waitFor(() => expect(firstResult.current.markets).toHaveLength(1));
    expect(mockedApi.getMarkets).toHaveBeenCalledTimes(1);

    mockedApi.getMarkets.mockResolvedValueOnce([
      ...mockMarkets,
      { code: "TT_JP", name: "Nhật Bản" },
    ]);

    const { result: secondResult } = renderHook(() =>
      useCategoryOptions({ markets: true }),
    );
    expect(secondResult.current.markets).toHaveLength(1);
    expect(secondResult.current.loading).toBe(false);
    expect(mockedApi.getMarkets).toHaveBeenCalledTimes(1);
  });

  // Kiểm tra khử trùng lặp request khi nhiều component mount song song.
  test("khử trùng lặp khi hai hook mount song song cùng lúc", async () => {
    let resolveIndustries!: (value: typeof mockIndustries) => void;
    mockedApi.getIndustries.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveIndustries = resolve;
        }),
    );

    const { result: first } = renderHook(() =>
      useCategoryOptions({ industries: true }),
    );
    const { result: second } = renderHook(() =>
      useCategoryOptions({ industries: true }),
    );

    expect(mockedApi.getIndustries).toHaveBeenCalledTimes(1);
    resolveIndustries(mockIndustries);

    await waitFor(() => expect(first.current.industries).toHaveLength(2));
    await waitFor(() => expect(second.current.industries).toHaveLength(2));
  });

  // Kiểm tra invalidateCategoryCache buộc mount kế tiếp nạp lại dữ liệu mới từ server.
  test("gọi lại API sau khi invalidateCategoryCache được kích hoạt", async () => {
    const { result: firstResult } = renderHook(() =>
      useCategoryOptions({ markets: true }),
    );
    await waitFor(() => expect(firstResult.current.markets).toHaveLength(1));
    expect(mockedApi.getMarkets).toHaveBeenCalledTimes(1);

    mockedApi.getMarkets.mockResolvedValueOnce([
      ...mockMarkets,
      { code: "TT_JP", name: "Nhật Bản" },
    ]);
    invalidateCategoryCache(["markets"]);

    const { result: secondResult } = renderHook(() =>
      useCategoryOptions({ markets: true }),
    );
    await waitFor(() => expect(secondResult.current.markets).toHaveLength(2));
    expect(mockedApi.getMarkets).toHaveBeenCalledTimes(2);
  });

  // Kiểm tra SWR: trả ngay cache cũ không chặn loading và gọi ngầm sau cooldown.
  test("chế độ swr trả ngay cache cũ và gọi ngầm cập nhật mới sau cooldown", async () => {
    let now = 1_000_000;
    const dateSpy = jest.spyOn(Date, "now").mockImplementation(() => now);

    try {
      const { result: firstResult } = renderHook(() =>
        useCategoryOptions({ markets: true, freshness: "swr" }),
      );
      await waitFor(() => expect(firstResult.current.markets).toHaveLength(1));
      expect(mockedApi.getMarkets).toHaveBeenCalledTimes(1);

      // Trong thời gian cooldown 30s không gọi ngầm lại.
      now += 10_000;
      const { result: withinCooldown } = renderHook(() =>
        useCategoryOptions({ markets: true, freshness: "swr" }),
      );
      expect(withinCooldown.current.markets).toHaveLength(1);
      expect(withinCooldown.current.loading).toBe(false);
      expect(mockedApi.getMarkets).toHaveBeenCalledTimes(1);

      // Quá cooldown: trả ngay cache cũ rồi cập nhật mới sau khi API ngầm xong.
      now += SWR_REVALIDATE_COOLDOWN_MS;
      mockedApi.getMarkets.mockResolvedValueOnce([
        ...mockMarkets,
        { code: "TT_JP", name: "Nhật Bản" },
      ]);

      const { result: afterCooldown } = renderHook(() =>
        useCategoryOptions({ markets: true, freshness: "swr" }),
      );
      expect(afterCooldown.current.markets).toHaveLength(1);
      expect(afterCooldown.current.loading).toBe(false);

      await waitFor(() =>
        expect(afterCooldown.current.markets).toHaveLength(2),
      );
      expect(mockedApi.getMarkets).toHaveBeenCalledTimes(2);
    } finally {
      dateSpy.mockRestore();
    }
  });

  // Kiểm tra lọc Lĩnh vực theo Ngành trên RAM mà không gọi lại API.
  test("lọc fields theo industryCode trên RAM khi đổi ngành", async () => {
    const { result, rerender } = renderHook(
      ({ industryCode }: { industryCode?: string }) =>
        useCategoryOptions({
          industries: true,
          fields: true,
          industryCode,
        }),
      { initialProps: { industryCode: undefined as string | undefined } },
    );

    await waitFor(() => expect(result.current.fields).toHaveLength(2));

    rerender({ industryCode: "GD003" });
    expect(result.current.fields.map((f) => f.value)).toEqual(["LV002"]);
    expect(mockedApi.getFields).toHaveBeenCalledTimes(1);
  });

  test("không bật danh mục nào thì trả mảng rỗng và không gọi API", () => {
    const { result } = renderOptions();
    categoryCases.forEach(({ key, api }) => {
      expect(result.current[key]).toEqual([]);
      expect(api).not.toHaveBeenCalled();
    });
    expect(result.current.loading).toBe(false);
  });

  describe.each(categoryCases)("danh mục $key", ({ key, api, records, expected }) => {
    test("chỉ tải đúng API được bật và map đúng mã/tên", async () => {
      const { result } = renderOptions({ [key]: true });
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current[key]).toEqual(expected);
      expect(api).toHaveBeenCalledTimes(1);
      categoryCases.filter((entry) => entry.key !== key).forEach((entry) => expect(entry.api).not.toHaveBeenCalled());
    });

    test("tắt cờ không được giữ options cũ; bật lại dùng cache hợp lệ", async () => {
      const { result, rerender } = renderOptions({ [key]: true });
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current[key]).toEqual(expected);
      rerender({ [key]: false });
      expect(result.current[key]).toEqual([]);
      expect(result.current.loading).toBe(false);
      rerender({ [key]: true });
      expect(result.current[key]).toEqual(expected);
      expect(api).toHaveBeenCalledTimes(1);
    });

    test("bỏ qua dòng lỗi/mã trống trong cache, không làm sập form", async () => {
      const idKey = key === "enterprises" ? "loginCode" : "code";
      const invalid = [null, undefined, false, 7, "bad", {}, { [idKey]: "" }, { [idKey]: "   " }];
      await fetchCategoryWithCache(key, () => Promise.resolve([...invalid, ...records]));
      let rendered!: ReturnType<typeof renderOptions>;
      expect(() => { rendered = renderOptions({ [key]: true }); }).not.toThrow();
      expect(rendered.result.current[key]).toEqual(expected);
      expect(api).not.toHaveBeenCalled();
    });
  });

  test.each([
    { key: "industries", record: { code: "CN01", name: "" }, expected: [{ value: "CN01", label: "CN01" }] },
    { key: "fields", record: { code: "LV01", name: "", industryCode: "CN01" }, expected: [{ value: "LV01", label: "LV01", industryCode: "CN01" }] },
    { key: "clubs", record: { code: "CLB01", nameVi: {} }, expected: [{ value: "CLB01", label: "CLB01" }] },
    { key: "enterprises", record: { loginCode: "DN01", nameVi: {} }, expected: [{ value: "DN01", label: "DN01" }] },
  ] as const)("$key có tên trống/sai kiểu phải dùng mã thay vì label không hiển thị được", async ({ key, record, expected }) => {
    await fetchCategoryWithCache(key, () => Promise.resolve([record]));
    const { result } = renderOptions({ [key]: true });
    expect(result.current[key]).toEqual(expected);
  });

  test("config mới cùng giá trị không gọi lại API hoặc reset options", async () => {
    const { result, rerender } = renderOptions({ markets: true });
    await waitFor(() => expect(result.current.loading).toBe(false));
    rerender({ markets: true });
    expect(result.current.markets).toEqual([{ value: "TT_VN", label: "Việt Nam" }]);
    expect(mockedApi.getMarkets).toHaveBeenCalledTimes(1);
  });

  test("dòng lỗi trong response API không làm sập mapper hoặc giữ loading mãi", async () => {
    categoryCases.forEach(({ api, records }) => {
      // Giả lập response sai contract tại biên API để kiểm tra mapper.
      const responseMock = api as unknown as jest.MockedFunction<() => Promise<unknown[]>>;
      responseMock.mockResolvedValueOnce([null, undefined, {}, ...records]);
    });
    const { result } = renderOptions({ industries: true, fields: true, markets: true, targetCustomers: true, certificates: true, clubs: true, enterprises: true });
    await waitFor(() => expect(result.current.loading).toBe(false));
    categoryCases.forEach(({ key, expected }) => expect(result.current[key]).toEqual(expected));
  });

  test("loading không tắt khi còn danh mục chưa tải xong", async () => {
    const response = createDeferred<typeof mockFields>();
    mockedApi.getFields.mockReturnValueOnce(response.promise);
    const { result } = renderOptions({ fields: true, markets: true });
    await act(async () => { await Promise.resolve(); });
    expect(result.current.loading).toBe(true);
    await act(async () => response.resolve(mockFields));
    expect(result.current.loading).toBe(false);
    expect(result.current.fields).toEqual(categoryCases[1].expected);
    expect(result.current.markets).toEqual([{ value: "TT_VN", label: "Việt Nam" }]);
  });

  test("bật thêm danh mục chỉ tải phần mới, giữ dữ liệu đã có", async () => {
    const response = createDeferred<typeof mockFields>();
    const { result, rerender } = renderOptions({ industries: true });
    await waitFor(() => expect(result.current.loading).toBe(false));
    mockedApi.getFields.mockReturnValueOnce(response.promise);
    rerender({ industries: true, fields: true });
    expect(result.current.loading).toBe(true);
    expect(result.current.industries).toEqual(categoryCases[0].expected);
    await act(async () => response.resolve(mockFields));
    expect(result.current.fields).toEqual(categoryCases[1].expected);
    expect(mockedApi.getIndustries).toHaveBeenCalledTimes(1);
    expect(mockedApi.getFields).toHaveBeenCalledTimes(1);
  });

  test("tắt danh mục lúc đang tải chặn cập nhật muộn nhưng vẫn giữ cache chia sẻ", async () => {
    const response = createDeferred<typeof mockIndustries>();
    mockedApi.getIndustries.mockReturnValueOnce(response.promise);
    const { result, rerender } = renderOptions({ industries: true });
    expect(result.current.loading).toBe(true);
    rerender({ industries: false });
    expect(result.current.loading).toBe(false);
    await act(async () => response.resolve(mockIndustries));
    expect(result.current.industries).toEqual([]);
    rerender({ industries: true });
    expect(result.current.industries).toEqual(categoryCases[0].expected);
    expect(mockedApi.getIndustries).toHaveBeenCalledTimes(1);
  });

  test("unmount một hook không hủy request đang được hook khác dùng chung", async () => {
    const response = createDeferred<typeof mockIndustries>();
    mockedApi.getIndustries.mockReturnValueOnce(response.promise);
    const { unmount: unmountFirst } = renderOptions({ industries: true });
    const { result: secondResult } = renderOptions({ industries: true });
    const signal = mockedApi.getIndustries.mock.calls[0][1];
    unmountFirst();
    expect(signal?.aborted).toBe(false);
    await act(async () => response.resolve(mockIndustries));
    expect(secondResult.current.industries).toEqual(categoryCases[0].expected);
    expect(secondResult.current.loading).toBe(false);
    expect(mockedApi.getIndustries).toHaveBeenCalledTimes(1);
  });

  test("request hoàn tất sau unmount chỉ làm ấm cache, không gọi lại API khi mount sau", async () => {
    const response = createDeferred<typeof mockMarkets>();
    mockedApi.getMarkets.mockReturnValueOnce(response.promise);
    const { unmount } = renderOptions({ markets: true });
    unmount();
    await act(async () => response.resolve(mockMarkets));
    const { result } = renderOptions({ markets: true });
    expect(result.current.markets).toEqual([{ value: "TT_VN", label: "Việt Nam" }]);
    expect(result.current.loading).toBe(false);
    expect(mockedApi.getMarkets).toHaveBeenCalledTimes(1);
  });

  test("StrictMode vẫn chỉ gửi một request chia sẻ và nhận kết quả ở lượt đang hoạt động", async () => {
    const response = createDeferred<typeof mockMarkets>();
    mockedApi.getMarkets.mockReturnValueOnce(response.promise);
    const { result } = renderHook(() => useCategoryOptions({ markets: true }), { reactStrictMode: true });
    await act(async () => response.resolve(mockMarkets));
    expect(result.current.markets).toEqual([{ value: "TT_VN", label: "Việt Nam" }]);
    expect(result.current.loading).toBe(false);
    expect(mockedApi.getMarkets).toHaveBeenCalledTimes(1);
  });

  test.each([
    new TypeError("Failed to fetch"),
    new DOMException("Timeout", "TimeoutError"),
    new DOMException("Canceled", "AbortError"),
    { status: 503, body: { message: "Unavailable" } },
  ])("một API lỗi %p không làm mất danh mục khác hoặc giữ loading mãi", async (failure) => {
    mockedApi.getIndustries.mockRejectedValueOnce(failure);
    const { result } = renderOptions({ industries: true, markets: true });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.industries).toEqual([]);
    expect(result.current.markets).toEqual([{ value: "TT_VN", label: "Việt Nam" }]);
  });

  test("API bị từ chối không được cache như danh sách rỗng hợp lệ", async () => {
    mockedApi.getIndustries.mockRejectedValueOnce(new Error("Offline"));
    const { result: firstResult } = renderOptions({ industries: true });
    await waitFor(() => expect(firstResult.current.loading).toBe(false));
    const { result: secondResult } = renderOptions({ industries: true });
    await waitFor(() => expect(secondResult.current.industries).toEqual(categoryCases[0].expected));
    expect(mockedApi.getIndustries).toHaveBeenCalledTimes(2);
  });

  test.each([[], null, undefined])("response rỗng %j phải được chuẩn hóa và cache để tránh gọi API liên tục", async (body) => {
    mockedApi.getIndustries.mockResolvedValueOnce(body as unknown as apiCategory.CategoryItem[]);
    const { result: firstResult } = renderOptions({ industries: true });
    await waitFor(() => expect(firstResult.current.loading).toBe(false));
    const { result: secondResult } = renderOptions({ industries: true });
    expect(secondResult.current.industries).toEqual([]);
    expect(secondResult.current.loading).toBe(false);
    expect(mockedApi.getIndustries).toHaveBeenCalledTimes(1);
  });

  test.each([{}, "<html>error</html>"])("response sai dạng %j không được làm cache hợp lệ và chặn lần thử lại", async (body) => {
    mockedApi.getIndustries.mockResolvedValueOnce(body as unknown as apiCategory.CategoryItem[]);
    const { result: firstResult } = renderOptions({ industries: true });
    await waitFor(() => expect(firstResult.current.loading).toBe(false));
    const { result: secondResult } = renderOptions({ industries: true });
    await waitFor(() => expect(secondResult.current.industries).toEqual(categoryCases[0].expected));
    expect(mockedApi.getIndustries).toHaveBeenCalledTimes(2);
  });

  test("refresh sai dạng không xóa cache cũ đang dùng được", async () => {
    await fetchCategoryWithCache("markets", () => Promise.resolve(mockMarkets));
    mockedApi.getMarkets.mockResolvedValueOnce({ message: "Invalid response" } as unknown as apiCategory.CategoryItem[]);
    const { result } = renderOptions({ markets: true, freshness: "always" });
    await act(async () => { await Promise.resolve(); });
    await waitFor(() => expect(mockedApi.getMarkets).toHaveBeenCalledTimes(1));
    expect(result.current.markets).toEqual([{ value: "TT_VN", label: "Việt Nam" }]);
    expect(getCachedCategoryData("markets")).toEqual(mockMarkets);
    expect(result.current.loading).toBe(false);
  });

  test("cache-first chỉ gọi lại khi chạm đúng TTL", async () => {
    let now = 1_000_000;
    jest.spyOn(Date, "now").mockImplementation(() => now);
    await fetchCategoryWithCache("markets", () => Promise.resolve(mockMarkets));
    now += 999;
    const { result: freshResult } = renderOptions({ markets: true, ttlMs: 1000 });
    expect(freshResult.current.markets).toEqual([{ value: "TT_VN", label: "Việt Nam" }]);
    expect(mockedApi.getMarkets).not.toHaveBeenCalled();
    now += 1;
    mockedApi.getMarkets.mockResolvedValueOnce([{ code: "TT_JP", name: "Nhật Bản" }]);
    const { result: expiredResult } = renderOptions({ markets: true, ttlMs: 1000 });
    expect(expiredResult.current.loading).toBe(false);
    await waitFor(() => expect(expiredResult.current.markets).toEqual([{ value: "TT_JP", label: "Nhật Bản" }]));
    expect(mockedApi.getMarkets).toHaveBeenCalledTimes(1);
  });

  test("always dùng cache ngay nhưng vẫn tải mới và dedup request đang chờ", async () => {
    await fetchCategoryWithCache("markets", () => Promise.resolve(mockMarkets));
    const response = createDeferred<typeof mockMarkets>();
    mockedApi.getMarkets.mockReturnValueOnce(response.promise);
    const { result: firstResult } = renderOptions({ markets: true, freshness: "always" });
    const { result: secondResult } = renderOptions({ markets: true, freshness: "always" });
    expect(firstResult.current.loading).toBe(false);
    expect(firstResult.current.markets).toEqual([{ value: "TT_VN", label: "Việt Nam" }]);
    expect(mockedApi.getMarkets).toHaveBeenCalledTimes(1);
    await act(async () => response.resolve([{ code: "TT_JP", name: "Nhật Bản" }]));
    expect(firstResult.current.markets).toEqual([{ value: "TT_JP", label: "Nhật Bản" }]);
    expect(secondResult.current.markets).toEqual([{ value: "TT_JP", label: "Nhật Bản" }]);
  });

  test("SWR refresh lỗi vẫn giữ cache và không bật loading chặn form", async () => {
    await fetchCategoryWithCache("markets", () => Promise.resolve(mockMarkets));
    invalidateCategoryCache(["markets"]);
    mockedApi.getMarkets.mockRejectedValueOnce(new Error("Offline"));
    const { result } = renderOptions({ markets: true, freshness: "swr" });
    await act(async () => { await Promise.resolve(); });
    expect(result.current.loading).toBe(false);
    expect(result.current.markets).toEqual([{ value: "TT_VN", label: "Việt Nam" }]);
    expect(getCachedCategoryData("markets")).toEqual(mockMarkets);
  });

  test("lọc ngành không phân biệt hoa thường và giữ lĩnh vực chưa có ngành cha", async () => {
    mockedApi.getFields.mockResolvedValueOnce([...mockFields, { code: "LV003", name: "Chưa phân ngành", industryCode: "" }]);
    const { result, rerender } = renderOptions({ fields: true, industryCode: "cn001" });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.fields.map((field) => field.value)).toEqual(["LV001", "LV003"]);
    rerender({ fields: true, industryCode: "unknown" });
    expect(result.current.fields.map((field) => field.value)).toEqual(["LV003"]);
    rerender({ fields: true, industryCode: "" });
    expect(result.current.fields.map((field) => field.value)).toEqual(["LV001", "LV002", "LV003"]);
    expect(mockedApi.getFields).toHaveBeenCalledTimes(1);
  });

  test.each([
    { operation: "invalidate", outcome: "success" },
    { operation: "clear", outcome: "success" },
    { operation: "invalidate", outcome: "error" },
    { operation: "clear", outcome: "error" },
  ] as const)("$operation cache rồi tải mới: response cũ $outcome không được làm UI lệch cache mới", async ({ operation, outcome }) => {
    const older = createDeferred<typeof mockMarkets>();
    const newer = createDeferred<typeof mockMarkets>();
    mockedApi.getMarkets.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
    const { result: firstResult } = renderOptions({ markets: true });
    if (operation === "invalidate") invalidateCategoryCache(["markets"]);
    else clearCategoryCache();
    const { result: secondResult } = renderOptions({ markets: true });
    await act(async () => newer.resolve([{ code: "TT_JP", name: "Nhật Bản" }]));
    expect(secondResult.current.markets).toEqual([{ value: "TT_JP", label: "Nhật Bản" }]);
    await act(async () => {
      if (outcome === "success") older.resolve(mockMarkets);
      else older.reject(new Error("Old request failed"));
    });
    expect(firstResult.current.markets).toEqual([{ value: "TT_JP", label: "Nhật Bản" }]);
    expect(getCachedCategoryData("markets")).toEqual([{ code: "TT_JP", name: "Nhật Bản" }]);
    expect(mockedApi.getMarkets).toHaveBeenCalledTimes(2);
  });

  test("xóa cache khi đang tải không cho response cũ xuất hiện lại trong form", async () => {
    const response = createDeferred<typeof mockMarkets>();
    mockedApi.getMarkets.mockReturnValueOnce(response.promise);
    const { result } = renderOptions({ markets: true });
    clearCategoryCache();
    await act(async () => response.resolve(mockMarkets));
    expect(result.current.markets).toEqual([]);
    expect(getCachedCategoryData("markets")).toBeNull();
    expect(result.current.loading).toBe(false);
  });
});
