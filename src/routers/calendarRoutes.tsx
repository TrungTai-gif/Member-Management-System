import type { RouteObject } from "react-router-dom";
import Calendar from "../pages/Calendar/Calendar";
import CalendarCreate from "../pages/Calendar/CalendarCreate";
import CalendarEdit from "../pages/Calendar/CalendarEdit";
import CalendarLayout from "../pages/Calendar/CalendarLayout";
import ProtectedRoute from "../components/Guard/ProtectedRoute";

export const calendarRoutes: RouteObject[] = [
  {
    path: "calendar",
    element: (
      <ProtectedRoute permision="11.1">
        <CalendarLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Calendar />,
        handle: {
          breadcrumbs: [{ label: "Lịch", to: "/calendar" }],
        },
      },
      {
        path: "meetings",
        element: <Calendar type="meeting" />,
        handle: {
          breadcrumbs: [
            { label: "Lịch", to: "/calendar" },
            { label: "Lịch họp" },
          ],
        },
      },
      {
        path: "events",
        element: <Calendar type="event" />,
        handle: {
          breadcrumbs: [
            { label: "Lịch", to: "/calendar" },
            { label: "Lịch sự kiện" },
          ],
        },
      },
    ],
  },

  {
    path: "calendar/meetings/create",
    element: (
      <ProtectedRoute permision="11.4">
        <CalendarCreate type="meeting" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Lịch", to: "/calendar" },
        { label: "Lịch họp", to: "/calendar/meetings" },
        { label: "Thêm mới" },
      ],
    },
  },
  {
    path: "calendar/meetings/:id/edit",
    element: (
      <ProtectedRoute permision="11.3">
        <CalendarEdit />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Lịch", to: "/calendar" },
        { label: "Lịch họp", to: "/calendar/meetings" },
        { label: "Chỉnh sửa" },
      ],
    },
  },
  {
    path: "calendar/events/create",
    element: (
      <ProtectedRoute permision="11.4">
        <CalendarCreate type="event" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Lịch", to: "/calendar" },
        { label: "Lịch sự kiện", to: "/calendar/events" },
        { label: "Thêm mới" },
      ],
    },
  },
  {
    path: "calendar/events/:id/edit",
    element: (
      <ProtectedRoute permision="11.3">
        <CalendarEdit />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Lịch", to: "/calendar" },
        { label: "Lịch sự kiện", to: "/calendar/events" },
        { label: "Chỉnh sửa" },
      ],
    },
  },
];
