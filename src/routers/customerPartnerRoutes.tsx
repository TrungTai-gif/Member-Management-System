import type { RouteObject } from "react-router-dom";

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

import PartnerCreate from "../pages/CustomersAndPartners/PartnerCreate/PartnerCreate";
import PartnerCreateDetail from "../pages/CustomersAndPartners/PartnerCreate/PartnerCreateDetail";
import SponsorHistory from "../pages/CustomersAndPartners/SponsorHistory/SponsorHistory";
import FeeHistory from "../pages/CustomersAndPartners/FeeHistory/FeeHistory";

export const customerPartnerRoutes: RouteObject[] = [
  {
    path: "customers",
    element: <CustomerLayout />,
    children: [
      {
        index: true,
        element: <Member />,
        handle: {
          breadcrumbs: [
            { label: "Khách hàng và đối tác", to: "/customers" },
            { label: "Ban chấp hành" },
          ],
        },
      },
      {
        path: "enterprise",
        element: <EnterpriseCustomer />,
        handle: {
          breadcrumbs: [
            { label: "Khách hàng và đối tác", to: "/customers" },
            { label: "Khách hàng doanh nghiệp" },
          ],
        },
      },
      {
        path: "individual",
        element: <IndividualCustomer />,
        handle: {
          breadcrumbs: [
            { label: "Khách hàng và đối tác", to: "/customers" },
            { label: "Khách hàng cá nhân" },
          ],
        },
      },
      {
        path: "partners",
        element: <Partner />,
      },
    ],
  },
  {
    path: "customers/committee-members/create",
    element: <CommitteeCreate />,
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
    element: <SponsorHistory type="committee" />,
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
    element: <FeeHistory variant="committee" />,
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
    element: <CommitteeEdit />,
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
    element: <CommitteeDetail />,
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
    element: <PartnerCreate />,
  },
  {
    path: "customers/partners/:id/sponsor-history",
    element: <SponsorHistory type="partner" />,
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
    element: <PartnerCreateDetail />,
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
    element: <PartnerCreateDetail />,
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
    element: <FeeHistory variant="partner" />,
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
    element: <PartnerCreateDetail />,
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
    element: <EnterpriseCreate />,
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
    element: <EnterpriseDetail />,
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
    element: <EnterpriseEdit />,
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
    element: <SponsorHistory type="enterprise" />,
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
    element: <FeeHistory variant="enterprise" />,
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
    element: <IndividualCreate />,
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
    element: <IndividualDetail />,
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
    element: <IndividualEdit />,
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
    element: <SponsorHistory type="individual" />,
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
    element: <FeeHistory variant="individual" />,
    handle: {
      breadcrumbs: [
        { label: "Khách hàng và đối tác", to: "/customers" },
        { label: "Khách hàng cá nhân", to: "/customers/individual" },
        { label: "Lịch sử đóng hội phí" },
      ],
    },
  },
];
