import type { RouteObject } from "react-router-dom";
import Categorie from "../pages/Categorie/Categorie";

export const categoryRoutes: RouteObject[] = [
  {
    path: "settings/categories",
    element: <Categorie />,
  },
];
