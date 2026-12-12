import type { RouteObject } from "react-router-dom";
import ProtectedRoute from "../components/Guard/ProtectedRoute";
import LevelPage from "../pages/MembershipLevel/LevelPage";
import MembershipLevel from "../pages/MembershipLevel/MembershipLevel";

export const levelRoutes: RouteObject[] = [
  {
    path: "settings/membership-levels",
    element: (
      <ProtectedRoute permision="12.1">
        <MembershipLevel />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Cài đặt", to: "/settings/membership-levels" },
        { label: "Hạng thành viên" },
      ],
    },
  },
  {
    path: "settings/membership-levels/create",
    element: (
      <ProtectedRoute permision="12.2">
        <LevelPage mode="create" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Cài đặt", to: "/settings/membership-levels" },
        { label: "Hạng thành viên", to: "/settings/membership-levels" },
        { label: "Thêm hạng thành viên" },
      ],
    },
  },
  {
    path: "settings/membership-levels/:id",
    element: (
      <ProtectedRoute permision="12.1">
        <LevelPage mode="view" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Cài đặt", to: "/settings/membership-levels" },
        { label: "Hạng thành viên", to: "/settings/membership-levels" },
        { label: "Thông tin chi tiết" },
      ],
    },
  },
  {
    path: "settings/membership-levels/:id/edit",
    element: (
      <ProtectedRoute permision="12.2">
        <LevelPage mode="edit" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Cài đặt", to: "/settings/membership-levels" },
        { label: "Hạng thành viên", to: "/settings/membership-levels" },
        { label: "Chỉnh sửa thông tin" },
      ],
    },
  },
];

