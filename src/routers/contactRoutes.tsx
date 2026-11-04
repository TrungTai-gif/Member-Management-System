
import type { RouteObject } from "react-router-dom";

import Contact from "../pages/Contact/Contact";
import ContactEdit from "../pages/Contact/ContactEdit";

const CONTACT_BREADCRUMBS = [
  { label: "Cài đặt", to: "/settings" },
  { label: "Liên hệ", to: "/settings/contact" },
];

export const contactRoutes: RouteObject[] = [
  {
    path: "settings/contact",
    element: <Contact />,
    handle: {
      breadcrumbs: CONTACT_BREADCRUMBS,
    },
  },
  {
    path: "settings/contact/edit",
    element: <ContactEdit />,
    handle: {
      breadcrumbs: [
        ...CONTACT_BREADCRUMBS,
        { label: "Chỉnh sửa" },
      ],
    },
  },
];
