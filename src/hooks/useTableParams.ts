import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import debounce from "lodash/debounce";

export interface UseTableParamsOptions<T extends Record<string, string>> {
  defaultPage?: number;
  defaultFilters?: T;
  searchDebounceMs?: number;
  maxWaitMs?: number;
}

// Giữ số trang nguyên dương, dùng mặc định nếu đầu vào không hợp lệ.
const normalizePage = (value: number, fallback = 1) =>
  Number.isInteger(value) && value > 0 ? value : fallback;

// Hook đồng bộ phân trang, tìm kiếm và bộ lọc với query params trên URL.
export const useTableParams = <T extends Record<string, string>>({
  defaultPage: configuredPage = 1,
  defaultFilters = {} as T,
  searchDebounceMs = 400,
  maxWaitMs = 3000,
}: UseTableParamsOptions<T> = {}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const defaultPage = normalizePage(configuredPage);

  const page = useMemo(
    () => normalizePage(Number(searchParams.get("page")), defaultPage),
    [searchParams, defaultPage],
  );

  const search = searchParams.get("search") || "";
  const [searchInput, setSearchInputState] = useState(search);
  const paramsRef = useRef(searchParams);
  const setParamsRef = useRef(setSearchParams);

  // Gộp các thay đổi cùng lượt trước khi router kịp render URL mới.
  const updateParams = useCallback(
    (updater: (current: URLSearchParams) => URLSearchParams) => {
      const next = updater(paramsRef.current);
      paramsRef.current = next;
      setParamsRef.current(next, { replace: true, preventScrollReset: true });
    },
    [],
  );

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
      updateParams(
        (prev) => {
          const current = normalizePage(Number(prev.get("page")), defaultPage);
          const nextVal =
            typeof updater === "function" ? updater(current) : updater;
          const nextPage = normalizePage(nextVal, defaultPage);
          const next = new URLSearchParams(prev);
          if (nextPage === defaultPage) {
            next.delete("page");
          } else {
            next.set("page", String(nextPage));
          }
          return next;
        },
      );
    },
    [defaultPage, updateParams],
  );

  const debouncedSetSearch = useMemo(
    () =>
      debounce(
        (val: string) => {
          updateParams(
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
          );
        },
        searchDebounceMs,
        maxWaitMs ? { maxWait: maxWaitMs } : undefined,
      ),
    [searchDebounceMs, maxWaitMs, updateParams],
  );

  // Điều hướng ngoài hook phải bỏ từ khóa nhập dở và nhận URL mới.
  useEffect(() => {
    const externalChange = paramsRef.current.toString() !== searchParams.toString();
    paramsRef.current = searchParams;
    setParamsRef.current = setSearchParams;
    if (externalChange) {
      debouncedSetSearch.cancel();
      setSearchInputState(search);
    }
  }, [searchParams, setSearchParams, search, debouncedSetSearch]);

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
    [debouncedSetSearch],
  );

  // Áp dụng từ khóa tìm kiếm ngay lập tức lên URL khi nhấn Enter.
  const flushSearch = useCallback(() => {
    debouncedSetSearch.flush();
  }, [debouncedSetSearch]);

  // Cập nhật một tiêu chí lọc và đặt lại trang về mặc định.
  const setFilter = useCallback(
    (key: keyof T, val: string) => {
      updateParams(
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
      );
    },
    [defaultFilters, updateParams],
  );

  const setMultipleFilters = useCallback(
    (updates: Partial<T>) => {
      updateParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          // Gộp các điều kiện trong một lần cập nhật để tránh ghi mất nhau.
          for (const key of Object.keys(updates) as Array<keyof T>) {
            const value = updates[key];

            if (!value || value === defaultFilters[key]) {
              next.delete(String(key));
            } else {
              next.set(String(key), value);
            }
          }

          next.delete("page");
          return next;
        },
      );
    },
    [defaultFilters, updateParams],
  );

  // Đặt lại toàn bộ tìm kiếm, bộ lọc và số trang về mặc định.
  const resetAll = useCallback(() => {
    debouncedSetSearch.cancel();
    setSearchInputState("");
    updateParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("page");
        next.delete("search");
        for (const key of Object.keys(defaultFilters)) {
          next.delete(key);
        }
        return next;
      },
    );
  }, [debouncedSetSearch, defaultFilters, updateParams]);

  return {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    flushSearch,
    filters,
    setFilter,
    setMultipleFilters,
    resetAll,
  };
};

export default useTableParams;
