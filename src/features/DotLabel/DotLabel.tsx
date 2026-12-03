import React from "react";
import styles from "./DotLabel.module.css";
import successIcon from "../../assets/icons/status-success.svg";
import warningIcon from "../../assets/icons/status-warning.svg";
import errorIcon from "../../assets/icons/status-error.svg";
import type { StatusType } from "../../components/Status/Status";

type DotLabelProps = {
  text: string;
  status: StatusType;
  size?: "md" | "sm"; // md: 14px, sm: 12px (dùng trong ô lịch)
  className?: string;
};

/** Icon chấm (dùng chung bộ icon với Status để đồng màu) */
const dotIcon: Record<StatusType, string> = {
  success: successIcon,
  warning: warningIcon,
  error: errorIcon,
};

/** Chấm màu + chữ, không viền, không nền */
const DotLabel: React.FC<DotLabelProps> = ({
  text,
  status,
  size = "md",
  className = "",
}) => {
  return (
    <div
      className={`${styles["dot-label"]} ${styles[`dot-label--${status}`]} ${styles[`dot-label--${size}`]} ${className}`}
    >
      <img src={dotIcon[status]} alt="" className={styles["dot-label__icon"]} />
      <span className={styles["dot-label__text"]}>{text}</span>
    </div>
  );
};

export default DotLabel;
