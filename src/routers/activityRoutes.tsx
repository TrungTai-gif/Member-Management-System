import type { RouteObject } from "react-router-dom";

import Activity from "../pages/Activity/Activity";
import ActivityPage from "../pages/Activity/ActivityPage";
import Participants from "../pages/Activity/Participants";
import ProtectedRoute from "../components/Guard/ProtectedRoute";

export const activityRoutes: RouteObject[] = [
  {
    path: "activities",
    children: [
      {
        index: true,
        element: (
          <ProtectedRoute permision="7.1">
            <Activity />
          </ProtectedRoute>
        ),
        handle: { breadcrumbs: [{ label: "Hoạt động" }] },
      },
      {
        path: "new",
        element: (
          <ProtectedRoute permision="7.4">
            <ActivityPage mode="create" />
          </ProtectedRoute>
        ),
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
            element: (
              <ProtectedRoute permision="7.1">
                <ActivityPage mode="view" />
              </ProtectedRoute>
            ),
            handle: {
              breadcrumbs: [
                { label: "Hoạt động", to: "/activities" },
                { label: "Chi tiết hoạt động" },
              ],
            },
          },
          {
            path: "edit",
            element: (
              <ProtectedRoute permision="7.3">
                <ActivityPage mode="edit" />
              </ProtectedRoute>
            ),
            handle: {
              breadcrumbs: [
                { label: "Hoạt động", to: "/activities" },
                { label: "Cập nhật hoạt động" },
              ],
            },
          },
          {
            path: "participants",
            element: (
              <ProtectedRoute permision="7.1">
                <Participants />
              </ProtectedRoute>
            ),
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
