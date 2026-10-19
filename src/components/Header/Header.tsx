import React from "react";
import "./Header.css";
import Breadcrumb from "../Breadcrumb/Breadcrumb";
import Avt from "../../assets/images/noAvatar.jpg";
import UserProfile from "../UserProfile/UserProfile";

const Header = () => {
  const userData = {
    name: "Tài",
    role: "Admin",
    avatar: Avt,
  };
  //Lấy từ localStorage
  return (
    <div className="header">
      <Breadcrumb className="breadcrumb" />
      <UserProfile user={userData} />
    </div>
  );
};

export default Header;
