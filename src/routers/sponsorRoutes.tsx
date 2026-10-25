import type { RouteObject } from "react-router-dom";

import Sponsor from "../pages/Sponsor/Sponsor";

export const sponsorRoutes: RouteObject[] = [
  {
    path: "sponsors",
    element: <Sponsor />,
    // Thêm route chi tiết tài trợ hoặc lịch sử tài trợ sau này.
  },
];
