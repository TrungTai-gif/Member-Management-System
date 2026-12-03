import {
  clearCategoryCache,
  fetchCategoryWithCache,
  getCachedCategoryData,
  getDefaultCategoryTtl,
  invalidateCategoryCache,
  isCategoryCacheFresh,
  shouldSwrRevalidate,
  type CategoryCacheKey,
} from "../categoryCache";
import { ApiStatusError } from "../apiHelper";

type CategoryRecord = { code: string; name: string };

const categoryKeys: CategoryCacheKey[] = [
  "industries", "fields", "markets", "targetCustomers",
  "certificates", "clubs", "enterprises",
];
const originalData: CategoryRecord[] = [{ code: "CN001", name: "Ngành ban đầu" }];
const updatedData: CategoryRecord[] = [{ code: "CN002", name: "Ngành đã cập nhật" }];

// Điều khiển thứ tự phản hồi để tái hiện race condition mà không gọi API thật.
const createDeferred = <T>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-11-28T00:00:00Z"));
  clearCategoryCache();
});

afterEach(() => {
  clearCategoryCache();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("TTL và cooldown của danh mục", () => {
  test.each<CategoryCacheKey>([
    "industries", "fields", "markets", "targetCustomers", "certificates",
  ])("%s dùng TTL 5 phút cho danh mục ít biến động", (key) => {
    expect(getDefaultCategoryTtl(key)).toBe(300_000);
  });

  test.each<CategoryCacheKey>(["clubs", "enterprises"])(
    "%s dùng TTL 1 phút cho danh mục thay đổi thường xuyên",
    (key) => expect(getDefaultCategoryTtl(key)).toBe(60_000),
  );

  test("danh mục chưa tải không có cache, chưa fresh và cần revalidate", () => {
    expect(getCachedCategoryData("industries")).toBeNull();
    expect(isCategoryCacheFresh("industries")).toBe(false);
    expect(shouldSwrRevalidate("industries")).toBe(true);
  });

  test.each<{ key: CategoryCacheKey; ttl: number }>([
    { key: "industries", ttl: 300_000 },
    { key: "clubs", ttl: 60_000 },
  ])("$key hết hạn đúng tại biên TTL $ttl ms", async ({ key, ttl }) => {
    await fetchCategoryWithCache(key, () => Promise.resolve(originalData));
    const savedAt = Date.now();

    jest.setSystemTime(savedAt + ttl - 1);
    expect(isCategoryCacheFresh(key)).toBe(true);
    jest.setSystemTime(savedAt + ttl);
    expect(isCategoryCacheFresh(key)).toBe(false);
    jest.setSystemTime(savedAt + ttl + 1);
    expect(isCategoryCacheFresh(key)).toBe(false);
    expect(getCachedCategoryData(key)).toBe(originalData);
  });

  test("TTL tùy chỉnh áp dụng đúng, không thay đổi TTL mặc định của danh mục", async () => {
    await fetchCategoryWithCache("industries", () => Promise.resolve(originalData));
    const savedAt = Date.now();
    jest.setSystemTime(savedAt + 4999);
    expect(isCategoryCacheFresh("industries", 5000)).toBe(true);
    jest.setSystemTime(savedAt + 5000);
    expect(isCategoryCacheFresh("industries", 5000)).toBe(false);
    expect(isCategoryCacheFresh("industries")).toBe(true);
  });

  test("TTL bằng 0 không xem dữ liệu vừa tải là fresh", async () => {
    await fetchCategoryWithCache("industries", () => Promise.resolve(originalData));
    expect(isCategoryCacheFresh("industries", 0)).toBe(false);
  });

  test("SWR revalidate đúng tại biên cooldown 30 giây, dù cache chưa hết TTL", async () => {
    await fetchCategoryWithCache("industries", () => Promise.resolve(originalData));
    const savedAt = Date.now();
    expect(shouldSwrRevalidate("industries")).toBe(false);
    jest.setSystemTime(savedAt + 29_999);
    expect(shouldSwrRevalidate("industries")).toBe(false);
    jest.setSystemTime(savedAt + 30_000);
    expect(shouldSwrRevalidate("industries")).toBe(true);
    expect(isCategoryCacheFresh("industries")).toBe(true);
    jest.setSystemTime(savedAt + 30_001);
    expect(shouldSwrRevalidate("industries")).toBe(true);
  });

  test("hỗ trợ cooldown tùy chỉnh và cooldown bằng 0", async () => {
    await fetchCategoryWithCache("industries", () => Promise.resolve(originalData));
    const savedAt = Date.now();
    expect(shouldSwrRevalidate("industries", 0)).toBe(true);
    jest.setSystemTime(savedAt + 999);
    expect(shouldSwrRevalidate("industries", 1000)).toBe(false);
    jest.setSystemTime(savedAt + 1000);
    expect(shouldSwrRevalidate("industries", 1000)).toBe(true);
  });
});

describe("Tải và chia sẻ request danh mục", () => {
  test("trả dữ liệu và lưu cache sau khi fetcher thành công", async () => {
    const fetcher = jest.fn().mockResolvedValue(originalData);
    await expect(fetchCategoryWithCache("industries", fetcher)).resolves.toBe(originalData);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(expect.any(AbortSignal));
    expect(fetcher.mock.calls[0][0].aborted).toBe(false);
    expect(getCachedCategoryData("industries")).toBe(originalData);
    expect(isCategoryCacheFresh("industries")).toBe(true);
  });

  test("mảng rỗng là kết quả hợp lệ, khác với chưa có cache", async () => {
    const empty: CategoryRecord[] = [];
    await expect(fetchCategoryWithCache("industries", () => Promise.resolve(empty)))
      .resolves.toBe(empty);
    expect(getCachedCategoryData("industries")).toBe(empty);
    expect(isCategoryCacheFresh("industries")).toBe(true);
    expect(shouldSwrRevalidate("industries")).toBe(false);
  });

  test("nhiều caller cùng key dùng chung request, không gọi fetcher thứ hai", async () => {
    const response = createDeferred<CategoryRecord[]>();
    const firstFetcher = jest.fn(() => response.promise);
    const secondFetcher = jest.fn(() => Promise.resolve(updatedData));
    const first = fetchCategoryWithCache("industries", firstFetcher);
    const second = fetchCategoryWithCache("industries", secondFetcher);

    expect(second).toBe(first);
    expect(firstFetcher).toHaveBeenCalledTimes(1);
    expect(secondFetcher).not.toHaveBeenCalled();
    expect(getCachedCategoryData("industries")).toBeNull();
    response.resolve(originalData);
    await expect(Promise.all([first, second])).resolves.toEqual([originalData, originalData]);
  });

  test("các key khác nhau tải độc lập và không ghi nhầm cache", async () => {
    const industries = createDeferred<CategoryRecord[]>();
    const markets = createDeferred<CategoryRecord[]>();
    const industryRequest = fetchCategoryWithCache("industries", () => industries.promise);
    const marketRequest = fetchCategoryWithCache("markets", () => markets.promise);
    markets.resolve(updatedData);
    await marketRequest;
    expect(getCachedCategoryData("industries")).toBeNull();
    expect(getCachedCategoryData("markets")).toBe(updatedData);
    industries.resolve(originalData);
    await industryRequest;
    expect(getCachedCategoryData("industries")).toBe(originalData);
    expect(getCachedCategoryData("markets")).toBe(updatedData);
  });

  test("gọi tải mới sau khi request hoàn tất; quyết định TTL thuộc về caller", async () => {
    const fetcher = jest.fn()
      .mockResolvedValueOnce(originalData)
      .mockResolvedValueOnce(updatedData);
    await fetchCategoryWithCache("industries", fetcher);
    await expect(fetchCategoryWithCache("industries", fetcher)).resolves.toBe(updatedData);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(getCachedCategoryData("industries")).toBe(updatedData);
  });

  test("giữ dữ liệu cache trong lúc refresh, chỉ thay sau khi tải thành công", async () => {
    await fetchCategoryWithCache("industries", () => Promise.resolve(originalData));
    const response = createDeferred<CategoryRecord[]>();
    const refresh = fetchCategoryWithCache("industries", () => response.promise);
    expect(getCachedCategoryData("industries")).toBe(originalData);
    response.resolve(updatedData);
    await refresh;
    expect(getCachedCategoryData("industries")).toBe(updatedData);
  });

  test("tính TTL từ lúc phản hồi thành công, không từ lúc bắt đầu request", async () => {
    const response = createDeferred<CategoryRecord[]>();
    const request = fetchCategoryWithCache("industries", () => response.promise);
    const startedAt = Date.now();
    jest.setSystemTime(startedAt + 120_000);
    response.resolve(originalData);
    await request;
    const completedAt = Date.now();
    jest.setSystemTime(completedAt + 299_999);
    expect(isCategoryCacheFresh("industries")).toBe(true);
    jest.setSystemTime(completedAt + 300_000);
    expect(isCategoryCacheFresh("industries")).toBe(false);
  });
});

describe("Lỗi fetcher và khả năng tải lại", () => {
  test.each([
    new TypeError("Failed to fetch"),
    new ApiStatusError("Dịch vụ không khả dụng", 503),
    new DOMException("Request timed out", "TimeoutError"),
    new DOMException("Request aborted", "AbortError"),
  ])("giữ nguyên lỗi và không tạo cache thành công giả: %p", async (error) => {
    await expect(fetchCategoryWithCache("industries", () => Promise.reject(error)))
      .rejects.toBe(error);
    expect(getCachedCategoryData("industries")).toBeNull();
    expect(isCategoryCacheFresh("industries")).toBe(false);
    expect(shouldSwrRevalidate("industries")).toBe(true);
  });

  test("request thất bại không khóa in-flight, lần sau có thể tải thành công", async () => {
    const error = new TypeError("Failed to fetch");
    const fetcher = jest.fn()
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(updatedData);
    await expect(fetchCategoryWithCache("industries", fetcher)).rejects.toBe(error);
    await expect(fetchCategoryWithCache("industries", fetcher)).resolves.toBe(updatedData);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(getCachedCategoryData("industries")).toBe(updatedData);
  });

  test("refresh thất bại giữ cache cũ nhưng không kéo dài TTL", async () => {
    await fetchCategoryWithCache("industries", () => Promise.resolve(originalData));
    jest.advanceTimersByTime(300_000);
    const error = new TypeError("Failed to fetch");
    await expect(fetchCategoryWithCache("industries", () => Promise.reject(error)))
      .rejects.toBe(error);
    expect(getCachedCategoryData("industries")).toBe(originalData);
    expect(isCategoryCacheFresh("industries")).toBe(false);
    expect(shouldSwrRevalidate("industries")).toBe(true);
  });
});

describe("Vô hiệu hóa và xóa cache", () => {
  test("invalidate một key giữ dữ liệu cũ cho SWR và không làm hết hạn key khác", async () => {
    await fetchCategoryWithCache("industries", () => Promise.resolve(originalData));
    await fetchCategoryWithCache("markets", () => Promise.resolve(updatedData));
    invalidateCategoryCache(["industries"]);
    expect(getCachedCategoryData("industries")).toBe(originalData);
    expect(isCategoryCacheFresh("industries")).toBe(false);
    expect(shouldSwrRevalidate("industries")).toBe(true);
    expect(getCachedCategoryData("markets")).toBe(updatedData);
    expect(isCategoryCacheFresh("markets")).toBe(true);
  });

  test("invalidate không truyền key làm hết hạn tất cả danh mục", async () => {
    await Promise.all(categoryKeys.map((key) => fetchCategoryWithCache(key, () => Promise.resolve(originalData))));
    invalidateCategoryCache();
    for (const key of categoryKeys) {
      expect(getCachedCategoryData(key)).toBe(originalData);
      expect(isCategoryCacheFresh(key)).toBe(false);
      expect(shouldSwrRevalidate(key)).toBe(true);
    }
  });

  test("danh sách key rỗng không vô hiệu hóa cache khác", async () => {
    await fetchCategoryWithCache("industries", () => Promise.resolve(originalData));
    invalidateCategoryCache([]);
    expect(isCategoryCacheFresh("industries")).toBe(true);
  });

  test("invalidate key chưa tải hoặc lặp lại không tạo dữ liệu cache giả", () => {
    invalidateCategoryCache(["industries", "industries"]);
    expect(getCachedCategoryData("industries")).toBeNull();
    expect(isCategoryCacheFresh("industries")).toBe(false);
  });

  test("clear xóa dữ liệu của tất cả key và có thể gọi nhiều lần", async () => {
    await Promise.all(categoryKeys.map((key) => fetchCategoryWithCache(key, () => Promise.resolve(originalData))));
    clearCategoryCache();
    clearCategoryCache();
    for (const key of categoryKeys) {
      expect(getCachedCategoryData(key)).toBeNull();
      expect(isCategoryCacheFresh(key)).toBe(false);
      expect(shouldSwrRevalidate(key)).toBe(true);
    }
  });
});

describe("Race condition khi invalidate hoặc clear trong lúc đang tải", () => {
  test("phản hồi của request đã invalidate không làm cache trống trở thành fresh", async () => {
    const response = createDeferred<CategoryRecord[]>();
    const request = fetchCategoryWithCache("industries", () => response.promise);
    invalidateCategoryCache(["industries"]);
    response.resolve(originalData);
    await expect(request).resolves.toBe(originalData);
    expect(getCachedCategoryData("industries")).toBeNull();
    expect(isCategoryCacheFresh("industries")).toBe(false);
  });

  test("refresh bị invalidate không thay dữ liệu stale đang giữ cho SWR", async () => {
    await fetchCategoryWithCache("industries", () => Promise.resolve(originalData));
    const response = createDeferred<CategoryRecord[]>();
    const request = fetchCategoryWithCache("industries", () => response.promise);
    invalidateCategoryCache(["industries"]);
    response.resolve(updatedData);
    await request;
    expect(getCachedCategoryData("industries")).toBe(originalData);
    expect(isCategoryCacheFresh("industries")).toBe(false);
  });

  test("request cũ trả sau request mới không ghi đè dữ liệu hoặc timestamp mới", async () => {
    const oldResponse = createDeferred<CategoryRecord[]>();
    const newResponse = createDeferred<CategoryRecord[]>();
    const oldRequest = fetchCategoryWithCache("industries", () => oldResponse.promise);
    invalidateCategoryCache(["industries"]);
    const newRequest = fetchCategoryWithCache("industries", () => newResponse.promise);
    newResponse.resolve(updatedData);
    await newRequest;
    const newSavedAt = Date.now();
    jest.setSystemTime(newSavedAt + 1000);
    oldResponse.resolve(originalData);
    await oldRequest;
    expect(getCachedCategoryData("industries")).toBe(updatedData);
    jest.setSystemTime(newSavedAt + 300_000);
    expect(isCategoryCacheFresh("industries")).toBe(false);
  });

  test("request cũ hoàn tất trước không làm mất request mới đang được chia sẻ", async () => {
    const oldResponse = createDeferred<CategoryRecord[]>();
    const newResponse = createDeferred<CategoryRecord[]>();
    const oldRequest = fetchCategoryWithCache("industries", () => oldResponse.promise);
    invalidateCategoryCache(["industries"]);
    const newRequest = fetchCategoryWithCache("industries", () => newResponse.promise);
    oldResponse.resolve(originalData);
    await oldRequest;
    expect(getCachedCategoryData("industries")).toBeNull();
    const extraFetcher = jest.fn(() => Promise.resolve(originalData));
    expect(fetchCategoryWithCache("industries", extraFetcher)).toBe(newRequest);
    expect(extraFetcher).not.toHaveBeenCalled();
    newResponse.resolve(updatedData);
    await newRequest;
    expect(getCachedCategoryData("industries")).toBe(updatedData);
  });

  test("request cũ thất bại không xóa slot in-flight của request mới", async () => {
    const oldResponse = createDeferred<CategoryRecord[]>();
    const newResponse = createDeferred<CategoryRecord[]>();
    const oldRequest = fetchCategoryWithCache("industries", () => oldResponse.promise);
    invalidateCategoryCache(["industries"]);
    const newRequest = fetchCategoryWithCache("industries", () => newResponse.promise);
    const error = new TypeError("Old request failed");
    oldResponse.reject(error);
    await expect(oldRequest).rejects.toBe(error);
    const extraFetcher = jest.fn(() => Promise.resolve(originalData));
    expect(fetchCategoryWithCache("industries", extraFetcher)).toBe(newRequest);
    expect(extraFetcher).not.toHaveBeenCalled();
    newResponse.resolve(updatedData);
    await expect(newRequest).resolves.toBe(updatedData);
  });

  test("request mới thất bại không cho phản hồi cũ khôi phục cache đã invalidate", async () => {
    const oldResponse = createDeferred<CategoryRecord[]>();
    const oldRequest = fetchCategoryWithCache("industries", () => oldResponse.promise);
    invalidateCategoryCache(["industries"]);
    const error = new TypeError("New request failed");
    await expect(fetchCategoryWithCache("industries", () => Promise.reject(error))).rejects.toBe(error);
    oldResponse.resolve(originalData);
    await oldRequest;
    expect(getCachedCategoryData("industries")).toBeNull();
    expect(isCategoryCacheFresh("industries")).toBe(false);
  });

  test("request hoàn tất sau clear không khôi phục dữ liệu của phiên đã xóa", async () => {
    const response = createDeferred<CategoryRecord[]>();
    const request = fetchCategoryWithCache("industries", () => response.promise);
    clearCategoryCache();
    response.resolve(originalData);
    await request;
    expect(getCachedCategoryData("industries")).toBeNull();
    expect(isCategoryCacheFresh("industries")).toBe(false);
  });

  test("clear rồi tải lại cùng key không dùng lại hoặc ghi nhầm request phiên cũ", async () => {
    const oldResponse = createDeferred<CategoryRecord[]>();
    const newResponse = createDeferred<CategoryRecord[]>();
    const oldRequest = fetchCategoryWithCache("industries", () => oldResponse.promise);
    clearCategoryCache();
    const newRequest = fetchCategoryWithCache("industries", () => newResponse.promise);
    expect(newRequest).not.toBe(oldRequest);
    newResponse.resolve(updatedData);
    await newRequest;
    oldResponse.resolve(originalData);
    await oldRequest;
    expect(getCachedCategoryData("industries")).toBe(updatedData);
  });
});
