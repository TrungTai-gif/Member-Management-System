import { forwardRef, useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import styles from "./Sidebar.module.css";
import LogoHca from "../../assets/images/LogoHca.png";
import Down from "../../assets/icons/Down.svg";
import { usePermission } from "../../hooks/usePermission";

type NavIconKey =
  | "home"
  | "club"
  | "customers"
  | "activity"
  | "fee"
  | "sponsor"
  | "notification"
  | "calendar";

const NavIcon = ({ name }: { name: NavIconKey | "settings" }) => {
  const commonProps = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: styles["nav-icon"],
    "aria-hidden": true as const,
  };

  switch (name) {
    case "home":
      return (
        <svg {...commonProps}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 10v10a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V10" />
        </svg>
      );
    case "club":
      return (
        <svg {...commonProps}>
          <path d="M12 2 15 8l6 .9-4.5 4.3 1.1 6L12 16.3 6.4 19.2l1.1-6L3 8.9 9 8l3-6z" />
        </svg>
      );
    case "customers":
      return (
        <svg {...commonProps}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "activity":
      return (
        <svg {...commonProps}>
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
      );
    case "fee":
      return (
        <svg {...commonProps}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      );
    case "sponsor":
      return (
        <svg {...commonProps}>
          <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
        </svg>
      );
    case "notification":
      return (
        <svg {...commonProps}>
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...commonProps}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case "settings":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.25.4-1.51 1z" />
        </svg>
      );
  }
};

const menuItems: Array<{
  label: string;
  path: string;
  icon: NavIconKey;
  permision?: string;
  anyPermisions?: string[];
}> = [
  { label: "Trang chủ", path: "/", icon: "home", permision: "1.1" },
  { label: "Câu lạc bộ", path: "/clubs", icon: "club", permision: "2.1" },
  {
    label: "Khách hàng & Đối tác",
    path: "/customers",
    icon: "customers",
    anyPermisions: ["3.1", "4.1", "5.1", "6.1"],
  },
  { label: "Hoạt động", path: "/activities", icon: "activity", permision: "7.1" },
  { label: "Hội phí", path: "/membership-fees", icon: "fee", permision: "8.1" },
  { label: "Tài trợ", path: "/sponsors", icon: "sponsor", permision: "9.1" },
  {
    label: "Thông báo",
    path: "/notifications",
    icon: "notification",
    permision: "10.1",
  },
  { label: "Lịch", path: "/calendar", icon: "calendar", permision: "11.1" },
];

const settingItems = [
  {
    label: "Hạng thành viên",
    path: "/settings/membership-levels",
    permision: "12.1",
  },
  {
    label: "Quản lý người dùng",
    path: "/settings/users",
    anyPermisions: ["13.1", "14.1"],
  },
  {
    label: "Danh mục",
    path: "/settings/categories",
    anyPermisions: ["15.1", "16.1", "17.1", "18.1", "19.1", "20.1", "21.1"],
  },
  { label: "Liên hệ", path: "/settings/contact", permision: "22.1" },
];

interface SidebarProps {
  className?: string;
  isOpen?: boolean;
  onClose?: () => void;
}

const Sidebar = forwardRef<HTMLElement, SidebarProps>(
  ({ className = "", isOpen = false, onClose }, ref) => {
  const location = useLocation();
  const isSettingPath = location.pathname.startsWith("/settings");
  // Mac dinh an menu con khi moi tai trang
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  // Luu trang thai active cua menu Cai dat
  const [settingsActive, setSettingsActive] = useState<boolean>(false);
  const { hasPermission, hasAnyPermission } = usePermission();

  // Lọc menu chính được phép hiển thị
  const visibleMenuItems = menuItems.filter((item) =>
    item.permision
      ? hasPermission(item.permision)
      : item.anyPermisions
        ? hasAnyPermission(item.anyPermisions)
        : true,
  );

  // Lọc menu con Cài đặt được phép hiển thị
  const visibleSettingItems = settingItems.filter((item) =>
    item.permision
      ? hasPermission(item.permision)
      : item.anyPermisions
        ? hasAnyPermission(item.anyPermisions)
        : true,
  );

  // Dong bo trang thai menu khi chuyen trang
  useEffect(() => {
    if (isSettingPath) {
      setSettingsOpen(true);
      setSettingsActive(true);
    } else {
      setSettingsOpen(false);
      setSettingsActive(false);
    }
  }, [isSettingPath, location.pathname]);

  // Dong menu Cai dat khi chon muc menu chinh
  const handleMainMenuClick = () => {
    setSettingsOpen(false);
    setSettingsActive(false);
    onClose?.();
  };

  // Bat hoac tat menu Cai dat
  const handleSettingsClick = () => {
    if (settingsActive) {
      setSettingsActive(false);
      setSettingsOpen(false);
    } else {
      setSettingsActive(true);
      setSettingsOpen(true);
    }
  };

  return (
    <aside
      ref={ref}
      className={`${styles.sidebar} ${isOpen ? styles.open : ""} ${className}`}
    >
      <div className={styles["sidebar-top"]}>
        <div className={styles["sidebar-brand"]}>
          <div className={styles["sidebar-logo"]}>
            <img src={LogoHca} alt="Hội Tin học TP.HCM (HCA)" />
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            className={styles["sidebar-close-btn"]}
            onClick={onClose}
            aria-label="Đóng menu"
          >
            ✕
          </button>
        )}
      </div>

      <nav className={styles["sidebar-nav"]}>
        {visibleMenuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            onClick={handleMainMenuClick}
            className={({ isActive }) =>
              `${styles["sidebar-link"]} ${
                isActive && !settingsActive ? styles.active : ""
              }`
            }
          >
            <NavIcon name={item.icon} />
            <span className={styles["sidebar-link-label"]}>{item.label}</span>
          </NavLink>
        ))}
        {visibleSettingItems.length > 0 && (
          <>
            <button
              type="button"
              className={`${styles["sidebar-settings"]} ${
                settingsActive ? styles.active : ""
              }`}
              onClick={handleSettingsClick}
              aria-expanded={settingsOpen}
            >
              <span className={styles["sidebar-settings-main"]}>
                <NavIcon name="settings" />
                <span>Cài đặt</span>
              </span>
              <img
                src={Down}
                className={`${styles["settings-chevron"]} ${
                  settingsOpen ? styles["chevron-open"] : ""
                }`}
                alt=""
              />
            </button>
            {settingsOpen && (
              <div className={styles["sidebar-subnav"]}>
                {visibleSettingItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => onClose?.()}
                    className={({ isActive }) =>
                      `${styles["sidebar-sublink"]} ${
                        isActive ? styles.active : ""
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            )}
          </>
        )}
      </nav>

      <div className={styles["sidebar-copyright"]}>
        Copyright © 2020 Alta Software
      </div>
    </aside>
  );
});

Sidebar.displayName = "Sidebar";

export default Sidebar;
