import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Oops.module.css";
import BG_404 from "../../assets/images/BG_404.png";
import logoHca from "../../assets/images/LogoHca.png";
import illustration404 from "../../assets/images/object_404.png";
import Button from "../../components/Button/Button";

const Oops: React.FC = () => {
  const navigate = useNavigate();

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  return (
    <main className={styles["oops-page"]}>
      <img
        className={styles["oops-background"]}
        src={BG_404}
        alt=""
        aria-hidden="true"
      />

      <header className={styles["oops-header"]}>
        <img
          className={styles["oops-logo"]}
          src={logoHca}
          alt="Hội Tin học TP.HCM (HCA)"
        />
      </header>

      <section className={styles["oops-content"]}>
        <img
          className={styles["oops-illustration"]}
          src={illustration404}
          alt="404 - Page not found"
        />

        <h1 className={styles["oops-title"]}>OOPS! PAGE NOT FOUND</h1>

        <p className={styles["oops-description"]}>
          Sorry, we couldn’t find the page you are looking for
        </p>

        <Button
          text="Go back"
          onClick={handleGoBack}
          className={styles["oops-back-button"]}
          hover
        />
      </section>

      <footer className={styles["oops-footer"]}>
        Copyright © 2020 Alta Software
      </footer>
    </main>
  );
};

export default Oops;
