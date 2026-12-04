import React from "react";
import styles from "./LoadingState.module.css";

export type LoadingStateVariant =
  | "page"
  | "section"
  | "modal"
  | "inline"
  | "fullScreen";

export type LoadingStateSize = "sm" | "md" | "lg";

type LoadingStateProps = {
  text?: string;
  variant?: LoadingStateVariant;
  size?: LoadingStateSize;
  ariaLabel?: string;
  className?: string;
};

/**
 * Hiển thị trạng thái đang tải dùng chung gồm vòng spinner xoay tròn ở giữa
 * và chữ mô tả đi kèm, giữ min-height để khung chứa không bị co hẹp khi loading.
 */
const LoadingState: React.FC<LoadingStateProps> = ({
  text = "Đang tải dữ liệu...",
  variant = "page",
  size = "md",
  ariaLabel,
  className = "",
}) => {
  return (
    <div
      className={`${styles.wrapper} ${styles[variant]} ${className}`.trim()}
      aria-label={ariaLabel}
      aria-live="polite"
      aria-busy="true"
    >
      <span
        className={`${styles.spinner} ${styles[`spinner-${size}`]}`}
        aria-hidden="true"
      />
      {text && <span className={styles.text}>{text}</span>}
    </div>
  );
};

export default LoadingState;

