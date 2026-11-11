import type { RouteObject } from "react-router-dom";

import Notification from "../pages/Notification/Notification";
import NotificationCreate from "../pages/Notification/NotificationCreate";
import NotificationDetail from "../pages/Notification/NotificationDetail";
import NotificationEdit from "../pages/Notification/NotificationEdit";
import ProtectedRoute from "../components/Guard/ProtectedRoute";

export const notificationRoutes: RouteObject[] = [
  {
    path: "notifications",
    element: (
      <ProtectedRoute permision="10.1">
        <Notification />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [{ label: "Thông báo", to: "/notifications" }],
    },
  },
  {
    path: "notifications/create",
    element: (
      <ProtectedRoute permision="10.4">
        <NotificationCreate />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Thông báo", to: "/notifications" },
        { label: "Thêm mới" },
      ],
    },
  },
  {
    path: "notifications/:id",
    element: (
      <ProtectedRoute permision="10.1">
        <NotificationDetail />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Thông báo", to: "/notifications" },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "notifications/:id/edit",
    element: (
      <ProtectedRoute permision="10.3">
        <NotificationEdit />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Thông báo", to: "/notifications" },
        { label: "Chỉnh sửa" },
      ],
    },
  },
];
