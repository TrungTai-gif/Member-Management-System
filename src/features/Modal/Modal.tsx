import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { useBottomSheetDrag } from "../../hooks/useBottomSheetDrag";
import styles from "./Modal.module.css";

type ModalProps = {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode; // Vùng nút ở cuối (Đóng, Chỉnh sửa...)
  mobileSheet?: boolean;
  className?: string;
  overlayClassName?: string;
};

/** Khung popup dùng chung: nền mờ, nút X, bấm nền hoặc phím Esc để đóng */
const Modal: React.FC<ModalProps> = ({
  open,
  title,
  onClose,
  children,
  footer,
  mobileSheet = false,
  className = "",
  overlayClassName = "",
}) => {
  const { sheetStyle, touchHandlers, reset } = useBottomSheetDrag({
    enabled: mobileSheet,
    onClose,
  });

  // Đóng bằng phím Esc + khoá cuộn trang khi mở
  useEffect(() => {
    if (!open) return;
    reset();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose, reset]);

  if (!open) return null;

  return createPortal(
    <div
      className={[
        styles.modal__overlay,
        mobileSheet ? styles.sheetOverlay : "",
        overlayClassName,
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={onClose}
    >
      <div
        style={sheetStyle}
        {...touchHandlers}
        className={[
          styles.modal,
          mobileSheet ? styles.sheetModal : "",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()} // Bấm trong khung không đóng
      >
        {mobileSheet ? (
          <div
            className={styles.sheetGrabber}
            data-sheet-handle="true"
            aria-hidden="true"
          />
        ) : (
          <button
            type="button"
            className={styles.modal__close}
            onClick={onClose}
            aria-label="Đóng"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path
                d="M3 3l12 12M15 3L3 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}

        {title && (
          <h1
            className={`h1 ${mobileSheet ? styles.sheetTitle : ""}`}
            data-sheet-handle={mobileSheet ? "true" : undefined}
          >
            {title}
          </h1>
        )}
        <div className={styles.modal__body}>{children}</div>
        {footer && (
          <div
            className={[
              styles.modal__footer,
              mobileSheet ? styles.sheetFooter : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
};

export default Modal;
