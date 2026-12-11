import React, { useLayoutEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Header.module.css";
import Breadcrumb from "../Breadcrumb/Breadcrumb";
import Avt from "../../assets/images/noAvatar.jpg";
import UserProfile from "../UserProfile/UserProfile";
import type { CurrentUser } from "../../types/auth";

interface HeaderProps {
  user?: CurrentUser | null;
  onToggleSidebar?: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onToggleSidebar }) => {
  const navigate = useNavigate();
  const [darkTheme, setDarkTheme] = useState(
    () => document.documentElement.dataset.theme === "dark",
  );
  const userData = {
    name: user?.fullName || "Người dùng",
    role: user?.roleName || "Admin",
    avatar: user?.avatar || Avt,
  };

  useLayoutEffect(() => {
    const theme = darkTheme ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("hca-theme", theme);
    } catch {
      // Theme switching still works when browser storage is unavailable.
    }
    const color = getComputedStyle(document.documentElement)
      .getPropertyValue(darkTheme ? "--color-bg" : "--color-hca-red-500")
      .trim();
    if (color) {
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
    }
  }, [darkTheme]);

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
          aria-label="Giao diện tối"
          aria-checked={darkTheme}
          title={darkTheme ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
          className={styles["theme-switch"]}
          onClick={() => setDarkTheme((current) => !current)}
        >
          <span className={styles["theme-thumb"]}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {darkTheme ? (
                <path d="M20.9 13a9 9 0 0 1-9.9-9.9A9 9 0 1 0 20.9 13Z" />
              ) : (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </>
              )}
            </svg>
          </span>
        </button>
        <UserProfile user={userData} onProfileClick={handleProfileClick} />
      </div>
    </header>
  );
};

export default Header;
