import React, { useId, useRef } from "react";
import styles from "./ActionButton.module.css";

import addIcon from "../../assets/icons/u_plus.svg";
import uploadIcon from "../../assets/icons/Vector.svg";
import exportIcon from "../../assets/icons/Component2.svg";
import deleteIcon from "../../assets/icons/material-symbols_delete-outline.svg";
import logoutIcon from "../../assets/icons/Component3.svg";
import editIcon from "../../assets/icons/fi_edit.svg";
export type ActionType =
  "add" | "upload" | "export" | "delete" | "edit" | "logout";

type ActionButtonProps = {
  type: ActionType;
  text?: string;
  onClick?: () => void;
  onFileSelect?: (file: File) => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
};

const actionConfig: Record<
  ActionType,
  {
    icon: string;
    text: string;
  }
> = {
  add: {
    icon: addIcon,
    text: "Thêm mới",
  },

  upload: {
    icon: uploadIcon,
    text: "Tải file lên",
  },

  export: {
    icon: exportIcon,
    text: "Xuất file (.csv)",
  },

  delete: {
    icon: deleteIcon,
    text: "Xóa",
  },
  edit: {
    icon: editIcon,
    text: "Chỉnh sửa",
  },

  logout: {
    icon: logoutIcon,
    text: "Đăng xuất",
  },
};
//Hiển thị nút hành động theo từng loại
const ActionButton: React.FC<ActionButtonProps> = ({
  type,
  text,
  onClick,
  onFileSelect,
  disabled = false,
  loading = false,
  className = "",
}) => {
  const action = actionConfig[type];
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDisabled = disabled || loading;
  const label = text ?? action.text;
  // Xử lý click
  const handleClick = () => {
    if (isDisabled) return;
    if (type === "upload") {
      fileInputRef.current?.click();
      return;
    }
    onClick?.();
  };
  //Nhận file đã chọn và gửi về component cha
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (isDisabled) return;
    const file = event.target.files?.[0];
    if (file) {
      onFileSelect?.(file);
    }
    event.target.value = "";
  };
  return (
    <>
      <button
        type="button"
        disabled={isDisabled}
        aria-label={label}
        aria-busy={loading || undefined}
        className={`${styles["action-button"]} ${styles[`action-button-${type}`]} ${className}`}
        onClick={handleClick}
      >
        {loading ? (
          <span className={styles.spinner} aria-hidden="true" />
        ) : (
          <>
            <img
              src={action.icon}
              alt=""
              className={styles["action-button-icon"]}
            />
            <span className={styles["action-button-text"]}>{label}</span>
          </>
        )}
      </button>
      {type === "upload" && (
        <input
          id={fileInputId}
          ref={fileInputRef}
          type="file"
          hidden
          disabled={isDisabled}
          onChange={handleFileChange}
        />
      )}
    </>
  );
};

export default ActionButton;
