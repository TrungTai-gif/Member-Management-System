import { createBrowserRouter } from "react-router-dom";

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
import Forbidden from "../pages/Forbidden/Forbidden";
import ProtectedRoute from "../components/Guard/ProtectedRoute";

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
]);
