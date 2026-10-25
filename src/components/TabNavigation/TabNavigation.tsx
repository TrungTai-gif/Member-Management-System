import { NavLink } from "react-router-dom";
import styles from "./TabNavigation.module.css";

export type TabItem = {
  label: string;
  path: string;
};

type TabNavigationProps = {
  tabs: TabItem[];
};

function TabNavigation({ tabs }: TabNavigationProps) {
  return (
    <nav className={styles["tab-navigation"]}>
      {tabs.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end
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
