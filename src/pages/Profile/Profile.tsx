import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import ProfileForm from "../../features/ProfileForm/ProfileForm";
import TwoFactorSection from "../../features/ProfileForm/TwoFactorSection";
import { useAuth } from "../../context/AuthContext";

import type { MainContext } from "../../layouts/MainScreen/MainScreen";
import styles from "./Profile.module.css";

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const { logout } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleCancelEdit = () => {
    setIsEditing(false);
  };

  const handleSave = () => {
    setIsEditing(false);
  };

  // HỦY ĐĂNG XUẤT
  const handleCancelLogout = () => {
    if (isLoggingOut) return;
    setShowLogoutConfirm(false);
  };

  // XÁC NHẬN ĐĂNG XUẤT (chờ API xóa HttpOnly Cookie xong rồi mới về /login)
  const handleConfirmLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
    } catch {
      // Lỗi mạng khi gọi logout API vẫn tiếp tục thoát phiên cục bộ về /login.
    } finally {
      if (isMountedRef.current) {
        setShowLogoutConfirm(false);
        setIsLoggingOut(false);
        navigate("/login", { replace: true });
      }
    }
  };

  useEffect(() => {
    setActions(
      isEditing
        ? []
        : [
            { type: "edit", onClick: () => setIsEditing(true) },
            { type: "logout", onClick: () => setShowLogoutConfirm(true) },
          ],
    );

    return () => setActions([]);
  }, [isEditing, setActions]);

  return (
    <>
      <section className={styles["profile-content"]}>
        <ProfileForm
          isEditing={isEditing}
          onCancel={handleCancelEdit}
          onSave={handleSave}
        />
        {!isEditing && <TwoFactorSection />}
      </section>

      <ConfirmModal
        open={showLogoutConfirm}
        message="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản không?"
        type="warning"
        loading={isLoggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={handleCancelLogout}
      />
    </>
  );
};

export default Profile;
