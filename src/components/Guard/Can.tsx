import React from "react";
import { usePermission } from "../../hooks/usePermission";

interface CanProps {
  permision?: string;
  anyPermisions?: string[];
  allPermisions?: string[];
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

// Component hiển thị nội dung con khi người dùng có quyền hợp lệ.
export const Can: React.FC<CanProps> = ({
  permision,
  anyPermisions,
  allPermisions,
  fallback = null,
  children,
}) => {
  const { hasPermission, hasAnyPermission, hasAllPermissions } =
    usePermission();
  let isAllowed = true;
  if (permision) {
    isAllowed = hasPermission(permision);
  } else if (anyPermisions && anyPermisions.length > 0) {
    isAllowed = hasAnyPermission(anyPermisions);
  } else if (allPermisions && allPermisions.length > 0) {
    isAllowed = hasAllPermissions(allPermisions);
  }

  return isAllowed ? <>{children}</> : <>{fallback}</>;
};

export default Can;
