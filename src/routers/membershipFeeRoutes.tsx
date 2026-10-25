import type { RouteObject } from "react-router-dom";

import MembershipFee from "../pages/MembershipFee/MembershipFee";

export const membershipFeeRoutes: RouteObject[] = [
  {
    path: "membership-fees",
    element: <MembershipFee />,
    // Thêm route chi tiết hoặc cập nhật hội phí sau này.
  },
];
