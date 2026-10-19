import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../../components/Header/Header";
import ActionButton from "../../components/ActionButton/ActionButton";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import ProfileForm from "../../features/ProfileForm/ProfileForm";

import BG from "../../assets/icons/BG.svg";
import "./Profile.css";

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

    // TODO: Xóa token hoặc cập nhật trạng thái đăng nhập
    // theo cơ chế xác thực thực tế của dự án.

    navigate("/login", { replace: true });
  };

  return (
    <main className="profile-page">
      {/* BACKGROUND */}
      <img src={BG} alt="" className="profile-page__background" />

      {/* HEADER DÙNG CHUNG VỚI HOME */}
      <div className="profile-page__header">
        <Header />
      </div>

      {/* NỘI DUNG PROFILE */}
      <div className="profile-layout">
        <section className="profile-content">
          <ProfileForm
            isEditing={isEditing}
            onCancel={handleCancelEdit}
            onSave={handleSave}
          />
        </section>

        {/* CÁC NÚT HÀNH ĐỘNG */}
        <div
          className={`profile-action ${
            isEditing ? "profile-action--hidden" : ""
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
