import { useCallback, useEffect, useRef, useState } from "react";
import type { TouchEvent } from "react";

interface UseBottomSheetDragOptions {
  enabled: boolean;
  onClose: () => void;
  threshold?: number;
}

/**
 * Hỗ trợ kéo xuống để trượt đóng Bottom Sheet trên thiết bị cảm ứng.
 */
export function useBottomSheetDrag({
  enabled,
  onClose,
  threshold = 90,
}: UseBottomSheetDragOptions) {
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const startYRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const reset = useCallback(() => {
    startYRef.current = null;
    setIsDragging(false);
    setIsClosing(false);
    setDragY(0);
  }, []);

  const onTouchStart = useCallback(
    (event: TouchEvent<HTMLElement>) => {
      if (!enabled || isClosing || event.touches.length !== 1) return;
      const target = event.target as HTMLElement | null;
      const isHandle = Boolean(target?.closest('[data-sheet-handle="true"]'));
      if (!isHandle && event.currentTarget.scrollTop > 2) return;

      startYRef.current = event.touches[0].clientY;
      startTimeRef.current = Date.now();
      setIsDragging(true);
    },
    [enabled, isClosing],
  );

  const onTouchMove = useCallback(
    (event: TouchEvent<HTMLElement>) => {
      if (!enabled || startYRef.current === null || event.touches.length !== 1) {
        return;
      }
      const delta = event.touches[0].clientY - startYRef.current;
      if (delta <= 0) {
        setDragY(0);
        return;
      }
      if (event.currentTarget.scrollTop > 2) {
        startYRef.current = null;
        setIsDragging(false);
        setDragY(0);
        return;
      }
      setDragY(delta);
    },
    [enabled],
  );

  const onTouchEnd = useCallback(() => {
    if (!enabled || startYRef.current === null) return;
    const elapsed = Math.max(1, Date.now() - startTimeRef.current);
    const velocity = dragY / elapsed;
    startYRef.current = null;
    setIsDragging(false);

    if (dragY > threshold || (dragY > 36 && velocity > 0.45)) {
      setIsClosing(true);
      setDragY(window.innerHeight || 600);
      closeTimerRef.current = window.setTimeout(() => {
        setIsClosing(false);
        setDragY(0);
        onClose();
      }, 200);
      return;
    }

    setDragY(0);
  }, [dragY, enabled, onClose, threshold]);

  const sheetStyle = enabled
    ? {
        transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
        transition: isDragging
          ? "none"
          : "transform 0.24s cubic-bezier(0.32, 0.72, 0, 1)",
      }
    : undefined;

  return {
    sheetStyle,
    touchHandlers: enabled
      ? {
          onTouchStart,
          onTouchMove,
          onTouchEnd,
          onTouchCancel: onTouchEnd,
        }
      : {},
    reset,
  };
}

