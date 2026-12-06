import { useEffect, useState } from "react";
import { BREAKPOINTS } from "../constants/breakpoints";

const getMatches = (maxWidth: number): boolean => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(`(max-width: ${maxWidth}px)`).matches;
};

/**
 * Theo dõi breakpoint di động theo matchMedia.
 * Mặc định trả về false trong môi trường JSDOM/SSR để giữ nguyên DOM desktop cho test.
 */
export function useIsMobile(maxWidth: number = BREAKPOINTS.mobileMax): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => getMatches(maxWidth));

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }

    const mql = window.matchMedia(`(max-width: ${maxWidth}px)`);
    const update = () => setIsMobile(mql.matches);
    update();

    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", update);
      return () => mql.removeEventListener("change", update);
    }

    mql.addListener(update);
    return () => mql.removeListener(update);
  }, [maxWidth]);

  return isMobile;
}

