import React from "react";
import { useNavigate } from "react-router-dom";
import "./Oops.css";
import BG_404 from "../../assets/images/BG_404.png";
import logo from "../../assets/images/Logo.svg";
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
    <main className="oops-page">
      <img className="oops-background" src={BG_404} alt="" aria-hidden="true" />

      <header className="oops-header">
        <img className="oops-logo" src={logo} alt="Alta Software" />
      </header>

      <section className="oops-content">
        <img
          className="oops-illustration"
          src={illustration404}
          alt="404 - Page not found"
        />

        <h1 className="oops-title">OOPS! PAGE NOT FOUND</h1>

        <p className="oops-description">
          Sorry, we couldn’t find the page you are looking for
        </p>

        <Button
          text="Go back"
          onClick={handleGoBack}
          className="oops-back-button"
          hover
        />
      </section>

      <footer className="oops-footer">Copyright © 2020 Alta Software</footer>
    </main>
  );
};

export default Oops;
