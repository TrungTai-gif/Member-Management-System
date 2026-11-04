import { createBrowserRouter, redirect } from "react-router-dom";

import LoginScreen from "../layouts/LoginScreen/LoginScreen";
import MainScreen from "../layouts/MainScreen/MainScreen";

import ForgotPassword from "../pages/ForgotPassword/ForgotPassword";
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
import authApi from "../services/apiAuth";

const requireAuth = async () => {
  // const res = await authApi();
  // if (!res) {
  //   throw redirect("/login");
  // }
  return null;
};
const guestOnly = async () => {
  // const res = await authApi();
  // if (res) {
  //   throw redirect("/");
  // }
  return null;
};

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginScreen />,
    loader: guestOnly,
  },
  {
    path: "/forgot-password",
    element: <ForgotPassword />,
  },
  {
    path: "/",
    element: <MainScreen />,
    loader: requireAuth,
    errorElement: <Oops />,
    children: [
      ...homeRoutes,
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
    path: "/profile",
    element: <Profile />,
    loader: requireAuth,
    errorElement: <Oops />,
    handle: {
      breadcrumbs: [
        { label: "Trang chủ", to: "/" },
        { label: "Thông tin cơ bản" },
      ],
    },
  },
  {
    path: "*",
    element: <Oops />,
  },
]);
