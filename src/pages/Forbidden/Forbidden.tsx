import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Forbidden.module.css";
import Button from "../../components/Button/Button";

// Giao diện thông báo người dùng không có quyền truy cập trang yêu cầu.
const Forbidden: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.iconBadge} aria-hidden="true">
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <h1 className={styles.code}>403</h1>
        <h2 className={styles.title}>Truy cập bị từ chối</h2>
        <p className={styles.message}>
          Bạn không có quyền truy cập vào chức năng hoặc trang này. Vui lòng liên
          hệ quản trị viên để được cấp quyền.
        </p>
        <Button
          text="Về trang chủ"
          onClick={() => navigate("/")}
          className={styles.homeButton}
          hover
        />
      </div>
    </div>
  );
};

export default Forbidden;
