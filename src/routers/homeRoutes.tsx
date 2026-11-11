import type { RouteObject } from "react-router-dom";
import Home from "../pages/Home/Home";
import ProtectedRoute from "../components/Guard/ProtectedRoute";

export const homeRoutes: RouteObject[] = [
  {
    index: true,
    element: (
      <ProtectedRoute permision="1.1">
        <Home />
      </ProtectedRoute>
    ),
  },
];
