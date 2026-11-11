import type { RouteObject } from "react-router-dom";

import MembershipFee from "../pages/MembershipFee/MembershipFee";
import ProtectedRoute from "../components/Guard/ProtectedRoute";

export const membershipFeeRoutes: RouteObject[] = [
  {
    path: "membership-fees",
    element: (
      <ProtectedRoute permision="8.1">
        <MembershipFee />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [{ label: "Hội phí" }],
    },
  },
];
