import type { RouteObject } from "react-router-dom";

import Club from "../pages/Club/Club";
import ClubForm from "../pages/Club/ClubForm";
import CommitteeList from "../pages/Club/Committee/CommitteeList";
import CommitteeForm from "../pages/Club/Committee/CommitteeForm";
import Customers from "../pages/Club/Customers/Customers";
import CustomerForm from "../pages/Club/Customers/CustomerForm";
import ProtectedRoute from "../components/Guard/ProtectedRoute";

export const clubRoutes: RouteObject[] = [
  {
    path: "clubs",
    element: (
      <ProtectedRoute permision="2.1">
        <Club />
      </ProtectedRoute>
    ),
    handle: { breadcrumbs: [{ label: "Câu lạc bộ" }] },
  },
  {
    path: "clubs/new",
    element: (
      <ProtectedRoute permision="2.5">
        <ClubForm mode="create" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Thêm mới" },
      ],
    },
  },
  {
    path: "clubs/:clubId",
    element: (
      <ProtectedRoute permision="2.1">
        <ClubForm mode="view" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Chi tiết câu lạc bộ" },
      ],
    },
  },
  {
    path: "clubs/:clubId/committee",
    element: (
      <ProtectedRoute permision="2.1">
        <CommitteeList />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Danh sách ban điều hành" },
      ],
    },
  },
  {
    path: "clubs/:clubId/committee/new",
    element: (
      <ProtectedRoute permision="2.3">
        <CommitteeForm mode="create" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Thêm ban điều hành" },
      ],
    },
  },
  {
    path: "clubs/:clubId/committee/:id",
    element: (
      <ProtectedRoute permision="2.1">
        <CommitteeForm mode="view" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Chi tiết ban điều hành" },
      ],
    },
  },
  {
    path: "clubs/:clubId/committee/:id/edit",
    element: (
      <ProtectedRoute permision="2.3">
        <CommitteeForm mode="edit" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        { label: "Chỉnh sửa ban điều hành" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/enterprise",
    element: (
      <ProtectedRoute permision="2.1">
        <Customers kind="enterprise" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        {
          label: "Danh sách khách hàng",
          to: "/clubs/:clubId/customers/enterprise",
        },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/enterprise/new",
    element: (
      <ProtectedRoute permision="2.4">
        <CustomerForm kind="enterprise" mode="create" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        {
          label: "Danh sách khách hàng",
          to: "/clubs/:clubId/customers/enterprise",
        },
        { label: "Thêm Khách hàng" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/enterprise/:id",
    element: (
      <ProtectedRoute permision="2.1">
        <CustomerForm kind="enterprise" mode="view" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        {
          label: "Danh sách khách hàng",
          to: "/clubs/:clubId/customers/enterprise",
        },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/individual",
    element: (
      <ProtectedRoute permision="2.1">
        <Customers kind="individual" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        {
          label: "Danh sách khách hàng",
          to: "/clubs/:clubId/customers/enterprise",
        },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/individual/new",
    element: (
      <ProtectedRoute permision="2.4">
        <CustomerForm kind="individual" mode="create" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        {
          label: "Danh sách khách hàng",
          to: "/clubs/:clubId/customers/enterprise",
        },
        { label: "Thêm Khách hàng" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/individual/:id",
    element: (
      <ProtectedRoute permision="2.1">
        <CustomerForm kind="individual" mode="view" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        {
          label: "Danh sách khách hàng",
          to: "/clubs/:clubId/customers/enterprise",
        },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/individual/:id/edit",
    element: (
      <ProtectedRoute permision="2.4">
        <CustomerForm kind="individual" mode="edit" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        {
          label: "Danh sách khách hàng",
          to: "/clubs/:clubId/customers/enterprise",
        },
        { label: "Chỉnh sửa" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/partner",
    element: (
      <ProtectedRoute permision="2.1">
        <Customers kind="partner" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        {
          label: "Danh sách khách hàng",
          to: "/clubs/:clubId/customers/enterprise",
        },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/partner/new",
    element: (
      <ProtectedRoute permision="2.4">
        <CustomerForm kind="partner" mode="create" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        {
          label: "Danh sách khách hàng",
          to: "/clubs/:clubId/customers/enterprise",
        },
        { label: "Thêm đối tác" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/partner/:id",
    element: (
      <ProtectedRoute permision="2.1">
        <CustomerForm kind="partner" mode="view" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        {
          label: "Danh sách khách hàng",
          to: "/clubs/:clubId/customers/enterprise",
        },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "clubs/:clubId/customers/partner/:id/edit",
    element: (
      <ProtectedRoute permision="2.4">
        <CustomerForm kind="partner" mode="edit" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Câu lạc bộ", to: "/clubs" },
        {
          label: "Danh sách khách hàng",
          to: "/clubs/:clubId/customers/enterprise",
        },
        { label: "Chỉnh sửa" },
      ],
    },
  },
];
