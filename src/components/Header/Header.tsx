import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Header.module.css";
import Breadcrumb from "../Breadcrumb/Breadcrumb";
import Avt from "../../assets/images/noAvatar.jpg";
import UserProfile from "../UserProfile/UserProfile";

const Header = (user : any) => {
  const navigate = useNavigate();
  const userData = {
    name: "Tài",
    role: "Admin",
    avatar: Avt,
  };

  const handleProfileClick = () => {
    navigate("/profile");
  };

  return (
    <div className={styles.header}>
      <Breadcrumb className={styles.breadcrumb} />
      <UserProfile user={userData} onProfileClick={handleProfileClick} />
    </div>
  );
};

export default Header;
