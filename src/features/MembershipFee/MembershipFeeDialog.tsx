import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./MembershipFeeModal.module.css";

type MembershipFeeDialogProps = {
  open: boolean;
  title: string;
  variant: "add" | "detail";
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
};

const MembershipFeeDialog = ({
  open,
  title,
  variant,
  onClose,
  children,
  footer,
}: MembershipFeeDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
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
  }, [open]);

  if (!open) return null;
  return createPortal(
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} ${styles[variant]}`}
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
        <h2
          ref={titleRef}
          id={titleId}
          tabIndex={-1}
          autoFocus
          className={`h1 ${styles.title}`}
        >
          {title}
        </h2>
        <div className={styles.body}>{children}</div>
        <div className={styles.actions}>{footer}</div>
      </div>
    </dialog>,
    document.body,
  );
};

export default MembershipFeeDialog;
