import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import debounce from "lodash/debounce";

export interface UseTableParamsOptions<T extends Record<string, string>> {
  defaultPage?: number;
  defaultFilters?: T;
  searchDebounceMs?: number;
}

// Hook đồng bộ phân trang, tìm kiếm và bộ lọc với query params trên URL.
export const useTableParams = <T extends Record<string, string>>({
  defaultPage = 1,
  defaultFilters = {} as T,
  searchDebounceMs = 500,
}: UseTableParamsOptions<T> = {}) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = useMemo(() => {
    const raw = Number(searchParams.get("page"));
    return Math.max(1, Number.isInteger(raw) && raw > 0 ? raw : defaultPage);
  }, [searchParams, defaultPage]);

  const search = searchParams.get("search") || "";
  const [searchInput, setSearchInputState] = useState(search);

  useEffect(() => {
    setSearchInputState(search);
  }, [search]);

  const filters = useMemo(() => {
    const current = { ...defaultFilters };
    for (const key of Object.keys(defaultFilters)) {
      const paramVal = searchParams.get(key);
      if (paramVal !== null) {
        current[key as keyof T] = paramVal as T[keyof T];
      }
    }
    return current;
  }, [searchParams, defaultFilters]);

  // Cập nhật số trang hiện tại vào URL params.
  const setPage = useCallback(
    (updater: number | ((prev: number) => number)) => {
      setSearchParams(
        (prev) => {
          const current = Math.max(
            1,
            Number(prev.get("page")) || defaultPage
          );
          const nextVal =
            typeof updater === "function" ? updater(current) : updater;
          const next = new URLSearchParams(prev);
          if (nextVal <= 1) {
            next.delete("page");
          } else {
            next.set("page", String(nextVal));
          }
          return next;
        },
        { replace: true }
      );
    },
    [defaultPage, setSearchParams]
  );

  const debouncedSetSearch = useMemo(
    () =>
      debounce((val: string) => {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            const trimmed = val.trim();
            if (!trimmed) {
              next.delete("search");
            } else {
              next.set("search", trimmed);
            }
            next.delete("page");
            return next;
          },
          { replace: true }
        );
      }, searchDebounceMs),
    [searchDebounceMs, setSearchParams]
  );

  useEffect(() => {
    return () => {
      debouncedSetSearch.cancel();
    };
  }, [debouncedSetSearch]);

  // Cập nhật giá trị nhập vào ô tìm kiếm và debounce cập nhật URL.
  const setSearchInput = useCallback(
    (val: string) => {
      setSearchInputState(val);
      debouncedSetSearch(val);
    },
    [debouncedSetSearch]
  );

  // Áp dụng từ khóa tìm kiếm ngay lập tức lên URL khi nhấn Enter.
  const flushSearch = useCallback(() => {
    debouncedSetSearch.flush();
  }, [debouncedSetSearch]);

  // Cập nhật giá trị của một tiêu chí lọc và reset về trang 1.
  const setFilter = useCallback(
    (key: keyof T, val: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const defaultVal = defaultFilters[key] ?? "";
          if (!val || val === defaultVal) {
            next.delete(String(key));
          } else {
            next.set(String(key), val);
          }
          next.delete("page");
          return next;
        },
        { replace: true }
      );
    },
    [defaultFilters, setSearchParams]
  );

  // Đặt lại toàn bộ tìm kiếm, bộ lọc và số trang về mặc định.
  const resetAll = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("page");
        next.delete("search");
        for (const key of Object.keys(defaultFilters)) {
          next.delete(key);
        }
        return next;
      },
      { replace: true }
    );
  }, [defaultFilters, setSearchParams]);

  return {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    flushSearch,
    filters,
    setFilter,
    resetAll,
  };
};

export default useTableParams;

