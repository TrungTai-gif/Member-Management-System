import React, { useEffect, useState, useCallback, useRef } from "react";
import styles from "./ToastContainer.module.css";
import { subscribeToast, ToastItem } from "../../utils/toast";

// Icon Checkmark cho Success
const SuccessIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle cx="12" cy="12" r="10" fill="#27ae60" />
    <path
      d="M8 12.3L10.7 15L16 9.7"
      stroke="#ffffff"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// Icon X cho Error / Failed
const ErrorIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle cx="12" cy="12" r="10" fill="#e74c3c" />
    <path
      d="M9 9L15 15M15 9L9 15"
      stroke="#ffffff"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// Icon Chấm than cho Warning
const WarningIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle cx="12" cy="12" r="10" fill="#e67e22" />
    <path
      d="M12 8V13"
      stroke="#ffffff"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="16.2" r="1.2" fill="#ffffff" />
  </svg>
);

// Icon "i" cho Information
const InfoIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle cx="12" cy="12" r="10" fill="#2980b9" />
    <path
      d="M12 11V16"
      stroke="#ffffff"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="7.5" r="1.2" fill="#ffffff" />
  </svg>
);

const iconMap = {
  success: <SuccessIcon />,
  error: <ErrorIcon />,
  warning: <WarningIcon />,
  info: <InfoIcon />,
};

const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [closingIds, setClosingIds] = useState<Set<string>>(new Set());
  const timersRef = useRef<
    Map<string, { timer: NodeJS.Timeout; closing?: boolean }>
  >(new Map());

  // Kích hoạt animation đóng trượt ra ngoài trước khi gỡ khỏi DOM
  const triggerClose = useCallback((id: string) => {
    const timers = timersRef.current;
    const existing = timers.get(id);
    if (existing?.closing) return;
    if (existing) clearTimeout(existing.timer);
    setClosingIds((prev) => new Set(prev).add(id));

    // Sau khi kết thúc animation slideOutRight (400ms) thì mới gỡ khỏi state
    const timer = setTimeout(() => {
      timers.delete(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
      setClosingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 380);
    timers.set(id, { timer, closing: true });
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    // Đăng ký nhận thông báo từ Pub-Sub
    const unsubscribe = subscribeToast((newToast) => {
      setToasts((prev) => [...prev, newToast]);

      const duration = newToast.duration ?? 3000;
      if (duration > 0) {
        const timer = setTimeout(() => {
          triggerClose(newToast.id);
        }, duration);
        timers.set(newToast.id, { timer });
      }
    });

    return () => {
      unsubscribe();
      timers.forEach(({ timer }) => clearTimeout(timer));
      timers.clear();
    };
  }, [triggerClose]);

  if (toasts.length === 0) return null;

  return (
    <aside className={styles.container} aria-live="polite" aria-atomic="true">
      {toasts.map((item) => {
        const isClosing = closingIds.has(item.id);
        const hasCustomTitle = item.title && item.title !== item.message;

        return (
          <div
            key={item.id}
            className={`${styles.toast} ${styles[`toast--${item.type}`]} ${
              isClosing ? styles.closing : ""
            }`}
            role="status"
          >
            <div className={styles.toastContentWrapper}>
              {/* Icon thông báo dạng SVG vector rõ nét */}
              <div className={styles.toastIcon}>{iconMap[item.type]}</div>
              {/* Khối tiêu đề và nội dung thông báo */}
              <div className={styles.toastTextWrapper}>
                {hasCustomTitle ? (
                  <>
                    <h4 className={styles.toastTitle}>{item.title}</h4>
                    <p className={styles.toastMessage}>{item.message}</p>
                  </>
                ) : (
                  <p className={styles.toastTitle}>
                    {item.message || item.title}
                  </p>
                )}
              </div>
              {/* Nút đóng */}
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => triggerClose(item.id)}
                aria-label="Đóng thông báo"
              >
                ✕
              </button>
            </div>
            {/* Thanh progress bar đếm ngược thời gian */}
            {item.duration && item.duration > 0 && !isClosing && (
              <span
                className={styles.toastProgress}
                style={{ animationDuration: `${item.duration}ms` }}
              />
            )}
          </div>
        );
      })}
    </aside>
  );
};

export default ToastContainer;
