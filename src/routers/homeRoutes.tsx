import type { RouteObject } from "react-router-dom";
import Home from "../pages/Home/Home";

export const homeRoutes: RouteObject[] = [
  {
    index: true,
    element: <Home />,
  },
];
