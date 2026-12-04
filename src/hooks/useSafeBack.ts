import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";

const hasBrowserBackHistory = () =>
  typeof window !== "undefined" &&
  typeof window.history.state?.idx === "number" &&
  window.history.state.idx > 0;

/**
 * Điều hướng lùi về màn hình trước đó để giữ nguyên trang và bộ lọc;
 * fallback về đường dẫn mặc định khi mở trực tiếp URL không có lịch sử trước đó.
 */
export function useSafeBack(defaultFallback: string) {
  const navigate = useNavigate();
  const location = useLocation();
  const navigationType = useNavigationType();

  // Ghi nhận xem route này có lịch sử trước đó không; bỏ qua các lần replace URL (vd useTableParams).
  const canGoBackRef = useRef(
    location.key !== "default" || hasBrowserBackHistory(),
  );

  useEffect(() => {
    if (
      !canGoBackRef.current &&
      (navigationType === "PUSH" || hasBrowserBackHistory())
    ) {
      canGoBackRef.current = true;
    }
  }, [navigationType, location.key]);

  return useCallback(
    (overrideFallback?: unknown) => {
      if (canGoBackRef.current) {
        navigate(-1);
        return;
      }
      const target =
        typeof overrideFallback === "string"
          ? overrideFallback
          : defaultFallback;
      navigate(target, { replace: true });
    },
    [defaultFallback, navigate],
  );
}

export default useSafeBack;
