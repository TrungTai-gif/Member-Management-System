import React from "react";
import styles from "./Status.module.css";
import successIcon from "../../assets/icons/status-success.svg";
import warningIcon from "../../assets/icons/status-warning.svg";
import errorIcon from "../../assets/icons/status-error.svg";
export type StatusType = "success" | "warning" | "error";
type StatusProps = {
  text: string;
  status: StatusType;
  className?: string;
};
const statusIcon: Record<StatusType, string> = {
  success: successIcon,
  warning: warningIcon,
  error: errorIcon,
};
const Status: React.FC<StatusProps> = ({ text, status, className = "" }) => {
  return (
    <div
      className={`${styles.status} ${styles[`status--${status}`]} ${className}`}
    >
      <img src={statusIcon[status]} alt="" className={styles.status__icon} />
      <span className={styles.status__text}>{text}</span>
    </div>
  );
};

export default Status;
