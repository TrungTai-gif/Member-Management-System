
import type { RouteObject } from "react-router-dom";

import User from "../pages/User/User";
import RoleManagement from "../pages/User/RoleManagement/RoleManagement";
import RoleForm from "../pages/User/RoleManagement/RoleForm";
import RoleDetail from "../pages/User/RoleManagement/RoleDetail";
import AdminAccount from "../pages/User/AdminAccount/AdminAccount";
import AdminForm from "../pages/User/AdminAccount/AdminForm";
import AdminDetail from "../pages/User/AdminAccount/AdminDetail";

const USER_BREADCRUMBS = [
  { label: "Cài đặt", to: "/settings" },
  { label: "Quản lý người dùng", to: "/settings/users" },
];

const ROLE_BREADCRUMBS = [
  ...USER_BREADCRUMBS,
  { label: "Quản lý vai trò", to: "/settings/users" },
];

const ACCOUNT_BREADCRUMBS = [
  ...USER_BREADCRUMBS,
  {
    label: "Tài khoản quản trị",
    to: "/settings/users/accounts",
  },
];

export const userRoutes: RouteObject[] = [
  {
    path: "settings/users",
    element: <User />,
    handle: {
      breadcrumbs: USER_BREADCRUMBS,
    },
    children: [
      {
        index: true,
        element: <RoleManagement />,
        handle: {
          breadcrumbs: ROLE_BREADCRUMBS,
        },
      },
      {
        path: "create",
        element: <RoleForm />,
        handle: {
          breadcrumbs: [
            ...ROLE_BREADCRUMBS,
            { label: "Thêm mới" },
          ],
        },
      },
      {
        path: "roles/:id",
        element: <RoleDetail />,
        handle: {
          breadcrumbs: [
            ...ROLE_BREADCRUMBS,
            { label: "Chi tiết" },
          ],
        },
      },
      {
        path: "roles/:id/edit",
        element: <RoleForm />,
        handle: {
          breadcrumbs: [
            ...ROLE_BREADCRUMBS,
            { label: "Chỉnh sửa" },
          ],
        },
      },
      {
        path: "accounts",
        element: <AdminAccount />,
        handle: {
          breadcrumbs: ACCOUNT_BREADCRUMBS,
        },
      },
      {
        path: "accounts/create",
        element: <AdminForm />,
        handle: {
          breadcrumbs: [
            ...ACCOUNT_BREADCRUMBS,
            { label: "Thêm mới" },
          ],
        },
      },
      {
        path: "accounts/:id",
        element: <AdminDetail />,
        handle: {
          breadcrumbs: [
            ...ACCOUNT_BREADCRUMBS,
            { label: "Chi tiết" },
          ],
        },
      },
      {
        path: "accounts/:id/edit",
        element: <AdminDetail />,
        handle: {
          breadcrumbs: [
            ...ACCOUNT_BREADCRUMBS,
            { label: "Chỉnh sửa" },
          ],
        },
      },
    ],
  },
];
