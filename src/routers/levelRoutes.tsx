import type { RouteObject } from "react-router-dom";
import MembershipLevel from "../pages/MembershipLevel/MembershipLevel";
import LevelPage from "../pages/MembershipLevel/LevelPage";

export const levelRoutes: RouteObject[] = [
  {
    path: "settings/membership-levels",
    element: <MembershipLevel />,
    handle: {
      breadcrumbs: [
        { label: "Cài đặt", to: "/settings/membership-levels" },
        { label: "Hạng thành viên" },
      ],
    },
  },
  {
    path: "settings/membership-levels/:id",
    element: <LevelPage mode="view" />,
    handle: {
      breadcrumbs: [
        { label: "Cài đặt", to: "/settings/membership-levels" },
        { label: "Hạng thành viên", to: "/settings/membership-levels" },
        { label: "Thông tin chi tiết" },
      ],
    },
  },
  {
    path: "settings/membership-levels/:id/edit",
    element: <LevelPage mode="edit" />,
    handle: {
      breadcrumbs: [
        { label: "Cài đặt", to: "/settings/membership-levels" },
        { label: "Hạng thành viên", to: "/settings/membership-levels" },
        { label: "Chỉnh sửa thông tin" },
      ],
    },
  },
];
