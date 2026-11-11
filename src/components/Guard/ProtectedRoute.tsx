import React from "react";
import { Navigate } from "react-router-dom";
import { usePermission } from "../../hooks/usePermission";
import { useAuth } from "../../context/AuthContext";
import styles from "./ProtectedRoute.module.css";

interface ProtectedRouteProps {
  permision?: string;
  anyPermisions?: string[];
  children: React.ReactElement;
}

// Chặn truy cập route cho đến khi xác thực xong và kiểm tra quyền tương ứng.
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  permision,
  anyPermisions,
  children,
}) => {
  const { isAuthenticated, isLoading } = useAuth();
  const { hasPermission, hasAnyPermission } = usePermission();
  if (isLoading) {
    return (
      <div className={styles.loadingWrapper} aria-label="Đang xác thực phiên đăng nhập">
        <div className={styles.spinner} />
        <span className={styles.loadingText}>Đang xác thực phiên đăng nhập...</span>
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  const isAllowed = permision
    ? hasPermission(permision)
    : anyPermisions
    ? hasAnyPermission(anyPermisions)
    : true;
  if (!isAllowed) {
    return <Navigate to="/403" replace />;
  }
  return children;
};

export default ProtectedRoute;
