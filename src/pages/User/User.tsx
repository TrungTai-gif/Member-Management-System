import { useEffect, useState } from "react";
import {
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router-dom";

import TabNavigation from "../../components/TabNavigation/TabNavigation";
import styles from "./User.module.css";
import { MainContext, PageAction } from "../../layouts/MainScreen/MainScreen";
import { usePermission } from "../../hooks/usePermission";

import { initialRoles } from "../../data/roles.mock";
import type { Role } from "../../types/typesRole";

import { initialAdminAccounts } from "../../data/adminAccount.mock";
import type { AdminAccount } from "../../types/typesAdminAccount";

export type UserPageContext = MainContext & {
  roles: Role[];
  setRoles: React.Dispatch<React.SetStateAction<Role[]>>;
  accounts: AdminAccount[];
  setAccounts: React.Dispatch<React.SetStateAction<AdminAccount[]>>;
};

const USER_PATH = "/settings/users";
const ACCOUNT_PATH = `${USER_PATH}/accounts`;

const userTabs = [
  { label: "Quản lý vai trò", path: USER_PATH, permision: "13.1" },
  { label: "Tài khoản quản trị", path: ACCOUNT_PATH, permision: "14.1" },
];

function User() {
  const context = useOutletContext<MainContext>();
  const { setActions } = context;
  const location = useLocation();
  const navigate = useNavigate();
  const { hasPermission } = usePermission();

  const [roles, setRoles] = useState<Role[]>(() => [...initialRoles]);
  const [accounts, setAccounts] = useState<AdminAccount[]>(() => [
    ...initialAdminAccounts,
  ]);

  // Chuan hoa URL de xu ly ca truong hop co dau gach cheo cuoi.
  const currentPath = location.pathname.replace(/\/+$/, "") || "/";

  const isAdminAccount = currentPath === ACCOUNT_PATH;
  const isAdminCreate = currentPath === `${ACCOUNT_PATH}/create`;
  const isAdminEdit = /^\/settings\/users\/accounts\/\d+\/edit$/.test(
    currentPath,
  );
  const isAdminDetail = /^\/settings\/users\/accounts\/\d+$/.test(currentPath);

  const isCreateRole = currentPath === `${USER_PATH}/create`;
  const isRoleEdit = /^\/settings\/users\/roles\/\d+\/edit$/.test(currentPath);
  const isRoleDetail = /^\/settings\/users\/roles\/\d+$/.test(currentPath);

  const isFormPage =
    isCreateRole ||
    isRoleDetail ||
    isRoleEdit ||
    isAdminCreate ||
    isAdminDetail ||
    isAdminEdit;

  // Cap nhat cac action tren header theo trang hien tai.
  useEffect(() => {
    const actions: PageAction[] = [];
    if (isAdminAccount) {
      if (hasPermission("14.4")) {
        actions.push({
          type: "add",
          text: "Thêm tài khoản",
          onClick: () => navigate(`${ACCOUNT_PATH}/create`),
        });
      }
    } else if (!isFormPage && hasPermission("13.4")) {
      actions.push({
        type: "add",
        text: "Thêm vai trò",
        onClick: () => navigate(`${USER_PATH}/create`),
      });
    }
    setActions(actions);

    return () => setActions([]);
  }, [setActions, isAdminAccount, isFormPage, navigate, hasPermission]);

  // Tra ve tieu de tuong ung voi route hien tai.
  const getTitle = () => {
    if (isAdminCreate) return "Thêm người dùng";
    if (isAdminEdit) return "Chỉnh sửa người dùng";
    if (isAdminDetail) return "Chi tiết người dùng";
    if (isAdminAccount) return "Danh sách người dùng";

    if (isCreateRole) return "Thêm vai trò";
    if (isRoleEdit) return "Chỉnh sửa vai trò";
    if (isRoleDetail) return "Chi tiết vai trò";

    return "Quản lý vai trò";
  };

  const pageContext: UserPageContext = {
    ...context,
    roles,
    setRoles,
    accounts,
    setAccounts,
  };

  const visibleTabs = userTabs.filter((tab) => hasPermission(tab.permision));

  return (
    <div className="content">
      <h1 className="h1">{getTitle()}</h1>

      {!isFormPage && (
        <div className={styles.tabs}>
          <TabNavigation tabs={visibleTabs} />
        </div>
      )}

      <Outlet context={pageContext} />
    </div>
  );
}

export default User;
