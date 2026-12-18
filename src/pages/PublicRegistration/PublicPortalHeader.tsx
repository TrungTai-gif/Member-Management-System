import React from "react";
import { Link } from "react-router-dom";
import logoHca from "../../assets/images/LogoHca.png";
import styles from "./PublicRegistration.module.css";

type PublicPortalHeaderProps = {
  activeTab: "register" | "status";
};

const PublicPortalHeader: React.FC<PublicPortalHeaderProps> = ({
  activeTab,
}) => {
  return (
    <header className={styles.heroHeader}>
      <div className={styles.heroBrand}>
        <div className={styles.logoFrame}>
          <img
            src={logoHca}
            alt="Hội Tin học TP.HCM (HCA)"
            className={styles.logo}
          />
        </div>
        <div className={styles.heroText}>
          <h1 className={styles.heroTitle}>
            Gia nhập Hội Tin học TP.HCM (HCA)
          </h1>
          <p className={styles.heroSubtitle}>
            Cổng đăng ký hội viên doanh nghiệp, cá nhân &amp; tra cứu tiến độ hồ
            sơ
          </p>
        </div>
      </div>

      <nav className={styles.heroSwitcher} aria-label="Chuyển trang công khai">
        <Link
          to="/register"
          className={`${styles.heroTab} ${
            activeTab === "register" ? styles.heroTabActive : ""
          }`}
        >
          Đăng ký mới
        </Link>
        <Link
          to="/register/status"
          className={`${styles.heroTab} ${
            activeTab === "status" ? styles.heroTabActive : ""
          }`}
        >
          Tra cứu hồ sơ
        </Link>
      </nav>
    </header>
  );
};

export default PublicPortalHeader;
