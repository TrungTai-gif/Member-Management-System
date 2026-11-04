import type { RouteObject } from "react-router-dom";

import Club from "../pages/Club/Club";
import ClubForm from "../pages/Club/ClubForm";
import CommitteeList from "../pages/Club/Committee/CommitteeList";
import CommitteeForm from "../pages/Club/Committee/CommitteeForm";
import Customers from "../pages/Club/Customers/Customers";
import CustomerForm from "../pages/Club/Customers/CustomerForm";

export const clubRoutes: RouteObject[] = [
  {
    path: "clubs",
    element: <Club />,
    handle: { breadcrumbs: [{ label: "Câu lạc bộ" }] },
  },
  {
    path: "clubs/new",
    element: <ClubForm mode="create" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Thêm mới" },
      ],
    },
  },
  {
    path: "clubs/:clubId",
    element: <ClubForm mode="view" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Chi tiết câu lạc bộ" },
      ],
    },
  },
  {
    path: "clubs/:clubId/committee",
    element: <CommitteeList />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách ban điều hành" },
      ],
    },
  },
  {
    path: "clubs/:clubId/committee/new",
    element: <CommitteeForm mode="create" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Thêm ban điều hành" },
      ],
    },
  },
  {
    path: "clubs/:clubId/committee/:id",
    element: <CommitteeForm mode="view" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Chi tiết ban điều hành" },
      ],
    },
  },
  {
    path: "clubs/:clubId/committee/:id/edit",
    element: <CommitteeForm mode="edit" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Chỉnh sửa ban điều hành" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/enterprise",
    element: <Customers kind="enterprise" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách khách hàng", to: "/clubs/:clubId/customers/enterprise" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/enterprise/new",
    element: <CustomerForm kind="enterprise" mode="create" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách khách hàng", to: "/clubs/:clubId/customers/enterprise" },
        { label: "Thêm Khách hàng" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/enterprise/:id",
    element: <CustomerForm kind="enterprise" mode="view" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách khách hàng", to: "/clubs/:clubId/customers/enterprise" },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/individual",
    element: <Customers kind="individual" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách khách hàng", to: "/clubs/:clubId/customers/enterprise" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/individual/new",
    element: <CustomerForm kind="individual" mode="create" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách khách hàng", to: "/clubs/:clubId/customers/enterprise" },
        { label: "Thêm Khách hàng" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/individual/:id",
    element: <CustomerForm kind="individual" mode="view" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách khách hàng", to: "/clubs/:clubId/customers/enterprise" },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/individual/:id/edit",
    element: <CustomerForm kind="individual" mode="edit" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách khách hàng", to: "/clubs/:clubId/customers/enterprise" },
        { label: "Chỉnh sửa" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/partner",
    element: <Customers kind="partner" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách khách hàng", to: "/clubs/:clubId/customers/enterprise" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/partner/new",
    element: <CustomerForm kind="partner" mode="create" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách khách hàng", to: "/clubs/:clubId/customers/enterprise" },
        { label: "Thêm đối tác" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/partner/:id",
    element: <CustomerForm kind="partner" mode="view" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách khách hàng", to: "/clubs/:clubId/customers/enterprise" },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/partner/:id/edit",
    element: <CustomerForm kind="partner" mode="edit" />,
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách khách hàng", to: "/clubs/:clubId/customers/enterprise" },
        { label: "Chỉnh sửa" },
      ],
    },
  },
];
