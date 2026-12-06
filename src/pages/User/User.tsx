import { useEffect } from "react";
import {
  Outlet,
  useMatches,
  useNavigate,
  useOutletContext,
} from "react-router-dom";

import TabNavigation from "../../components/TabNavigation/TabNavigation";
import styles from "./User.module.css";
import { MainContext, PageAction } from "../../layouts/MainScreen/MainScreen";
import { usePermission } from "../../hooks/usePermission";

const USER_PATH = "/settings/users";
const ACCOUNT_PATH = "/settings/users/accounts";

const userTabs = [
  { label: "Quản lý vai trò", path: USER_PATH, permision: "13.1" },
  { label: "Tài khoản quản trị", path: ACCOUNT_PATH, permision: "14.1" },
];

// Man hinh quan ly nguoi dung (dieu huong tab vai tro va tai khoan quan tri).
function User() {
  const matches = useMatches();
  const currentRoute = matches[matches.length - 1];
  const {
    title = "Quản lý vai trò",
    hideTabs = false,
    actionType,
  } = (currentRoute?.handle as {
    title?: string;
    hideTabs?: boolean;
    actionType?: "role" | "account";
  }) || {};

  const context = useOutletContext<MainContext>();
  const { setActions } = context;
  const navigate = useNavigate();
  const { hasPermission } = usePermission();

  // Cap nhat cac action tren header theo trang hien tai.
  useEffect(() => {
    const actions: PageAction[] = [];
    if (actionType === "account" && hasPermission("14.4")) {
      actions.push({
        type: "add",
        text: "Thêm tài khoản",
        onClick: () => navigate(`${ACCOUNT_PATH}/create`),
      });
    } else if (actionType === "role" && hasPermission("13.4")) {
      actions.push({
        type: "add",
        text: "Thêm vai trò",
        onClick: () => navigate(`${USER_PATH}/create`),
      });
    }
    setActions(actions);
    return () => setActions([]);
  }, [setActions, navigate, hasPermission, actionType]);

  const visibleTabs = userTabs.filter((tab) => hasPermission(tab.permision));

  return (
    <div
      className={`content${
        hideTabs ? ` ${styles.compactContent} mobile-form-surface` : ""
      }`}
    >
      <h1 className="h1">{title}</h1>
      {!hideTabs && (
        <div className={styles.tabs}>
          <TabNavigation tabs={visibleTabs} />
        </div>
      )}
      <Outlet context={context} />
    </div>
  );
}

export default User;
