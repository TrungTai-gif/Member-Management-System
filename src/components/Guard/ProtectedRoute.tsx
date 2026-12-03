import React from "react";
import { Navigate } from "react-router-dom";
import { usePermission } from "../../hooks/usePermission";
import { useAuth } from "../../context/AuthContext";
import styles from "./ProtectedRoute.module.css";

interface ProtectedRouteProps {
  permision?: string;
  anyPermisions?: string[];
  allPermisions?: string[];
  children: React.ReactElement;
}

// Màn hình chờ dùng chung trong lúc kiểm tra HttpOnly Cookie phiên đăng nhập.
export const AuthLoading: React.FC = () => (
  <div
    className={styles.loadingWrapper}
    aria-label="Đang xác thực phiên đăng nhập"
  >
    <div className={styles.spinner} />
    <span className={styles.loadingText}>
      Đang xác thực phiên đăng nhập...
    </span>
  </div>
);

// Chặn truy cập route cho đến khi xác thực xong và kiểm tra quyền tương ứng.
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  permision,
  anyPermisions,
  allPermisions,
  children,
}) => {
  const { isAuthenticated, isLoading } = useAuth();
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermission();
  if (isLoading) {
    return <AuthLoading />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  const isAllowed = permision
    ? hasPermission(permision)
    : anyPermisions
      ? hasAnyPermission(anyPermisions)
      : allPermisions
        ? hasAllPermissions(allPermisions)
        : true;
  if (!isAllowed) {
    return <Navigate to="/403" replace />;
  }
  return children;
};

export default ProtectedRoute;
