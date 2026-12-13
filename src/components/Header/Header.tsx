import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Header.module.css";
import Breadcrumb from "../Breadcrumb/Breadcrumb";
import Avt from "../../assets/images/noAvatar.jpg";
import UserProfile from "../UserProfile/UserProfile";
import { useTheme } from "../../context/ThemeContext";
import type { CurrentUser } from "../../types/auth";

interface HeaderProps {
  user?: CurrentUser | null;
  onToggleSidebar?: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onToggleSidebar }) => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const isHca = theme === "hca";
  const userData = {
    name: user?.fullName || "Người dùng",
    role: user?.roleName || "Admin",
    avatar: user?.avatar || Avt,
  };

  const handleProfileClick = () => {
    navigate("/profile");
  };

  return (
    <header className={styles.header}>
      <div className={styles["header-left"]}>
        <button
          type="button"
          className={styles["hamburger-btn"]}
          onClick={onToggleSidebar}
          aria-label="Mở menu điều hướng"
        >
          <span className={styles["hamburger-line"]} />
          <span className={styles["hamburger-line"]} />
          <span className={styles["hamburger-line"]} />
        </button>
        <Breadcrumb className={styles.breadcrumb} />
      </div>
      <div className={styles["header-right"]}>
        <button
          type="button"
          role="switch"
          aria-checked={isHca}
          aria-label="Chuyển đổi giao diện màu Cam và Đỏ HCA"
          title={
            isHca
              ? "Đang dùng giao diện Đỏ HCA (bấm để chuyển sang Cam)"
              : "Đang dùng giao diện Cam (bấm để chuyển sang Đỏ HCA)"
          }
          className={`${styles["theme-switch"]} ${
            isHca ? styles["theme-switch-hca"] : ""
          }`}
          onClick={toggleTheme}
        >
          <span
            className={`${styles["theme-dot"]} ${styles["theme-dot-alta"]}`}
            aria-hidden="true"
          />
          <span
            className={`${styles["theme-dot"]} ${styles["theme-dot-hca"]}`}
            aria-hidden="true"
          />
          <span className={styles["theme-thumb"]} aria-hidden="true" />
        </button>
        <UserProfile user={userData} onProfileClick={handleProfileClick} />
      </div>
    </header>
  );
};

export default Header;
