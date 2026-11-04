import type { RouteObject } from "react-router-dom";

import Activity from "../pages/Activity/Activity";

export const activityRoutes: RouteObject[] = [
  {
    path: "activities",
    element: <Activity />,
    // Thêm route chi tiết hoạt động hoặc chỉnh sửa hoạt động sau này.
  },
];
