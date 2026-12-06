import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { BREAKPOINTS } from "../constants/breakpoints";

export const MIN_PAGE_SIZE = 6;
export const MAX_PAGE_SIZE = 20;

const TABLE_CHROME_HEIGHT = 500;
const ESTIMATED_ROW_HEIGHT = 52;
const RESIZE_DEBOUNCE_MS = 250;

export const calculatePageSize = (
  viewportHeight: number,
  viewportWidth: number,
): number => {
  if (
    !Number.isFinite(viewportHeight) ||
    !Number.isFinite(viewportWidth) ||
    viewportWidth < BREAKPOINTS.tabletMin
  ) {
    return MIN_PAGE_SIZE;
  }

  const computed = Math.floor(
    (viewportHeight - TABLE_CHROME_HEIGHT) / ESTIMATED_ROW_HEIGHT,
  );
  return Math.max(MIN_PAGE_SIZE, Math.min(MAX_PAGE_SIZE, computed));
};

const readViewportPageSize = (): number => {
  if (typeof window === "undefined") {
    return MIN_PAGE_SIZE;
  }
  return calculatePageSize(window.innerHeight, window.innerWidth);
};

interface PageSizeContextValue {
  pageSize: number;
}

const PageSizeContext = createContext<PageSizeContextValue>({
  pageSize: MIN_PAGE_SIZE,
});

export const PageSizeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [pageSize, setPageSize] = useState<number>(readViewportPageSize);

  useEffect(() => {
    let timerId: number | undefined;

    const handleResize = () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      timerId = window.setTimeout(() => {
        const nextSize = readViewportPageSize();
        setPageSize((prev) => (prev === nextSize ? prev : nextSize));
      }, RESIZE_DEBOUNCE_MS);
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  const value = useMemo<PageSizeContextValue>(
    () => ({ pageSize }),
    [pageSize],
  );

  return (
    <PageSizeContext.Provider value={value}>
      {children}
    </PageSizeContext.Provider>
  );
};

export const usePageSize = (): number => useContext(PageSizeContext).pageSize;

