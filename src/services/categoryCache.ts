export type CategoryCacheKey =
  | "industries"
  | "fields"
  | "markets"
  | "targetCustomers"
  | "certificates"
  | "clubs"
  | "enterprises";

export const DEFAULT_CATEGORY_TTL_MS = 5 * 60 * 1000;
export const VOLATILE_CATEGORY_TTL_MS = 60 * 1000;
export const SWR_REVALIDATE_COOLDOWN_MS = 30 * 1000;

type CacheEntry<T = unknown[]> = {
  data: T | null;
  updatedAt: number;
  inFlight: Promise<T> | null;
};

const categoryStore = new Map<CategoryCacheKey, CacheEntry>();

const ALL_CATEGORY_KEYS: CategoryCacheKey[] = [
  "industries",
  "fields",
  "markets",
  "targetCustomers",
  "certificates",
  "clubs",
  "enterprises",
];

/** Trả về TTL mặc định theo mức độ biến động của từng loại danh mục. */
export const getDefaultCategoryTtl = (key: CategoryCacheKey): number =>
  key === "clubs" || key === "enterprises"
    ? VOLATILE_CATEGORY_TTL_MS
    : DEFAULT_CATEGORY_TTL_MS;

const getOrCreateEntry = <T = unknown[]>(
  key: CategoryCacheKey,
): CacheEntry<T> => {
  const existing = categoryStore.get(key) as CacheEntry<T> | undefined;
  if (existing) return existing;
  const created: CacheEntry<T> = { data: null, updatedAt: 0, inFlight: null };
  categoryStore.set(key, created as CacheEntry);
  return created;
};

/** Lấy dữ liệu danh mục đang có trong cache (hoặc null nếu chưa từng tải). */
export const getCachedCategoryData = <T = unknown[]>(
  key: CategoryCacheKey,
): T | null => {
  const entry = categoryStore.get(key) as CacheEntry<T> | undefined;
  return entry?.data ?? null;
};

/** Kiểm tra dữ liệu cache của danh mục còn trong hạn TTL hay không. */
export const isCategoryCacheFresh = (
  key: CategoryCacheKey,
  ttlMs: number = getDefaultCategoryTtl(key),
): boolean => {
  const entry = categoryStore.get(key);
  if (!entry || entry.data === null || entry.updatedAt <= 0) return false;
  return Date.now() - entry.updatedAt < ttlMs;
};

/** Kiểm tra có cần gọi ngầm SWR hay vẫn đang trong thời gian cooldown. */
export const shouldSwrRevalidate = (
  key: CategoryCacheKey,
  cooldownMs: number = SWR_REVALIDATE_COOLDOWN_MS,
): boolean => {
  const entry = categoryStore.get(key);
  if (!entry || entry.data === null || entry.updatedAt <= 0) return true;
  return Date.now() - entry.updatedAt >= cooldownMs;
};

/**
 * Tải danh mục qua cache dùng chung và khử trùng lặp request đang chạy.
 * Dùng AbortController nội bộ để StrictMode unmount không hủy nhầm request chia sẻ.
 */
export const fetchCategoryWithCache = <T extends unknown[]>(
  key: CategoryCacheKey,
  fetcher: (signal: AbortSignal) => Promise<T>,
): Promise<T> => {
  const entry = getOrCreateEntry<T>(key);
  if (entry.inFlight) return entry.inFlight;

  const controller = new AbortController();
  const promise = fetcher(controller.signal)
    .then((data) => {
      // Request đã bị invalidate không được ghi đè dữ liệu cache mới.
      if (entry.inFlight === promise) {
        entry.data = data;
        entry.updatedAt = Date.now();
      }
      return data;
    })
    .finally(() => {
      if (entry.inFlight === promise) {
        entry.inFlight = null;
      }
    });

  entry.inFlight = promise;
  return promise;
};

/** Đánh dấu hết hạn cache (sau khi Thêm/Sửa/Xóa) để lần đọc kế tiếp nạp dữ liệu mới. */
export const invalidateCategoryCache = (keys?: CategoryCacheKey[]): void => {
  const targets = keys ?? ALL_CATEGORY_KEYS;
  targets.forEach((key) => {
    const entry = categoryStore.get(key);
    if (!entry) return;
    entry.updatedAt = 0;
    entry.inFlight = null;
  });
};

/** Xóa sạch toàn bộ cache danh mục trong RAM (dùng cho test hoặc khi đăng xuất). */
export const clearCategoryCache = (): void => {
  categoryStore.clear();
};

