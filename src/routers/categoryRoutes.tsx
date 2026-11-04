
import type { RouteObject } from "react-router-dom";

import Categorie, {
  categorieTabs,
  CategoryList,
  CategoryPage,
  FieldList,
  FieldPage,
  simpleCategoryConfig,
} from "../pages/Categorie/Categorie";

import CertificateLayout from "../pages/Categorie/Certificate/CertificateLayout";
import CertificatePage from "../pages/Categorie/Certificate/Certificate";
import CertificateForm from "../pages/Categorie/Certificate/CertificateForm";

import OrganizationLayout from "../pages/Categorie/Organization/OrganizationLayout";
import OrganizationPage from "../pages/Categorie/Organization/Organization";
import OrganizationForm from "../pages/Categorie/Organization/OrganizationForm";

import BusinessCategoryLayout from "../pages/Categorie/BusinessCategory/BusinessCategoryLayout";
import BusinessCategoryPage from "../pages/Categorie/BusinessCategory/BusinessCategory";
import BusinessCategoryForm from "../pages/Categorie/BusinessCategory/BusinessCategoryForm";

const breadcrumbs = [
  { label: "Cài đặt", to: "/settings/categories" },
  { label: "Danh mục", to: "/settings/categories" },
];

const categoryPath = "/settings/categories";

const certificatePath = `${categoryPath}/certificates`;
const organizationPath = `${categoryPath}/organizations`;
const businessCategoryPath = `${categoryPath}/enterprises`;

const certificateBreadcrumbs = [
  ...breadcrumbs,
  { label: "Chứng chỉ", to: certificatePath },
];

const organizationBreadcrumbs = [
  ...breadcrumbs,
  { label: "Tổ chức", to: organizationPath },
];

const businessCategoryBreadcrumbs = [
  ...breadcrumbs,
  { label: "Doanh nghiệp", to: businessCategoryPath },
];

