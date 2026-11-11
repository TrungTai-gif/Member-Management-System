import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import styles from "./Sidebar.module.css";
import Logo from "../../assets/images/Logo.svg";
import Down from "../../assets/icons/Down.svg";
import { usePermission } from "../../hooks/usePermission";

const menuItems = [
  { label: "Trang chủ", path: "/", permision: "1.1" },
  { label: "Câu lạc bộ", path: "/clubs", permision: "2.1" },
  {
    label: "Khách hàng & Đối tác",
    path: "/customers",
    anyPermisions: ["4.1", "5.1", "6.1"],
  },
  { label: "Hoạt động", path: "/activities", permision: "7.1" },
  { label: "Hội phí", path: "/membership-fees", permision: "8.1" },
  { label: "Tài trợ", path: "/sponsors", permision: "9.1" },
  { label: "Thông báo", path: "/notifications", permision: "10.1" },
  { label: "Lịch", path: "/calendar", permision: "11.1" },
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
    anyPermisions: [
      "15.1",
      "16.1",
      "17.1",
      "18.1",
      "19.1",
      "20.1",
      "21.1",
    ],
  },
  { label: "Liên hệ", path: "/settings/contact", permision: "22.1" },
];

interface SidebarProps {
  className?: string;
  isOpen?: boolean;
  onClose?: () => void;
}

const Sidebar = ({ className = "", isOpen = false, onClose }: SidebarProps) => {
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
      : true
  );

  // Lọc menu con Cài đặt được phép hiển thị
  const visibleSettingItems = settingItems.filter((item) =>
    item.permision
      ? hasPermission(item.permision)
      : item.anyPermisions
      ? hasAnyPermission(item.anyPermisions)
      : true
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
      className={`${styles.sidebar} ${isOpen ? styles.open : ""} ${className}`}
    >
      <div className={styles["sidebar-top"]}>
        <div className={styles["sidebar-logo"]}>
          <img src={Logo} alt="Alta Software" />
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
            {item.label}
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
              <span>Cài đặt</span>
              <img
                src={Down}
                className={`${styles["settings-chevron"]} ${
                  settingsOpen ? styles["chevron-open"] : ""
                }`}
                alt=""
              />
            </button>
            {settingsOpen && (
              <div className={styles["sidebar-nav"]}>
                {settingItems.map((item) => (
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
};

export default Sidebar;
