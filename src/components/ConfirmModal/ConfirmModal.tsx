import React from "react";
import Button from "../Button/Button";
import styles from "./ConfirmModal.module.css";
import WarningIcon from "../../assets/icons/Warning.svg";

type ConfirmModalProps = {
  open: boolean;
  message: string;
  type?: "warning" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
  className?: string;
};

const ConfirmModal = ({
  open,
  message,
  type = "warning",
  onConfirm,
  onCancel,
  className = "",
}: ConfirmModalProps) => {
  if (!open) return null;

  return (
    <div className={styles["modal-overlay"]} onClick={onCancel}>
      <div
        className={`${styles["confirm-modal"]} ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header chứa icon (màu cam cho warning, màu đỏ cho danger) */}
        <div className={`${styles["modal-header"]} ${styles[type]}`}>
          <img 
            src={WarningIcon} 
            alt="warning icon" 
            className={styles["modal-icon"]}
          />
        </div>

        {/* Nội dung thông báo và các nút hành động */}
        <div className={styles["modal-body"]}>
          <p className={styles["modal-message"]}>
            {message}
          </p>

          <div className={styles["modal-actions"]}>
            <Button
              text="Hủy"
              primary={false}
              onClick={onCancel}
              className={styles["modal-cancel-button"]}
            />

            <Button
              text="Đồng ý"
              primary
              onClick={onConfirm}
              className={
                type === "danger" ? styles["modal-danger-button"] : ""
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;