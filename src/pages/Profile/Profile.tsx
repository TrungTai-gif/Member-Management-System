import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../../components/Header/Header";
import ActionButton from "../../components/ActionButton/ActionButton";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import ProfileForm from "../../features/ProfileForm/ProfileForm";

import BG from "../../assets/icons/BG.svg";
import styles from "./Profile.module.css";

const Profile: React.FC = () => {
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // CHỈNH SỬA
  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
  };

  const handleSave = () => {
    setIsEditing(false);
  };

  // MỞ POPUP ĐĂNG XUẤT
  const handleLogoutClick = () => {
    setShowLogoutConfirm(true);
  };

  // HỦY ĐĂNG XUẤT
  const handleCancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  // XÁC NHẬN ĐĂNG XUẤT
  const handleConfirmLogout = () => {
    setShowLogoutConfirm(false);
    localStorage.removeItem("accessToken");
    navigate("/login", { replace: true });
    // const token = localStorage.getItem("accessToken")
    // console.log(token);
  };

  return (
    <main className={styles["profile-page"]}>
      {/* BACKGROUND */}
      <img src={BG} alt="" className={styles["profile-page-background"]} />

      {/* HEADER DÙNG CHUNG VỚI HOME */}
      <div className={styles["profile-page-header"]}>
        <Header />
      </div>

      {/* NỘI DUNG PROFILE */}
      <div className={styles["profile-layout"]}>
        <section className={styles["profile-content"]}>
          <ProfileForm
            isEditing={isEditing}
            onCancel={handleCancelEdit}
            onSave={handleSave}
          />
        </section>

        {/* CÁC NÚT HÀNH ĐỘNG */}
        <div
          className={`${styles["profile-action"]} ${
            isEditing ? styles["profile-action-hidden"] : ""
          }`}
        >
          <ActionButton type="edit" onClick={handleEdit} />
          <ActionButton type="logout" onClick={handleLogoutClick} />
        </div>
      </div>

      {/* CONFIRM ĐĂNG XUẤT DÙNG CHUNG */}
      <ConfirmModal
        open={showLogoutConfirm}
        message="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản không?"
        type="warning"
        onConfirm={handleConfirmLogout}
        onCancel={handleCancelLogout}
      />
    </main>
  );
};

export default Profile;
