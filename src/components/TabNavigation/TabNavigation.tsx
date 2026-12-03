import { useCallback, useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import styles from "./TabNavigation.module.css";

export type TabItem = {
  label: string;
  path: string;
};

type TabNavigationProps = {
  tabs: TabItem[];
};

function TabNavigation({ tabs }: TabNavigationProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const location = useLocation();

  // Hàm tính toán và cuộn tab vào chính giữa thanh navigation
  const centerTab = useCallback((tabElement: HTMLElement, smooth = true) => {
    const container = navRef.current;
    if (!container || !tabElement) return;

    // Tọa độ tab so với container và kích thước tương ứng
    const tabLeft = tabElement.offsetLeft;
    const tabWidth = tabElement.offsetWidth;
    const containerWidth = container.offsetWidth;

    // Tọa độ scrollLeft cần thiết để tâm tab nằm đúng tâm thanh cuộn
    const targetScrollLeft = tabLeft - containerWidth / 2 + tabWidth / 2;

    container.scrollTo?.({
      left: Math.max(0, targetScrollLeft),
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  // Tự động cuộn tab active vào giữa khi tải trang hoặc đổi route
  useEffect(() => {
    if (!navRef.current) return;

    const timer = setTimeout(() => {
      if (!navRef.current) return;
      const activeTabElement = navRef.current.querySelector<HTMLElement>(
        `.${styles.active}`,
      );
      if (activeTabElement) {
        centerTab(activeTabElement, true);
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [location.pathname, centerTab]);

  return (
    <nav ref={navRef} className={styles["tab-navigation"]}>
      {tabs.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end
          onClick={(e) => centerTab(e.currentTarget, true)}
          className={({ isActive }) =>
            `${styles["tab-navigation-item"]} ${isActive ? styles.active : ""}`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}

export default TabNavigation;
