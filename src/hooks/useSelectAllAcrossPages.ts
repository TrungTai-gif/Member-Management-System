import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { NotificationRecipientQuery } from "../services/apiNotificationRecipient";
import type { Attendee } from "../types/typesMeeting";

type FetchPageFn = (
  query: NotificationRecipientQuery,
  signal?: AbortSignal,
) => Promise<Attendee[]>;

type UseSelectAllAcrossPagesOptions = {
  /** Query đầy đủ của trang hiện tại (null nếu tổ hợp lọc không có kết quả). */
  query: NotificationRecipientQuery | null;
  /** Tổng số bản ghi khớp điều kiện lọc/tìm kiếm hiện tại trên server. */
  totalCount: number;
  /** Danh sách bản ghi của trang đang hiển thị. */
  pageItems: Attendee[];
  /** Danh sách ID đang được chọn (toàn bộ, có thể gồm bản ghi ở trang/bộ lọc khác). */
  selectedIds: string[];
  /** Cập nhật danh sách ID đã chọn. */
  onSelectedChange: (nextIds: string[]) => void;
  /** Hàm tải 1 trang từ server (chỉ dùng khi totalCount > pageItems.length). */
  fetchPage: FetchPageFn;
  /** Cho phép tắt chế độ phân trang server (dùng toàn bộ localItems khi có sẵn). */
  serverPagination?: boolean;
  /** Toàn bộ danh sách local khớp bộ lọc (chỉ dùng khi serverPagination = false). */
  localItems?: Attendee[];
  /** Callback khi vừa tải thêm danh sách từ các trang khác (để đồng bộ cache tên/email). */
  onItemsLoaded?: (items: Attendee[]) => void;
  /** Thông báo lỗi khi tải toàn bộ danh sách thất bại. */
  onError?: (error: unknown) => void;
};

const ALL_FETCH_BATCH_SIZE = 100;

/**
 * Quản lý nút "Chọn tất cả" trên mọi trang theo bộ lọc & từ khóa hiện tại.
 * - Khi toàn bộ dữ liệu đã nằm trong 1 trang (hoặc client-side): xử lý tức thì không gọi thêm API.
 * - Khi có nhiều trang trên server: tự tải các trang còn thiếu theo đúng bộ lọc và cache theo tiêu chí lọc.
 */
