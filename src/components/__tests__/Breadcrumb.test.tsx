import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Outlet, RouterProvider, type RouteObject, useLocation } from "react-router-dom";
import Breadcrumb from "../Breadcrumb/Breadcrumb";

// Preserve the real data-router matches, params, handles and navigation in Jest 27.
jest.mock("react-router-dom", () => jest.requireActual("react-router"));

type Crumb = { label: string; to?: string };

function Shell() {
  const location = useLocation();
  return <><Breadcrumb className="header-crumbs" /><Outlet /><output aria-label="Location">{location.pathname + location.search + location.hash}</output></>;
}

// Each fixture still renders a page outlet, while keeping real router matching and handles.
function withElements(routes: RouteObject[]): RouteObject[] {
  return routes.map((route) => route.children
    ? { ...route, element: <Outlet />, children: withElements(route.children) }
    : { ...route, element: <Outlet /> });
}

function renderBreadcrumb(entry: string, children: RouteObject[] = [{ path: "*" }], breadcrumbs?: Crumb[]) {
  const router = createMemoryRouter([{ path: "/", element: <Shell />, handle: breadcrumbs === undefined ? undefined : { breadcrumbs }, children: withElements(children) }], { initialEntries: [entry] });
  return { ...render(<RouterProvider router={router} />), router };
}

// These handle shapes mirror clubRoutes, without importing pages/services or issuing requests.
const clubRoutes: RouteObject[] = [
  { path: "clubs", handle: { breadcrumbs: [{ label: "Câu lạc bộ" }] } },
  { path: "clubs/:clubId/members/enterprise", handle: { breadcrumbs: [{ label: "Câu lạc bộ", to: "/clubs" }, { label: "Danh sách thành viên" }] } },
  { path: "clubs/:clubId/members/enterprise/:id", handle: { breadcrumbs: [
    { label: "Câu lạc bộ", to: "/clubs" },
    { label: "Danh sách thành viên", to: "/clubs/:clubId/members/enterprise" },
    { label: "Chi tiết" },
  ] } },
];

test("fallback maps real customer/partner segments and keeps the final item as text", () => {
  renderBreadcrumb("/customers/partners?page=3#list");
  expect(screen.getByRole("link", { name: "Khách hàng và đối tác" })).toHaveAttribute("href", "/customers");
  expect(screen.getByText("Đối tác")).toHaveClass("breadcrumb-current");
  expect(screen.queryByRole("link", { name: "Đối tác" })).not.toBeInTheDocument();
  expect(screen.getAllByAltText("chevron-right")).toHaveLength(1);
  // eslint-disable-next-line testing-library/no-node-access -- className is forwarded to the breadcrumb wrapper, which has no role.
  expect(screen.getByText("Đối tác").closest(".breadcrumb")).toHaveClass("header-crumbs");
});

test("unmapped fallback segments retain their labels and cumulative ancestor paths", () => {
  renderBreadcrumb("/settings/users/roles");
  expect(screen.getByRole("link", { name: "settings" })).toHaveAttribute("href", "/settings");
  expect(screen.getByRole("link", { name: "users" })).toHaveAttribute("href", "/settings/users");
  expect(screen.getByText("roles")).toHaveClass("breadcrumb-current");
  expect(screen.getAllByAltText("chevron-right")).toHaveLength(2);
});

test("root path has no invented fallback crumb or separator", () => {
  const { container } = renderBreadcrumb("/");
  // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access -- An empty unlabelled wrapper cannot be queried through text or role.
  expect(container.querySelector(".breadcrumb")).toBeEmptyDOMElement();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.queryByAltText("chevron-right")).not.toBeInTheDocument();
});

test("a configured single-item breadcrumb stays current even when it supplies a to path", () => {
  renderBreadcrumb("/notifications", [{ path: "notifications", handle: { breadcrumbs: [{ label: "Thông báo", to: "/notifications" }] } }]);
  expect(screen.getByText("Thông báo")).toHaveClass("breadcrumb-current");
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.queryByAltText("chevron-right")).not.toBeInTheDocument();
});

