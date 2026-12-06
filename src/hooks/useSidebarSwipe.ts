import { useEffect, useRef, type RefObject } from "react";
import { BREAKPOINTS, MEDIA_QUERIES } from "../constants/breakpoints";

// Chừa vùng sát rìa trái (0–24px) cho thao tác Vuốt quay lại của hệ điều hành iOS/Android
const OS_BACK_EDGE_GUARD_PX = 24;
const LOCK_DISTANCE_PX = 10;
const HORIZONTAL_LOCK_RATIO = 1.25;
const FLICK_MIN_DISTANCE_PX = 24;
const FLICK_VELOCITY_PX_PER_MS = 0.35;
const OPEN_CLOSE_RATIO = 0.32;
const DEFAULT_DRAWER_WIDTH_PX = 272;

export interface UseSidebarSwipeOptions {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  sidebarRef: RefObject<HTMLElement | null>;
  backdropRef: RefObject<HTMLDivElement | null>;
}

interface DragState {
  active: boolean;
  locked: boolean;
  mode: "open" | "close";
  startX: number;
  startY: number;
  prevX: number;
  prevTime: number;
  lastX: number;
  lastTime: number;
  drawerWidth: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const isDrawerViewport = () => {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia === "function") {
    return window.matchMedia(MEDIA_QUERIES.tabletAndMobile).matches;
  }
  return window.innerWidth <= BREAKPOINTS.tabletMax;
};

const isSwipeExcludedTarget = (target: EventTarget | null) => {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, [contenteditable="true"], [role="tablist"], [data-swipe-ignore]',
    ),
  );
};

// Không cướp thao tác vuốt ngang khi người dùng đang cuộn một bảng/vùng cuộn ngang
const hasScrolledHorizontalAncestor = (target: EventTarget | null) => {
  if (!(target instanceof Element)) return false;
  let current: Element | null = target;

  while (current && current !== document.body) {
    if (current instanceof HTMLElement && current.scrollLeft > 0) {
      const style = window.getComputedStyle(current);
      if (
        (style.overflowX === "auto" || style.overflowX === "scroll") &&
        current.scrollWidth > current.clientWidth + 1
      ) {
        return true;
      }
    }
    current = current.parentElement;
  }

  return false;
};

/**
 * Hỗ trợ vuốt từ trái sang phải bên trong màn hình để mở Sidebar (chừa vùng sát rìa trái
 * tránh trùng thao tác Back của điện thoại) và vuốt sang trái để đóng Sidebar
 * trên Mobile và Tablet (<= 1199px), bám ngón tay 1:1 không gây re-render theo từng frame.
 */
