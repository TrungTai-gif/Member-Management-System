import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Forbidden.module.css";
import Button from "../../components/Button/Button";

// Giao diện thông báo người dùng không có quyền truy cập trang yêu cầu.
const Forbidden: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className={styles.container}>
      <h1 className={styles.code}>403</h1>
      <h2 className={styles.title}>Truy cập bị từ chối</h2>
      <p className={styles.message}>
        Bạn không có quyền truy cập vào chức năng hoặc trang này. Vui lòng liên
        hệ quản trị viên để được cấp quyền.
      </p>
      <Button text="Về trang chủ" onClick={() => navigate("/")} hover />
    </div>
  );
};

export default Forbidden;
