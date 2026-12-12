import {
  createBrowserRouter,
  Outlet,
  ScrollRestoration,
  type RouteObject,
} from "react-router-dom";

import LoginScreen from "../layouts/LoginScreen/LoginScreen";
import MainScreen from "../layouts/MainScreen/MainScreen";

import ForgotPassword from "../pages/ForgotPassword/ForgotPassword";
import PublicRegistrationPage from "../pages/PublicRegistration/PublicRegistrationPage";
import RegistrationStatusPage from "../pages/PublicRegistration/RegistrationStatusPage";
import Profile from "../pages/Profile/Profile";
import Oops from "../pages/Oops/Oops";

import { homeRoutes } from "./homeRoutes";
import { clubRoutes } from "./clubRoutes";
import { customerPartnerRoutes } from "./customerPartnerRoutes";
import { activityRoutes } from "./activityRoutes";
import { membershipFeeRoutes } from "./membershipFeeRoutes";
import { sponsorRoutes } from "./sponsorRoutes";
import { notificationRoutes } from "./notificationRoutes";
import { calendarRoutes } from "./calendarRoutes";
import { levelRoutes } from "./levelRoutes";
import { userRoutes } from "./userRoutes";
import { categoryRoutes } from "./categoryRoutes";
import { contactRoutes } from "./contactRoutes";
import Forbidden from "../pages/Forbidden/Forbidden";
import ProtectedRoute from "../components/Guard/ProtectedRoute";

// Khung gốc giữ nguyên trạng thái khi dùng nút Back và tự cuộn đầu trang khi điều hướng sang màn hình mới.
const RootLayout = () => (
  <>
    <ScrollRestoration getKey={(location) => location.pathname} />
    <Outlet />
  </>
);

export const appRoutes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      {
        path: "/login",
        element: <LoginScreen />,
      },
      {
        path: "/forgot-password",
        element: <ForgotPassword />,
      },
      {
        path: "/register",
        element: <PublicRegistrationPage />,
      },
      {
        path: "/register/status",
        element: <RegistrationStatusPage />,
      },
      {
        path: "/register/status/:registrationCode",
        element: <RegistrationStatusPage />,
      },
      {
        path: "/",
        element: (
          <ProtectedRoute>
            <MainScreen />
          </ProtectedRoute>
        ),
        errorElement: <Oops />,
        children: [
          ...homeRoutes,
          {
            path: "/profile",
            element: <Profile />,
            errorElement: <Oops />,
            handle: {
              breadcrumbs: [
                { label: "Trang chủ", to: "/" },
                { label: "Thông tin cơ bản" },
              ],
            },
          },
          {
            path: "/403",
            element: <Forbidden />,
          },
          ...clubRoutes,
          ...customerPartnerRoutes,
          ...activityRoutes,
          ...membershipFeeRoutes,
          ...sponsorRoutes,
          ...notificationRoutes,
          ...calendarRoutes,
          ...levelRoutes,
          ...userRoutes,
          ...categoryRoutes,
          ...contactRoutes,
        ],
      },
      {
        path: "*",
        element: <Oops />,
      },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);
