import React from "react";
import styles from "./ActionMenu.module.css";

type ActionMenuItemProps = {
  label: string;
  variant?: "primary" | "secondary";
  danger?: boolean;
  onClick: () => void;
};
//Hiển thị từng mục và xử lý hành động khi nhấn
const ActionMenuItem: React.FC<ActionMenuItemProps> = ({
  label,
  variant = "primary",
  danger = false,
  onClick,
}) => {
  return (
    <button
      type="button"
      className={`${styles["action-menu-item"]} ${styles[`action-menu-item-${variant}`]} ${danger ? styles["action-menu-item-danger"] : ""}`}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      {label}
    </button>
  );
};

export default ActionMenuItem;
