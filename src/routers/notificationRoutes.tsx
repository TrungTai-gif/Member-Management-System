import type { RouteObject } from "react-router-dom";

import Notification from "../pages/Notification/Notification";

export const notificationRoutes: RouteObject[] = [
  {
    path: "notifications",
    element: <Notification />,
    // Thêm route chi tiết thông báo sau này.
  },
];
