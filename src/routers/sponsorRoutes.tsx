import type { RouteObject } from "react-router-dom";

import Sponsor from "../pages/Sponsor/Sponsor";
import ProtectedRoute from "../components/Guard/ProtectedRoute";

export const sponsorRoutes: RouteObject[] = [
  {
    path: "sponsors",
    element: (
      <ProtectedRoute permision="9.1">
        <Sponsor />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [{ label: "Tài trợ" }],
    },
  },
];
