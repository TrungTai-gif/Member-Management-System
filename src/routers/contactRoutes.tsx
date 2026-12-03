import type { RouteObject } from "react-router-dom";

import Contact from "../pages/Contact/Contact";
import ContactEdit from "../pages/Contact/ContactEdit";
import ProtectedRoute from "../components/Guard/ProtectedRoute";

export const contactRoutes: RouteObject[] = [
  {
    path: "settings/contact",
    element: (
      <ProtectedRoute permision="22.1">
        <Contact />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Cài đặt", to: "/settings/categories" },
        { label: "Liên hệ", to: "/settings/contact" },
      ],
    },
  },
  {
    path: "settings/contact/edit",
    element: (
      <ProtectedRoute permision="22.2">
        <ContactEdit />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Cài đặt", to: "/settings/categories" },
        { label: "Liên hệ", to: "/settings/contact" },
        { label: "Chỉnh sửa" },
      ],
    },
  },
];
