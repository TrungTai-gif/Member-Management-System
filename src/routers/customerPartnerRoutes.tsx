import { Navigate, type RouteObject } from "react-router-dom";

import CustomerLayout from "../pages/CustomersAndPartners/CustomerLayout/CustomerLayout";
import Member from "../pages/CustomersAndPartners/CustomerLayout/Member/Member";
import EnterpriseCustomer from "../pages/CustomersAndPartners/CustomerLayout/EnterpriseCustomer/EnterpriseCustomer";
import IndividualCustomer from "../pages/CustomersAndPartners/CustomerLayout/IndividualCustomer/IndividualCustomer";
import Partner from "../pages/CustomersAndPartners/CustomerLayout/Partner/Partner";

import EnterpriseCreate from "../pages/CustomersAndPartners/Enterprise/EnterpriseCreate";
import EnterpriseDetail from "../pages/CustomersAndPartners/Enterprise/EnterpriseDetail";
import EnterpriseEdit from "../pages/CustomersAndPartners/Enterprise/EnterpriseEdit";
import IndividualCreate from "../pages/CustomersAndPartners/Individual/IndividualCreate";
import IndividualDetail from "../pages/CustomersAndPartners/Individual/IndividualDetail";
import IndividualEdit from "../pages/CustomersAndPartners/Individual/IndividualEdit";

import CommitteeDetail from "../pages/CustomersAndPartners/Committee/CommitteeDetail";
import CommitteeCreate from "../pages/CustomersAndPartners/Committee/CommitteeCreate";
import CommitteeEdit from "../pages/CustomersAndPartners/Committee/CommitteeEdit";

import PartnerCreate from "../pages/CustomersAndPartners/Partner/PartnerCreate";
import PartnerDetail from "../pages/CustomersAndPartners/Partner/PartnerDetail";
import PartnerEdit from "../pages/CustomersAndPartners/Partner/PartnerEdit";
import SponsorHistory from "../pages/CustomersAndPartners/SponsorHistory/SponsorHistory";
import FeeHistory from "../pages/CustomersAndPartners/FeeHistory/FeeHistory";
import ProtectedRoute from "../components/Guard/ProtectedRoute";
import { usePermission } from "../hooks/usePermission";

// Component tự động chọn tab đầu tiên mà người dùng có quyền truy cập.
const CustomerIndex = () => {
  const { hasPermission, isLoading } = usePermission();
  if (isLoading) {
    return null;
  }
  if (hasPermission("3.1")) {
    return <Member />;
  }
  if (hasPermission("4.1")) {
    return <Navigate to="/customers/enterprise" replace />;
  }
  if (hasPermission("5.1")) {
    return <Navigate to="/customers/individual" replace />;
  }
  if (hasPermission("6.1")) {
    return <Navigate to="/customers/partners" replace />;
  }
  return <Navigate to="/403" replace />;
};