export function useSidebarSwipe({
  isOpen,
  onOpen,
  onClose,
  sidebarRef,
  backdropRef,
}: UseSidebarSwipeOptions) {
  const dragRef = useRef<DragState | null>(null);
  const stateRef = useRef({ isOpen, onOpen, onClose });

  useEffect(() => {
    stateRef.current = { isOpen, onOpen, onClose };
  }, [isOpen, onOpen, onClose]);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;

    const clearInlineDragStyles = () => {
      const sidebarEl = sidebarRef.current;
      const backdropEl = backdropRef.current;

      if (sidebarEl) {
        sidebarEl.style.transition = "";
        sidebarEl.style.transform = "";
      }
      if (backdropEl) {
        backdropEl.style.transition = "";
        backdropEl.style.opacity = "";
        backdropEl.style.pointerEvents = "";
      }
    };

    const applyProgress = (progress: number, drawerWidth: number) => {
      const sidebarEl = sidebarRef.current;
      const backdropEl = backdropRef.current;
      const clamped = clamp(progress, 0, 1);

      if (sidebarEl) {
        sidebarEl.style.transform = `translateX(${-(1 - clamped) * drawerWidth}px)`;
      }
      if (backdropEl) {
        backdropEl.style.opacity = String(clamped);
        backdropEl.style.pointerEvents = clamped > 0 ? "auto" : "none";
      }
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (!isDrawerViewport() || event.touches.length !== 1) return;

      const { isOpen: currentlyOpen } = stateRef.current;
      const touch = event.touches[0];

      if (!currentlyOpen) {
        if (touch.clientX < OS_BACK_EDGE_GUARD_PX) return;
        if (document.querySelector('[aria-modal="true"]')) return;
        if (isSwipeExcludedTarget(event.target)) return;
        if (hasScrolledHorizontalAncestor(event.target)) return;
      }

      const now = event.timeStamp || Date.now();
      const drawerWidth =
        sidebarRef.current?.offsetWidth || DEFAULT_DRAWER_WIDTH_PX;

      dragRef.current = {
        active: true,
        locked: false,
        mode: currentlyOpen ? "close" : "open",
        startX: touch.clientX,
        startY: touch.clientY,
        prevX: touch.clientX,
        prevTime: now,
        lastX: touch.clientX,
        lastTime: now,
        drawerWidth,
      };
    };

    const handleTouchMove = (event: TouchEvent) => {
      const drag = dragRef.current;
      if (!drag || !drag.active) return;

      if (event.touches.length !== 1) {
        dragRef.current = null;
        clearInlineDragStyles();
        return;
      }

      const touch = event.touches[0];
      const dx = touch.clientX - drag.startX;
      const dy = touch.clientY - drag.startY;

      if (!drag.locked) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < LOCK_DISTANCE_PX) return;

        // Ưu tiên cuộn dọc nếu người dùng vuốt nghiêng xuống/lên hoặc vuốt sai chiều
        const wrongDirection =
          (drag.mode === "open" && dx <= 0) ||
          (drag.mode === "close" && dx >= 0);

        if (
          Math.abs(dx) <= Math.abs(dy) * HORIZONTAL_LOCK_RATIO ||
          wrongDirection
        ) {
          dragRef.current = null;
          return;
        }

        drag.locked = true;
        if (sidebarRef.current) sidebarRef.current.style.transition = "none";
        if (backdropRef.current) backdropRef.current.style.transition = "none";
      }

      if (event.cancelable) {
        event.preventDefault();
      }

      const now = event.timeStamp || Date.now();
      if (now !== drag.lastTime) {
        drag.prevX = drag.lastX;
        drag.prevTime = drag.lastTime;
      }
      drag.lastX = touch.clientX;
      drag.lastTime = now;

      const progress =
        drag.mode === "open"
          ? dx / drag.drawerWidth
          : 1 + dx / drag.drawerWidth;
      applyProgress(progress, drag.drawerWidth);
    };

    const finishDrag = (event: TouchEvent, cancelled: boolean) => {
      const drag = dragRef.current;
      dragRef.current = null;
      if (!drag || !drag.active) return;

      const wasLocked = drag.locked;
      clearInlineDragStyles();

      if (cancelled || !wasLocked) return;

      const endX = event.changedTouches[0]?.clientX ?? drag.lastX;
      const endDx = endX - drag.startX;
      const dt = Math.max(1, drag.lastTime - drag.prevTime);
      const velocity = (drag.lastX - drag.prevX) / dt;

      if (drag.mode === "open") {
        const shouldOpen =
          endDx >= drag.drawerWidth * OPEN_CLOSE_RATIO ||
          (endDx >= FLICK_MIN_DISTANCE_PX &&
            velocity >= FLICK_VELOCITY_PX_PER_MS);
        if (shouldOpen) stateRef.current.onOpen();
        return;
      }

      const shouldClose =
        -endDx >= drag.drawerWidth * OPEN_CLOSE_RATIO ||
        (-endDx >= FLICK_MIN_DISTANCE_PX &&
          -velocity >= FLICK_VELOCITY_PX_PER_MS);
      if (shouldClose) stateRef.current.onClose();
    };

    const handleTouchEnd = (event: TouchEvent) => finishDrag(event, false);
    const handleTouchCancel = (event: TouchEvent) => finishDrag(event, true);

    document.addEventListener("touchstart", handleTouchStart, {
      passive: true,
    });
    document.addEventListener("touchmove", handleTouchMove, {
      passive: false,
    });
    document.addEventListener("touchend", handleTouchEnd, { passive: true });
    document.addEventListener("touchcancel", handleTouchCancel, {
      passive: true,
    });

    return () => {
      clearInlineDragStyles();
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
      document.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [sidebarRef, backdropRef]);
}
