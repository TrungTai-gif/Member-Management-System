import type { RouteObject } from "react-router-dom";

import Notification from "../pages/Notification/Notification";
import NotificationCreate from "../pages/Notification/NotificationCreate";
import NotificationDetail from "../pages/Notification/NotificationDetail";
import NotificationEdit from "../pages/Notification/NotificationEdit";

export const notificationRoutes: RouteObject[] = [
  {
    path: "notifications",
    element: <Notification />,
    handle: {
      breadcrumbs: [{ label: "Thông báo", to: "/notifications" }],
    },
  },
  {
    path: "notifications/create",
    element: <NotificationCreate />,
    handle: {
      breadcrumbs: [
        { label: "Thông báo", to: "/notifications" },
        { label: "Thêm mới" },
      ],
    },
  },
  {
    path: "notifications/:id",
    element: <NotificationDetail />,
    handle: {
      breadcrumbs: [
        { label: "Thông báo", to: "/notifications" },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "notifications/:id/edit",
    element: <NotificationEdit />,
    handle: {
      breadcrumbs: [
        { label: "Thông báo", to: "/notifications" },
        { label: "Chỉnh sửa" },
      ],
    },
  },
];
