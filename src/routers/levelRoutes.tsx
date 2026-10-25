import type { RouteObject } from "react-router-dom";
import MembershipLevel from "../pages/MembershipLevel/MembershipLevel";

export const levelRoutes: RouteObject[] = [
  {
    path: "settings/membership-levels",
    element: <MembershipLevel />,
  },
];