test("the deepest matched handle overrides an ancestor handle instead of concatenating both", () => {
  renderBreadcrumb("/customers/individual", [{ path: "customers", handle: { breadcrumbs: [{ label: "Parent breadcrumb" }] }, children: [
    { path: "individual", handle: { breadcrumbs: [{ label: "Khách hàng và đối tác", to: "/customers" }, { label: "Khách hàng cá nhân" }] } },
  ] }], [{ label: "Root breadcrumb" }]);
  expect(screen.queryByText("Root breadcrumb")).not.toBeInTheDocument();
  expect(screen.queryByText("Parent breadcrumb")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Khách hàng và đối tác" })).toHaveAttribute("href", "/customers");
  expect(screen.getByText("Khách hàng cá nhân")).toHaveClass("breadcrumb-current");
});

test("a child without its own breadcrumbs inherits the nearest configured ancestor", () => {
  renderBreadcrumb("/customers/partners", [{ path: "customers", handle: { breadcrumbs: [{ label: "Customers inherited" }] }, children: [{ path: "partners" }] }], [{ label: "Root breadcrumb" }]);
  expect(screen.getByText("Customers inherited")).toHaveClass("breadcrumb-current");
  expect(screen.queryByText("Root breadcrumb")).not.toBeInTheDocument();
  expect(screen.queryByText("Đối tác")).not.toBeInTheDocument();
});

test("dynamic club-member links resolve clubId from real matches without confusing the member id", () => {
  renderBreadcrumb("/clubs/CLB0001/members/enterprise/M001", clubRoutes);
  expect(screen.getByRole("link", { name: "Câu lạc bộ" })).toHaveAttribute("href", "/clubs");
  expect(screen.getByRole("link", { name: "Danh sách thành viên" })).toHaveAttribute("href", "/clubs/CLB0001/members/enterprise");
  expect(screen.getByText("Chi tiết")).toHaveClass("breadcrumb-current");
  expect(screen.getAllByAltText("chevron-right")).toHaveLength(2);
});

test("nested activity routes resolve the ancestor id into the detail link", () => {
  renderBreadcrumb("/activities/42/participants", [{ path: "activities/:id", children: [{ path: "participants", handle: { breadcrumbs: [
    { label: "Hoạt động", to: "/activities" },
    { label: "Chi tiết hoạt động", to: "/activities/:id" },
    { label: "Danh sách Khách hàng" },
  ] } }] }]);
  expect(screen.getByRole("link", { name: "Chi tiết hoạt động" })).toHaveAttribute("href", "/activities/42");
  expect(screen.getByText("Danh sách Khách hàng")).toHaveClass("breadcrumb-current");
});

test("a configured link with missing required params becomes a label instead of a broken URL", () => {
  renderBreadcrumb("/clubs", [{ path: "clubs", handle: { breadcrumbs: [{ label: "Missing club", to: "/clubs/:clubId" }, { label: "List" }] } }]);
  expect(screen.getByText("Missing club")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Missing club" })).not.toBeInTheDocument();
  expect(screen.getByText("List")).toHaveClass("breadcrumb-current");
});

test("an explicitly empty breadcrumb handle suppresses fallback and ancestor crumbs", () => {
  const { container } = renderBreadcrumb("/clubs", [{ path: "clubs", handle: { breadcrumbs: [] } }], [{ label: "Root breadcrumb" }]);
  // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access -- An empty unlabelled wrapper cannot be queried through text or role.
  expect(container.querySelector(".breadcrumb")).toBeEmptyDOMElement();
  expect(screen.queryByText("Root breadcrumb")).not.toBeInTheDocument();
  expect(screen.queryByText("clubs")).not.toBeInTheDocument();
});

test("clicking a breadcrumb navigates the real data router and updates current-page crumbs", async () => {
  const { router } = renderBreadcrumb("/clubs/CLB0001/members/enterprise/M001", clubRoutes);
  userEvent.click(screen.getByRole("link", { name: "Danh sách thành viên" }));
  await waitFor(() => expect(router.state.location.pathname).toBe("/clubs/CLB0001/members/enterprise"));
  expect(screen.getByText("Danh sách thành viên")).toHaveClass("breadcrumb-current");
  expect(screen.queryByRole("link", { name: "Danh sách thành viên" })).not.toBeInTheDocument();
  expect(screen.queryByText("Chi tiết")).not.toBeInTheDocument();
});

test("keyboard Enter activates breadcrumb links", async () => {
  const { router } = renderBreadcrumb("/clubs/CLB0001/members/enterprise/M001", clubRoutes);
  userEvent.tab();
  expect(screen.getByRole("link", { name: "Câu lạc bộ" })).toHaveFocus();
  userEvent.keyboard("{Enter}");
  await waitFor(() => expect(router.state.location.pathname).toBe("/clubs"));
  expect(screen.getByText("Câu lạc bộ")).toHaveClass("breadcrumb-current");
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

test("navigation to another club refreshes dynamic parameters on the mounted breadcrumb", async () => {
  const { router } = renderBreadcrumb("/clubs/CLB0001/members/enterprise/M001", clubRoutes);
  await act(async () => { await router.navigate("/clubs/CLB0002/members/enterprise/M002?tab=profile#top"); });
  expect(screen.getByRole("link", { name: "Danh sách thành viên" })).toHaveAttribute("href", "/clubs/CLB0002/members/enterprise");
  expect(screen.getByLabelText("Location")).toHaveTextContent("/clubs/CLB0002/members/enterprise/M002?tab=profile#top");
  await act(async () => { await router.navigate(-1); });
  expect(screen.getByRole("link", { name: "Danh sách thành viên" })).toHaveAttribute("href", "/clubs/CLB0001/members/enterprise");
});
