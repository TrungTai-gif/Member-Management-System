import { useEffect } from "react";

const NON_KEYBOARD_INPUT_TYPES = new Set([
  "checkbox",
  "radio",
  "file",
  "hidden",
  "button",
  "submit",
  "reset",
  "range",
  "color",
]);

const INTERACTIVE_SELECTOR =
  'input, textarea, select, [contenteditable], button, a, label, [role="button"], [role="combobox"], [role="listbox"], [role="option"], [role="dialog"]';

const DATA_ATTR = "mobileKeyboardOpen";
const POINTER_FOCUS_WINDOW_MS = 800;
const KEYBOARD_SHRINK_THRESHOLD_PX = 120;
const KEYBOARD_RESTORE_THRESHOLD_PX = 80;

// Kiểm tra phần tử hiện tại có phải ô nhập liệu cho phép sửa hay không.
export const isEditableKeyboardTarget = (
  target: EventTarget | null,
): target is HTMLElement => {
  if (!(target instanceof HTMLElement)) return false;

  if (target instanceof HTMLTextAreaElement) {
    return !target.readOnly && !target.disabled;
  }

  if (target instanceof HTMLSelectElement) {
    return !target.disabled;
  }

  if (target instanceof HTMLInputElement) {
    if (target.readOnly || target.disabled) return false;
    return !NON_KEYBOARD_INPUT_TYPES.has(target.type);
  }

  return (
    target.isContentEditable &&
    target.getAttribute("aria-readonly") !== "true" &&
    target.getAttribute("aria-disabled") !== "true"
  );
};

/**
 * Ẩn thanh nút nổi (.mobile-sticky-pill) khi người dùng đang focus ô nhập hoặc mở bàn phím ảo trên mobile,
 * và tự hiện lại ngay khi kết thúc nhập liệu hoặc đóng bàn phím.
 */
export const useMobileKeyboardPill = (pathname?: string) => {
  useEffect(() => {
    delete document.documentElement.dataset[DATA_ATTR];
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    const root = document.documentElement;
    let lastPointerAt = 0;
    let blurCheckTimer: number | undefined;
    let tapStart: { x: number; y: number } | null = null;
    let viewportWidth = window.innerWidth;
    let maxViewportHeight = Math.max(
      window.innerHeight,
      window.visualViewport?.height ?? 0,
    );
    let wasShrunk = false;

    const showPill = () => {
      delete root.dataset[DATA_ATTR];
    };

    const hidePill = () => {
      root.dataset[DATA_ATTR] = "true";
    };

    const clearBlurTimer = () => {
      if (blurCheckTimer !== undefined) {
        window.clearTimeout(blurCheckTimer);
        blurCheckTimer = undefined;
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      lastPointerAt = Date.now();
      tapStart =
        root.dataset[DATA_ATTR] === "true"
          ? { x: event.clientX, y: event.clientY }
          : null;
    };

    const handleTouchStart = () => {
      lastPointerAt = Date.now();
    };

    // Trên iOS Safari, chạm vùng trống trong form thường không tự blur input: nhẹ nhàng blur khi là chạm ngắn ngoài control.
    const handlePointerUp = (event: PointerEvent) => {
      const start = tapStart;
      tapStart = null;
      if (!start) return;

      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (moved > 12) return;

      const selection = window.getSelection();
      if (selection && !selection.isCollapsed) return;

      const target = event.target;
      if (target instanceof Element && target.closest(INTERACTIVE_SELECTOR)) {
        return;
      }

      const active = document.activeElement;
      if (isEditableKeyboardTarget(active)) {
        active.blur();
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      clearBlurTimer();
      if (!isEditableKeyboardTarget(event.target)) {
        showPill();
        return;
      }

      const pointerTriggered = Date.now() - lastPointerAt < POINTER_FOCUS_WINDOW_MS;
      const alreadyHidden = root.dataset[DATA_ATTR] === "true";

      if (pointerTriggered || alreadyHidden || wasShrunk) {
        hidePill();
      }
    };

    const handleFocusOut = () => {
      clearBlurTimer();
      blurCheckTimer = window.setTimeout(() => {
        if (!isEditableKeyboardTarget(document.activeElement) && !wasShrunk) {
          showPill();
        }
      }, 60);
    };

    const handleViewportResize = () => {
      const vv = window.visualViewport;
      const currentWidth = window.innerWidth;
      const currentHeight = vv?.height ?? window.innerHeight;

      if (Math.abs(currentWidth - viewportWidth) > 40) {
        viewportWidth = currentWidth;
        maxViewportHeight = Math.max(window.innerHeight, currentHeight);
        wasShrunk = false;
      } else if (currentHeight > maxViewportHeight) {
        maxViewportHeight = currentHeight;
      }

      const diff = maxViewportHeight - currentHeight;
      if (diff >= KEYBOARD_SHRINK_THRESHOLD_PX) {
        wasShrunk = true;
        if (isEditableKeyboardTarget(document.activeElement)) {
          hidePill();
        }
      } else if (wasShrunk && diff <= KEYBOARD_RESTORE_THRESHOLD_PX) {
        wasShrunk = false;
        showPill();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("pointerup", handlePointerUp, true);
    document.addEventListener("touchstart", handleTouchStart, {
      capture: true,
      passive: true,
    });
    document.addEventListener("focusin", handleFocusIn, true);
    document.addEventListener("focusout", handleFocusOut, true);
    window.visualViewport?.addEventListener("resize", handleViewportResize);

    return () => {
      clearBlurTimer();
      showPill();
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("pointerup", handlePointerUp, true);
      document.removeEventListener("touchstart", handleTouchStart, true);
      document.removeEventListener("focusin", handleFocusIn, true);
      document.removeEventListener("focusout", handleFocusOut, true);
      window.visualViewport?.removeEventListener("resize", handleViewportResize);
    };
  }, []);
};