export const categoryRoutes: RouteObject[] = [
  {
    path: "settings/categories",
    element: <Categorie />,
    handle: {
      breadcrumbs,
    },
    children: [
      // Danh muc nganh
      {
        index: true,
        element: <CategoryList kind="industry" />,
        handle: {
          breadcrumbs: [...breadcrumbs, { label: "Ngành" }],
        },
      },
      {
        path: "new",
        element: <CategoryPage kind="industry" mode="create" />,
        handle: {
          breadcrumbs: [
            ...breadcrumbs,
            { label: "Ngành", to: categoryPath },
            { label: "Thêm mới" },
          ],
        },
      },
      {
        path: ":industryId/edit",
        element: <CategoryPage kind="industry" mode="edit" />,
        handle: {
          breadcrumbs: [
            ...breadcrumbs,
            { label: "Ngành", to: categoryPath },
            { label: "Chỉnh sửa" },
          ],
        },
      },
      {
        path: ":industryId",
        element: <CategoryPage kind="industry" mode="view" />,
        handle: {
          breadcrumbs: [
            ...breadcrumbs,
            { label: "Ngành", to: categoryPath },
            { label: "Chi tiết" },
          ],
        },
      },

      // Danh muc linh vuc
      {
        path: "fields",
        element: <FieldList />,
        handle: {
          breadcrumbs: [...breadcrumbs, { label: "Lĩnh vực" }],
        },
      },
      {
        path: "fields/new",
        element: <FieldPage mode="create" />,
        handle: {
          breadcrumbs: [
            ...breadcrumbs,
            { label: "Lĩnh vực", to: `${categoryPath}/fields` },
            { label: "Thêm mới" },
          ],
        },
      },
      {
        path: "fields/:fieldId/edit",
        element: <FieldPage mode="edit" />,
        handle: {
          breadcrumbs: [
            ...breadcrumbs,
            { label: "Lĩnh vực", to: `${categoryPath}/fields` },
            { label: "Chỉnh sửa" },
          ],
        },
      },
      {
        path: "fields/:fieldId",
        element: <FieldPage mode="view" />,
        handle: {
          breadcrumbs: [
            ...breadcrumbs,
            { label: "Lĩnh vực", to: `${categoryPath}/fields` },
            { label: "Chi tiết" },
          ],
        },
      },

      // Danh muc thi truong va khach hang muc tieu
      ...(["market", "targetCustomer"] as const).flatMap((kind): RouteObject[] => {
        const { path, param, label } = simpleCategoryConfig[kind];
        const segment = path.split("/").pop() ?? "";
        const categoryBreadcrumbs = [
          ...breadcrumbs,
          {
            label:
              categorieTabs.find((tab) => tab.path === path)?.label ?? label,
            to: path,
          },
        ];

        return [
          {
            path: `${segment}/new`,
            element: <CategoryPage kind={kind} mode="create" />,
            handle: {
              breadcrumbs: [
                ...categoryBreadcrumbs,
                { label: "Thêm mới" },
              ],
            },
          },
          {
            path: `${segment}/:${param}/edit`,
            element: <CategoryPage kind={kind} mode="edit" />,
            handle: {
              breadcrumbs: [
                ...categoryBreadcrumbs,
                { label: "Chỉnh sửa" },
              ],
            },
          },
          {
            path: `${segment}/:${param}`,
            element: <CategoryPage kind={kind} mode="view" />,
            handle: {
              breadcrumbs: [
                ...categoryBreadcrumbs,
                { label: "Chi tiết" },
              ],
            },
          },
          {
            path: segment,
            element: <CategoryList key={kind} kind={kind} />,
            handle: {
              breadcrumbs: categoryBreadcrumbs,
            },
          },
        ];
      }),

      // Danh muc chung chi
      {
        path: "certificates",
        element: <CertificateLayout />,
        handle: {
          breadcrumbs: certificateBreadcrumbs,
        },
        children: [
          {
            index: true,
            element: <CertificatePage />,
          },
          {
            path: "create",
            element: <CertificateForm mode="create" />,
            handle: {
              breadcrumbs: [
                ...certificateBreadcrumbs,
                { label: "Thêm mới" },
              ],
            },
          },
          {
            path: ":certificateId/edit",
            element: <CertificateForm mode="edit" />,
            handle: {
              breadcrumbs: [
                ...certificateBreadcrumbs,
                { label: "Chỉnh sửa" },
              ],
            },
          },
          {
            path: ":certificateId",
            element: <CertificateForm mode="detail" />,
            handle: {
              breadcrumbs: [
                ...certificateBreadcrumbs,
                { label: "Chi tiết" },
              ],
            },
          },
        ],
      },

      // Danh muc to chuc
      {
        path: "organizations",
        element: <OrganizationLayout />,
        handle: {
          breadcrumbs: organizationBreadcrumbs,
        },
        children: [
          {
            index: true,
            element: <OrganizationPage />,
          },
          {
            path: "create",
            element: <OrganizationForm mode="create" />,
            handle: {
              breadcrumbs: [
                ...organizationBreadcrumbs,
                { label: "Thêm mới" },
              ],
            },
          },
          {
            path: ":organizationId/edit",
            element: <OrganizationForm mode="edit" />,
            handle: {
              breadcrumbs: [
                ...organizationBreadcrumbs,
                { label: "Chỉnh sửa" },
              ],
            },
          },
          {
            path: ":organizationId",
            element: <OrganizationForm mode="detail" />,
            handle: {
              breadcrumbs: [
                ...organizationBreadcrumbs,
                { label: "Chi tiết" },
              ],
            },
          },
        ],
      },

      // Danh muc doanh nghiep
      {
        path: "enterprises",
        element: <BusinessCategoryLayout />,
        handle: {
          breadcrumbs: businessCategoryBreadcrumbs,
        },
        children: [
          {
            index: true,
            element: <BusinessCategoryPage />,
          },
          {
            path: "create",
            element: <BusinessCategoryForm mode="create" />,
            handle: {
              breadcrumbs: [
                ...businessCategoryBreadcrumbs,
                { label: "Thêm mới" },
              ],
            },
          },
          {
            path: ":businessCategoryId/edit",
            element: <BusinessCategoryForm mode="edit" />,
            handle: {
              breadcrumbs: [
                ...businessCategoryBreadcrumbs,
                { label: "Chỉnh sửa" },
              ],
            },
          },
          {
            path: ":businessCategoryId",
            element: <BusinessCategoryForm mode="detail" />,
            handle: {
              breadcrumbs: [
                ...businessCategoryBreadcrumbs,
                { label: "Chi tiết" },
              ],
            },
          },
        ],
      },
    ],
  },
];