export const customerPartnerRoutes: RouteObject[] = [
  {
    path: "customers",
    element: (
      <ProtectedRoute anyPermisions={["3.1", "4.1", "5.1", "6.1"]}>
        <CustomerLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <CustomerIndex />,
        handle: {
          breadcrumbs: [
            { label: "Khách hàng và đối tác", to: "/customers" },
            { label: "Ban chấp hành" },
          ],
        },
      },
      {
        path: "enterprise",
        element: (
          <ProtectedRoute permision="4.1">
            <EnterpriseCustomer />
          </ProtectedRoute>
        ),
        handle: {
          breadcrumbs: [
            { label: "Khách hàng và đối tác", to: "/customers" },
            { label: "Khách hàng doanh nghiệp" },
          ],
        },
      },
      {
        path: "individual",
        element: (
          <ProtectedRoute permision="5.1">
            <IndividualCustomer />
          </ProtectedRoute>
        ),
        handle: {
          breadcrumbs: [
            { label: "Khách hàng và đối tác", to: "/customers" },
            { label: "Khách hàng cá nhân" },
          ],
        },
      },
      {
        path: "partners",
        element: (
          <ProtectedRoute permision="6.1">
            <Partner />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: "customers/committee-members/create",
    element: (
      <ProtectedRoute permision="3.4">
        <CommitteeCreate />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Ban chấp hành", to: "/customers" },
        { label: "Thêm mới" },
      ],
    },
  },
  {
    path: "customers/committee-members/:id/sponsor-history",
    element: (
      <ProtectedRoute permision="3.1">
        <SponsorHistory type="committee" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Ban chấp hành", to: "/customers" },
        { label: "Lịch sử tài trợ" },
      ],
    },
  },
  {
    path: "customers/committee-members/:id/fee-history",
    element: (
      <ProtectedRoute permision="3.1">
        <FeeHistory variant="committee" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Ban chấp hành", to: "/customers" },
        { label: "Lịch sử đóng hội phí" },
      ],
    },
  },
  {
    path: "customers/committee-members/:id/edit",
    element: (
      <ProtectedRoute permision="3.3">
        <CommitteeEdit />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Ban chấp hành", to: "/customers" },
        { label: "Chỉnh sửa" },
      ],
    },
  },
  {
    path: "customers/committee-members/:id",
    element: (
      <ProtectedRoute permision="3.1">
        <CommitteeDetail />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Ban chấp hành", to: "/customers" },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "customers/partners/create",
    element: (
      <ProtectedRoute permision="6.4">
        <PartnerCreate />
      </ProtectedRoute>
    ),
  },
  {
    path: "customers/partners/:id/sponsor-history",
    element: (
      <ProtectedRoute permision="6.1">
        <SponsorHistory type="partner" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Đối tác", to: "/customers/partners" },
        { label: "Lịch sử tài trợ" },
      ],
    },
  },
  {
    path: "customers/partners/:id",
    element: (
      <ProtectedRoute permision="6.1">
        <PartnerDetail />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Đối tác", to: "/customers/partners" },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "customers/partners/:id/detail",
    element: (
      <ProtectedRoute permision="6.1">
        <PartnerDetail />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Đối tác", to: "/customers/partners" },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "customers/partners/:id/fee-history",
    element: (
      <ProtectedRoute permision="6.1">
        <FeeHistory variant="partner" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Đối tác", to: "/customers/partners" },
        { label: "Lịch sử đóng hội phí" },
      ],
    },
  },
  {
    path: "customers/partners/:id/edit",
    element: (
      <ProtectedRoute permision="6.3">
        <PartnerEdit />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Đối tác", to: "/customers/partners" },
        { label: "Chỉnh sửa" },
      ],
    },
  },
  {
    path: "customers/enterprise/new",
    element: (
      <ProtectedRoute permision="4.4">
        <EnterpriseCreate />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        {
          label: "Khách hàng doanh nghiệp",
          to: "/customers/enterprise",
        },
        { label: "Thêm mới" },
      ],
    },
  },
  {
    path: "customers/enterprise/:id",
    element: (
      <ProtectedRoute permision="4.1">
        <EnterpriseDetail />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        {
          label: "Khách hàng doanh nghiệp",
          to: "/customers/enterprise",
        },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "customers/enterprise/:id/edit",
    element: (
      <ProtectedRoute permision="4.3">
        <EnterpriseEdit />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        {
          label: "Khách hàng doanh nghiệp",
          to: "/customers/enterprise",
        },
        { label: "Chỉnh sửa" },
      ],
    },
  },
  {
    path: "customers/enterprise/:id/sponsor-history",
    element: (
      <ProtectedRoute permision="4.1">
        <SponsorHistory type="enterprise" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        {
          label: "Khách hàng doanh nghiệp",
          to: "/customers/enterprise",
        },
        { label: "Lịch sử tài trợ" },
      ],
    },
  },
  {
    path: "customers/enterprise/:id/fee-history",
    element: (
      <ProtectedRoute permision="4.1">
        <FeeHistory variant="enterprise" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        {
          label: "Khách hàng doanh nghiệp",
          to: "/customers/enterprise",
        },
        { label: "Lịch sử đóng hội phí" },
      ],
    },
  },
  {
    path: "customers/individual/new",
    element: (
      <ProtectedRoute permision="5.4">
        <IndividualCreate />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        {
          label: "Khách hàng cá nhân",
          to: "/customers/individual",
        },
        { label: "Thêm mới" },
      ],
    },
  },
  {
    path: "customers/individual/:id",
    element: (
      <ProtectedRoute permision="5.1">
        <IndividualDetail />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Khách hàng cá nhân", to: "/customers/individual" },
        { label: "Chi tiết" },
      ],
    },
  },
  {
    path: "customers/individual/:id/edit",
    element: (
      <ProtectedRoute permision="5.3">
        <IndividualEdit />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Khách hàng cá nhân", to: "/customers/individual" },
        { label: "Chỉnh sửa" },
      ],
    },
  },
  {
    path: "customers/individual/:id/sponsor-history",
    element: (
      <ProtectedRoute permision="5.1">
        <SponsorHistory type="individual" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Khách hàng cá nhân", to: "/customers/individual" },
        { label: "Lịch sử tài trợ" },
      ],
    },
  },
  {
    path: "customers/individual/:id/fee-history",
    element: (
      <ProtectedRoute permision="5.1">
        <FeeHistory variant="individual" />
      </ProtectedRoute>
    ),
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Khách hàng cá nhân", to: "/customers/individual" },
        { label: "Lịch sử đóng hội phí" },
      ],
    },
  },
];
