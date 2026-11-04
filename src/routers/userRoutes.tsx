import type { RouteObject } from "react-router-dom";
import User from "../pages/User/User";

export const userRoutes: RouteObject[] = [
  {
    path: "settings/users",
    element: <User />,
  },
];
