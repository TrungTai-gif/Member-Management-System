import type { RouteObject } from "react-router-dom";
import { Navigate } from "react-router-dom";

import User from "../pages/User/User";
import RoleManagement from "../pages/User/RoleManagement/RoleManagement";
import RoleForm from "../pages/User/RoleManagement/RoleForm";
import RoleDetail from "../pages/User/RoleManagement/RoleDetail";
import AdminAccount from "../pages/User/AdminAccount/AdminAccount";
import AdminForm from "../pages/User/AdminAccount/AdminForm";
import AdminDetail from "../pages/User/AdminAccount/AdminDetail";
import ProtectedRoute from "../components/Guard/ProtectedRoute";
import { usePermission } from "../hooks/usePermission";

// Component tự động điều hướng sang tab tài khoản nếu không có quyền xem vai trò.
const UserIndex = () => {
  const { hasPermission, isLoading } = usePermission();
  if (isLoading) {
    return null;
  }
  if (hasPermission("13.1")) {
    return <RoleManagement />;
  }
  if (hasPermission("14.1")) {
    return <Navigate to="/settings/users/accounts" replace />;
  }
  return <Navigate to="/403" replace />;
};

export const userRoutes: RouteObject[] = [
  {
    path: "settings/users",
    element: (
      <ProtectedRoute anyPermisions={["13.1", "14.1"]}>
        <User />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Cài đặt", to: "/settings" },
        { label: "Quản lý người dùng", to: "/settings/users" },
      ],
    },
    children: [
      // Quan ly vai tro
      {
        index: true,
        element: <UserIndex />,
        handle: {
          breadcrumbs: [
            { label: "Cài đặt", to: "/settings" },
            { label: "Quản lý người dùng", to: "/settings/users" },
            { label: "Quản lý vai trò", to: "/settings/users" },
          ],
        },
      },
      {
        path: "create",
        element: (
          <ProtectedRoute permision="13.4">
            <RoleForm />
          </ProtectedRoute>
        ),
        handle: {
          breadcrumbs: [
            { label: "Cài đặt", to: "/settings" },
            { label: "Quản lý người dùng", to: "/settings/users" },
            { label: "Quản lý vai trò", to: "/settings/users" },
            { label: "Thêm mới" },
          ],
        },
      },
      {
        path: "roles/:id",
        element: (
          <ProtectedRoute permision="13.1">
            <RoleDetail />
          </ProtectedRoute>
        ),
        handle: {
          breadcrumbs: [
            { label: "Cài đặt", to: "/settings" },
            { label: "Quản lý người dùng", to: "/settings/users" },
            { label: "Quản lý vai trò", to: "/settings/users" },
            { label: "Chi tiết" },
          ],
        },
      },
      {
        path: "roles/:id/edit",
        element: (
          <ProtectedRoute permision="13.3">
            <RoleForm />
          </ProtectedRoute>
        ),
        handle: {
          breadcrumbs: [
            { label: "Cài đặt", to: "/settings" },
            { label: "Quản lý người dùng", to: "/settings/users" },
            { label: "Quản lý vai trò", to: "/settings/users" },
            { label: "Chỉnh sửa" },
          ],
        },
      },

      // Tai khoan quan tri
      {
        path: "accounts",
        element: (
          <ProtectedRoute permision="14.1">
            <AdminAccount />
          </ProtectedRoute>
        ),
        handle: {
          breadcrumbs: [
            { label: "Cài đặt", to: "/settings" },
            { label: "Quản lý người dùng", to: "/settings/users" },
            {
              label: "Tài khoản quản trị",
              to: "/settings/users/accounts",
            },
          ],
        },
      },
      {
        path: "accounts/create",
        element: (
          <ProtectedRoute permision="14.4">
            <AdminForm />
          </ProtectedRoute>
        ),
        handle: {
          breadcrumbs: [
            { label: "Cài đặt", to: "/settings" },
            { label: "Quản lý người dùng", to: "/settings/users" },
            {
              label: "Tài khoản quản trị",
              to: "/settings/users/accounts",
            },
            { label: "Thêm mới" },
          ],
        },
      },
      {
        path: "accounts/:id",
        element: (
          <ProtectedRoute permision="14.1">
            <AdminDetail />
          </ProtectedRoute>
        ),
        handle: {
          breadcrumbs: [
            { label: "Cài đặt", to: "/settings" },
            { label: "Quản lý người dùng", to: "/settings/users" },
            {
              label: "Tài khoản quản trị",
              to: "/settings/users/accounts",
            },
            { label: "Chi tiết" },
          ],
        },
      },
      {
        path: "accounts/:id/edit",
        element: (
          <ProtectedRoute permision="14.3">
            <AdminDetail />
          </ProtectedRoute>
        ),
        handle: {
          breadcrumbs: [
            { label: "Cài đặt", to: "/settings" },
            { label: "Quản lý người dùng", to: "/settings/users" },
            {
              label: "Tài khoản quản trị",
              to: "/settings/users/accounts",
            },
            { label: "Chỉnh sửa" },
          ],
        },
      },
    ],
  },
];
