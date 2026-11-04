import type { RouteObject } from "react-router-dom";

import Calendar from "../pages/Calendar/Calendar";

export const calendarRoutes: RouteObject[] = [
  {
    path: "calendar",
    element: <Calendar />,
    // Thêm route tạo lịch họp, tạo sự kiện hoặc xem chi tiết sau này.
  },
];
