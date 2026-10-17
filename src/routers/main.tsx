import { createBrowserRouter } from "react-router-dom";

import LoginScreen from "../layouts/LoginScreen/LoginScreen";
import MainScreen from "../layouts/MainScreen/MainScreen";

import Home from "../pages/Home/Home";
import Member from "../pages/Member/Member";
import Calendar from "../pages/Calendar/Calendar";
import MembershipFee from "../pages/MembershipFee/MembershipFee";
import Sponsor from "../pages/Sponsor/Sponsor";
import Notification from "../pages/Notification/Notification";
import Activity from "../pages/Activity/Activity";
import MembershipLevel from "../pages/MembershipLevel/MembershipLevel";
import User from "../pages/User/User";
import Categorie from "../pages/Categorie/Categorie";
import Club from "../pages/Club/Club";
import ForgotPassword from "../pages/ForgotPassword/ForgotPassword";

const requireAuth = () => {
  const token = localStorage.getItem("token");

  if (!token) {
    return window.location.assign("/login");
  }

  return null;
};

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginScreen />,
  },
  {
    path: "/forgot-password",
    element: <ForgotPassword />,
  },

  {
    path: "/",
    element: <MainScreen />,
    // loader: requireAuth,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "clubs",
        element: <Club />,
      },
      {
        path: "customers",
        element: <Member />,
      },
      {
        path: "activities",
        element: <Activity />,
      },
      {
        path: "membership-fees",
        element: <MembershipFee />,
      },
      {
        path: "sponsors",
        element: <Sponsor />,
      },
      {
        path: "notifications",
        element: <Notification />,
      },
      {
        path: "calendar",
        element: <Calendar />,
      },
      {
        path: "settings/membership-levels",
        element: <MembershipLevel />,
      },
      {
        path: "settings/users",
        element: <User />,
      },
      {
        path: "settings/categories",
        element: <Categorie />,
      },
    ],
  },
]);
