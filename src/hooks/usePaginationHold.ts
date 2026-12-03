import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent,
  type PointerEvent,
} from "react";

type PaginationHoldOptions = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  enabled: boolean;
};

export default function usePaginationHold(options: PaginationHoldOptions) {
  const latest = useRef(options);
  latest.current = options;
  const timer = useRef<number | null>(null);
  const direction = useRef<-1 | 1 | null>(null);
  const repeated = useRef(false);

  const stopHold = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    direction.current = null;
  }, []);

  const startHold = useCallback(
    (event: PointerEvent<HTMLButtonElement>, step: -1 | 1) => {
      if (
        !latest.current.enabled ||
        event.button !== 0 ||
        event.isPrimary === false
      )
        return;
      stopHold();
      repeated.current = false;
      direction.current = step;

      const advance = () => {
        const { page, totalPages, onChange, enabled } = latest.current;
        const movement = direction.current;
        if (
          !enabled ||
          movement === null ||
          page + movement < 1 ||
          page + movement > totalPages
        ) {
          stopHold();
          return;
        }
        repeated.current = true;
        onChange(page + movement);
        timer.current = window.setTimeout(advance, 200);
      };

      timer.current = window.setTimeout(advance, 500);
    },
    [stopHold],
  );

  const clickArrow = useCallback(
    (event: MouseEvent<HTMLButtonElement>, step: -1 | 1) => {
      stopHold();
      // Trình duyệt phát sinh click khi thả sau một lần nhấn giữ.
      if (repeated.current && event.detail !== 0) {
        repeated.current = false;
        return;
      }
      repeated.current = false;
      const { page, totalPages, onChange } = latest.current;
      const nextPage = page + step;
      if (nextPage >= 1 && nextPage <= totalPages) onChange(nextPage);
    },
    [stopHold],
  );

  useEffect(() => {
    if (
      !options.enabled ||
      (direction.current === -1 && options.page <= 1) ||
      (direction.current === 1 && options.page >= options.totalPages)
    ) {
      stopHold();
    }
  }, [options.enabled, options.page, options.totalPages, stopHold]);

  useEffect(() => {
    if (!options.enabled) return;
    const handleVisibility = () => {
      if (document.hidden) stopHold();
    };
    window.addEventListener("blur", stopHold);
    window.addEventListener("pointerup", stopHold);
    window.addEventListener("pointercancel", stopHold);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      stopHold();
      window.removeEventListener("blur", stopHold);
      window.removeEventListener("pointerup", stopHold);
      window.removeEventListener("pointercancel", stopHold);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [options.enabled, stopHold]);

  return { startHold, stopHold, clickArrow };
}
