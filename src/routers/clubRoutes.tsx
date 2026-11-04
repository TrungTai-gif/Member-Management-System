import type { RouteObject } from "react-router-dom";

import Club from "../pages/Club/Club";

export const clubRoutes: RouteObject[] = [
  {
    path: "clubs",
    element: <Club />,
    // Sau này bổ sung các trang con của câu lạc bộ tại đây.
  },
];
