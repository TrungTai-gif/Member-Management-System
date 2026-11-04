import type { RouteObject } from "react-router-dom";

import Activity from "../pages/Activity/Activity";
import ActivityPage from "../pages/Activity/ActivityPage";
import Participants from "../pages/Activity/Participants";

export const activityRoutes: RouteObject[] = [
  {
    path: "activities",
    children: [
      {
        index: true,
        element: <Activity />,
        handle: { breadcrumbs: [{ label: "Hoạt động" }] },
      },
      {
        path: "new",
        element: <ActivityPage mode="create" />,
        handle: {
          breadcrumbs: [
            { label: "Hoạt động", to: "/activities" },
            { label: "Thêm hoạt động" },
          ],
        },
      },
      {
        path: ":id",
        children: [
          {
            index: true,
            element: <ActivityPage mode="view" />,
            handle: {
              breadcrumbs: [
                { label: "Hoạt động", to: "/activities" },
                { label: "Chi tiết hoạt động" },
              ],
            },
          },
          {
            path: "edit",
            element: <ActivityPage mode="edit" />,
            handle: {
              breadcrumbs: [
                { label: "Hoạt động", to: "/activities" },
                { label: "Cập nhật hoạt động" },
              ],
            },
          },
          {
            path: "participants",
            element: <Participants />,
            handle: {
              breadcrumbs: [
                { label: "Hoạt động", to: "/activities" },
                { label: "Chi tiết hoạt động", to: "/activities/:id" },
                { label: "Danh sách Khách hàng" },
              ],
            },
          },
        ],
      },
    ],
  },
];
