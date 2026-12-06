import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useBottomSheetDrag } from "../../hooks/useBottomSheetDrag";
import styles from "./MembershipFeeModal.module.css";

type MembershipFeeDialogProps = {
  open: boolean;
  title: string;
  variant: "add" | "detail";
  mobileSheet?: boolean;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
};

const MembershipFeeDialog = ({
  open,
  title,
  variant,
  mobileSheet = false,
  onClose,
  children,
  footer,
}: MembershipFeeDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const { sheetStyle, touchHandlers, reset } = useBottomSheetDrag({
    enabled: mobileSheet,
    onClose,
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    reset();
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    titleRef.current?.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus();
    };
  }, [open, reset]);

  if (!open) return null;
  return createPortal(
    <dialog
      ref={dialogRef}
      style={sheetStyle}
      {...touchHandlers}
      className={[
        styles.dialog,
        styles[variant],
        mobileSheet ? styles.bottomSheet : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Input tệp cũng phát sự kiện cancel và truyền lên dialog.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          onClose();
      }}
    >
      <div className={styles.dialogContent}>
        {mobileSheet && (
          <div
            className={styles.sheetGrabber}
            data-sheet-handle="true"
            aria-hidden="true"
          />
        )}
        <div className={styles.titleRow} data-sheet-handle="true">
          <h2
            ref={titleRef}
            id={titleId}
            tabIndex={-1}
            autoFocus
            className={`h1 ${styles.title}`}
          >
            {title}
          </h2>
        </div>
        <div className={styles.body}>{children}</div>
        <div
          className={[
            styles.actions,
            mobileSheet ? styles.sheetActions : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {footer}
        </div>
      </div>
    </dialog>,
    document.body,
  );
};

export default MembershipFeeDialog;
