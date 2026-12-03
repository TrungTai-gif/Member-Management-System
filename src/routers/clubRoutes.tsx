import { Navigate, type RouteObject } from "react-router-dom";
import Club from "../pages/Club/Club";
import ClubForm from "../pages/Club/ClubForm";
import Members from "../pages/Club/Members/Members";
import MemberPicker from "../pages/Club/Members/MemberPicker";
import MemberDetail from "../pages/Club/Members/MemberDetail";
import ProtectedRoute from "../components/Guard/ProtectedRoute";

export const clubRoutes: RouteObject[] = [
  {
    path: "clubs",
    element: <ProtectedRoute permision="2.1"><Club /></ProtectedRoute>,
    handle: { breadcrumbs: [{ label: "Câu lạc bộ" }] },
  },
  {
    path: "clubs/new",
    element: <ProtectedRoute allPermisions={["2.1", "2.5"]}><ClubForm mode="create" /></ProtectedRoute>,
    handle: { breadcrumbs: [{ label: "Câu lạc bộ", to: "/clubs" }, { label: "Thêm mới" }] },
  },
  {
    path: "clubs/:clubId",
    element: <ProtectedRoute permision="2.1"><ClubForm mode="view" /></ProtectedRoute>,
    handle: { breadcrumbs: [{ label: "Câu lạc bộ", to: "/clubs" }, { label: "Chi tiết câu lạc bộ" }] },
  },
  {
    path: "clubs/:clubId/members",
    element: <ProtectedRoute allPermisions={["2.1", "2.4"]}><Navigate to="enterprise" replace /></ProtectedRoute>,
  },
  {
    path: "clubs/:clubId/members/enterprise",
    element: <ProtectedRoute allPermisions={["2.1", "2.4"]}><Members key="enterprise" kind="enterprise" /></ProtectedRoute>,
    handle: { breadcrumbs: [{ label: "Câu lạc bộ", to: "/clubs" }, { label: "Danh sách thành viên" }] },
  },
  {
    path: "clubs/:clubId/members/individual",
    element: <ProtectedRoute allPermisions={["2.1", "2.4"]}><Members key="individual" kind="individual" /></ProtectedRoute>,
    handle: { breadcrumbs: [{ label: "Câu lạc bộ", to: "/clubs" }, { label: "Danh sách thành viên" }] },
  },
  {
    path: "clubs/:clubId/members/partner",
    element: <ProtectedRoute allPermisions={["2.1", "2.4"]}><Members key="partner" kind="partner" /></ProtectedRoute>,
    handle: { breadcrumbs: [{ label: "Câu lạc bộ", to: "/clubs" }, { label: "Danh sách thành viên" }] },
  },
  {
    path: "clubs/:clubId/members/enterprise/new",
    element: <ProtectedRoute allPermisions={["2.1", "2.4"]}><MemberPicker kind="enterprise" /></ProtectedRoute>,
    handle: { breadcrumbs: [
      { label: "Câu lạc bộ", to: "/clubs" },
      { label: "Danh sách thành viên", to: "/clubs/:clubId/members/enterprise" },
      { label: "Thêm thành viên" },
    ] },
  },
  {
    path: "clubs/:clubId/members/individual/new",
    element: <ProtectedRoute allPermisions={["2.1", "2.4"]}><MemberPicker kind="individual" /></ProtectedRoute>,
    handle: { breadcrumbs: [
      { label: "Câu lạc bộ", to: "/clubs" },
      { label: "Danh sách thành viên", to: "/clubs/:clubId/members/enterprise" },
      { label: "Thêm thành viên" },
    ] },
  },
  {
    path: "clubs/:clubId/members/partner/new",
    element: <ProtectedRoute allPermisions={["2.1", "2.4"]}><MemberPicker kind="partner" /></ProtectedRoute>,
    handle: { breadcrumbs: [
      { label: "Câu lạc bộ", to: "/clubs" },
      { label: "Danh sách thành viên", to: "/clubs/:clubId/members/enterprise" },
      { label: "Thêm thành viên" },
    ] },
  },
  {
    path: "clubs/:clubId/members/enterprise/:id",
    element: <ProtectedRoute allPermisions={["2.1", "2.4"]}><MemberDetail kind="enterprise" /></ProtectedRoute>,
    handle: { breadcrumbs: [
      { label: "Câu lạc bộ", to: "/clubs" },
      { label: "Danh sách thành viên", to: "/clubs/:clubId/members/enterprise" },
      { label: "Chi tiết" },
    ] },
  },
  {
    path: "clubs/:clubId/members/individual/:id",
    element: <ProtectedRoute allPermisions={["2.1", "2.4"]}><MemberDetail kind="individual" /></ProtectedRoute>,
    handle: { breadcrumbs: [
      { label: "Câu lạc bộ", to: "/clubs" },
      { label: "Danh sách thành viên", to: "/clubs/:clubId/members/enterprise" },
      { label: "Chi tiết" },
    ] },
  },
  {
    path: "clubs/:clubId/members/partner/:id",
    element: <ProtectedRoute allPermisions={["2.1", "2.4"]}><MemberDetail kind="partner" /></ProtectedRoute>,
    handle: { breadcrumbs: [
      { label: "Câu lạc bộ", to: "/clubs" },
      { label: "Danh sách thành viên", to: "/clubs/:clubId/members/enterprise" },
      { label: "Chi tiết" },
    ] },
  },
];
