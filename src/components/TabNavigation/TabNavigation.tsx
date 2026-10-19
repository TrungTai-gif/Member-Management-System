import { NavLink } from "react-router-dom";
import "./TabNavigation.css";

export type TabItem = {
  label: string;
  path: string;
};

type TabNavigationProps = {
  tabs: TabItem[];
};

function TabNavigation({ tabs }: TabNavigationProps) {
  return (
    <nav className="tab-navigation">
      {tabs.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end
          className={({ isActive }) =>
            `tab-navigation-item ${isActive ? "active" : ""}`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}

export default TabNavigation;
