import { createBrowserRouter } from "react-router-dom";

import LoginScreen from "../layouts/LoginScreen/LoginScreen";
import MainScreen from "../layouts/MainScreen/MainScreen";
import Home from "../pages/Home/Home";
import Member from "../pages/CustomerLayout/Member/Member";
import Calendar from "../pages/Calendar/Calendar";
import MembershipFee from "../pages/MembershipFee/MembershipFee";
import Sponsor from "../pages/Sponsor/Sponsor";
import Notification from "../pages/Notification/Notification";
import Activity from "../pages/Activity/Activity";
import MembershipLevel from "../pages/MembershipLevel/MembershipLevel";
import User from "../pages/User/User";
import Categorie from "../pages/Categorie/Categorie";
import Club from "../pages/Club/Club";

import Profile from "../pages/Profile/Profile";

import EnterpriseCreate from "../pages/Enterprise/EnterpriseCreate";
import EnterpriseDetail from "../pages/Enterprise/EnterpriseDetail";
import EnterpriseEdit from "../pages/Enterprise/EnterpriseEdit";
import IndividualCreate from "../pages/Individual/IndividualCreate";
import CommitteeMemberDetail from "../pages/CommitteeMemberDetail/CommitteeMemberDetail";
import CreateCommitteeMember from "../pages/CreateCommitteeMember/CreateCommitteeMember";
import EditCommitteeMember from "../pages/EditCommitteeMember/EditCommitteeMember";
import CommitteeMemberSponsorHistory from "../pages/CommitteeMemberSponsorHistory/CommitteeMemberSponsorHistory";
import ForgotPassword from "../pages/ForgotPassword/ForgotPassword";
import Oops from "../pages/Oops/Oops";
import CustomerLayout from "../pages/CustomerLayout/CustomerLayout";
import BusinessCustomer from "../pages/CustomerLayout/BusinessCustomer/BusinessCustomer";
import IndividualCustomer from "../pages/CustomerLayout/IndividualCustomer/IndividualCustomer";
import Partner from "../pages/CustomerLayout/Partner/Partner";
import CommitteeDetail from "../pages/CommitteeDetail/CommitteeDetail";
import PartnerCreate from "../pages/PartnerCreate/PartnerCreate";
import PartnerCreateIndividual from "../pages/PartnerCreateIndividual/PartnerCreateIndividual";
import MemberCommitteeDonationHistory from "../pages/MemberCommitteeDonationHistory/MemberCommitteeDonationHistory";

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
        element: <CustomerLayout />,
        children: [
          {
            index: true,
            element: <Member />,
          },
          {
            path: "business",
            element: <BusinessCustomer />,
          },
          {
            path: "individual",
            element: <IndividualCustomer />,
          },
          {
            path: "partners",
            element: <Partner />,
          },
        ],
      },
      {
        path: "customers/individual/:id",
        element: <CommitteeDetail />,
      },
      {
        path: "customers/committee-members/create",
        element: <CreateCommitteeMember />,
      },
      {
        path: "customers/committee-members/:id/sponsor-history",
        element: <CommitteeMemberSponsorHistory />,
      },
      {
        path: "customers/committee-members/:id/edit",
        element: <EditCommitteeMember />,
      },
      {
        path: "customers/committee-members/:id",
        element: <CommitteeMemberDetail />,
      },
      {
        path: "customers/partners/create",
        element: <PartnerCreate />,
      },
      {
        path: "customers/partners/create-individual",
        element: <PartnerCreateIndividual />,
      },
      {
        path: "customers/partners/:id/sponsor-history",
        element: <MemberCommitteeDonationHistory />,
      },

      { path: "customers/enterprise/new", element: <EnterpriseCreate /> },
      { path: "customers/enterprise/:id", element: <EnterpriseDetail /> },
      { path: "customers/enterprise/:id/edit", element: <EnterpriseEdit /> },
      { path: "customers/individual/new", element: <IndividualCreate /> },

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

  {
    path: "/profile",
    element: <Profile />,
  },
  {
    path: "*",
    element: <Oops />,
  },
]);
