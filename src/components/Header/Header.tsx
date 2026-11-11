import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Header.module.css";
import Breadcrumb from "../Breadcrumb/Breadcrumb";
import Avt from "../../assets/images/noAvatar.jpg";
import UserProfile from "../UserProfile/UserProfile";

interface HeaderProps {
  user?: any;
  onToggleSidebar?: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onToggleSidebar }) => {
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
    <header className={styles.header}>
      <div className={styles["header-left"]}>
        <button
          type="button"
          className={styles["hamburger-btn"]}
          onClick={onToggleSidebar}
          aria-label="Mở menu điều hướng"
        >
          <span className={styles["hamburger-line"]} />
          <span className={styles["hamburger-line"]} />
          <span className={styles["hamburger-line"]} />
        </button>
        <Breadcrumb className={styles.breadcrumb} />
      </div>
      <UserProfile user={userData} onProfileClick={handleProfileClick} />
    </header>
  );
};

export default Header;