export const useSelectAllAcrossPages = ({
  query,
  totalCount,
  pageItems,
  selectedIds,
  onSelectedChange,
  fetchPage,
  serverPagination = true,
  localItems = [],
  onItemsLoaded,
  onError,
}: UseSelectAllAcrossPagesOptions) => {
  const criteriaKey = useMemo(() => {
    if (!serverPagination) {
      return `local:${localItems.map((item) => item.id).join(",")}`;
    }
    if (!query) return "empty";
    const { pageNumber: _page, pageSize: _size, ...criteria } = query;
    return JSON.stringify(criteria);
  }, [serverPagination, localItems, query]);

  // Cache toàn bộ ID theo criteriaKey khi đã biết đủ mọi trang.
  const fullIdsCacheRef = useRef(new Map<string, string[]>());
  // Cache các ID đã từng gặp khi lật từng trang (để indeterminate chính xác khi quay lại trang khác).
  const seenIdsMapRef = useRef(new Map<string, Set<string>>());
  const abortRef = useRef<AbortController | null>(null);
  const selectedIdsRef = useRef(selectedIds);
  selectedIdsRef.current = selectedIds;

  const [selectingAll, setSelectingAll] = useState(false);
  const [cacheVersion, setCacheVersion] = useState(0);

  // Hủy request chọn tất cả nếu đổi bộ lọc hoặc unmount.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
      setSelectingAll(false);
    };
  }, [criteriaKey]);

  // Đồng bộ các ID đã nhìn thấy ở trang hiện tại và cache full nếu chỉ có 1 trang.
  useEffect(() => {
    if (!serverPagination) {
      fullIdsCacheRef.current.set(
        criteriaKey,
        localItems.map((item) => item.id).filter(Boolean),
      );
      setCacheVersion((v) => v + 1);
      return;
    }

    let seen = seenIdsMapRef.current.get(criteriaKey);
    if (!seen) {
      seen = new Set<string>();
      seenIdsMapRef.current.set(criteriaKey, seen);
    }
    let changed = false;
    for (const item of pageItems) {
      if (item.id && !seen.has(item.id)) {
        seen.add(item.id);
        changed = true;
      }
    }

    if (
      totalCount > 0 &&
      pageItems.length >= totalCount &&
      !fullIdsCacheRef.current.has(criteriaKey)
    ) {
      fullIdsCacheRef.current.set(
        criteriaKey,
        pageItems.map((item) => item.id).filter(Boolean),
      );
      changed = true;
    }

    if (changed) {
      setCacheVersion((v) => v + 1);
    }
  }, [serverPagination, criteriaKey, pageItems, totalCount, localItems]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const { allChecked, someChecked } = useMemo(() => {
    void cacheVersion;
    if (!serverPagination) {
      const ids = localItems.map((item) => item.id).filter(Boolean);
      if (ids.length === 0) return { allChecked: false, someChecked: false };
      const count = ids.filter((id) => selectedSet.has(id)).length;
      return {
        allChecked: count === ids.length,
        someChecked: count > 0,
      };
    }

    if (totalCount <= 0) {
      return { allChecked: false, someChecked: false };
    }

    const fullIds = fullIdsCacheRef.current.get(criteriaKey);
    if (fullIds && fullIds.length > 0) {
      const count = fullIds.filter((id) => selectedSet.has(id)).length;
      return {
        allChecked: count === fullIds.length,
        someChecked: count > 0,
      };
    }

    const seen = seenIdsMapRef.current.get(criteriaKey);
    const seenSelectedCount = seen
      ? Array.from(seen).filter((id) => selectedSet.has(id)).length
      : 0;
    const anyOnPage = pageItems.some((item) => selectedSet.has(item.id));
    return {
      allChecked: seenSelectedCount >= totalCount,
      someChecked: anyOnPage || seenSelectedCount > 0,
    };
  }, [
    cacheVersion,
    serverPagination,
    localItems,
    totalCount,
    criteriaKey,
    selectedSet,
    pageItems,
  ]);

  const loadAllMatchingIds = useCallback(async (): Promise<string[]> => {
    if (!serverPagination) {
      return localItems.map((item) => item.id).filter(Boolean);
    }

    const cached = fullIdsCacheRef.current.get(criteriaKey);
    if (cached) return cached;

    if (!query || totalCount <= 0) return [];
    if (pageItems.length >= totalCount) {
      const ids = pageItems.map((item) => item.id).filter(Boolean);
      fullIdsCacheRef.current.set(criteriaKey, ids);
      return ids;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const loadedMap = new Map<string, Attendee>();
    const batchSize = Math.max(ALL_FETCH_BATCH_SIZE, query.pageSize);
    let pageNumber = 1;

    for (;;) {
      const batch = await fetchPage(
        { ...query, pageNumber, pageSize: batchSize },
        controller.signal,
      );
      if (controller.signal.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      const prevSize = loadedMap.size;
      for (const item of batch) {
        if (item.id) loadedMap.set(item.id, item);
      }
      if (
        batch.length < batchSize ||
        loadedMap.size >= totalCount ||
        loadedMap.size === prevSize
      ) {
        break;
      }
      pageNumber += 1;
    }

    const allItems = Array.from(loadedMap.values());
    const allIds = allItems.map((item) => item.id);
    fullIdsCacheRef.current.set(criteriaKey, allIds);
    seenIdsMapRef.current.set(criteriaKey, new Set(allIds));
    onItemsLoaded?.(allItems);
    setCacheVersion((v) => v + 1);
    return allIds;
  }, [
    serverPagination,
    localItems,
    criteriaKey,
    query,
    totalCount,
    pageItems,
    fetchPage,
    onItemsLoaded,
  ]);

  const toggleAllPages = useCallback(
    async (checked: boolean) => {
      if (selectingAll) return;
      setSelectingAll(true);
      try {
        const allIds = await loadAllMatchingIds();
        const currentSelected = selectedIdsRef.current;
        setSelectingAll(false);
        if (checked) {
          onSelectedChange(Array.from(new Set([...currentSelected, ...allIds])));
        } else {
          const toRemove = new Set(allIds);
          onSelectedChange(currentSelected.filter((id) => !toRemove.has(id)));
        }
      } catch (err) {
        setSelectingAll(false);
        if ((err as { name?: string })?.name === "AbortError") return;
        onError?.(err);
      }
    },
    [selectingAll, loadAllMatchingIds, onSelectedChange, onError],
  );

  return {
    allChecked,
    someChecked,
    selectingAll,
    toggleAllPages,
  };
};

