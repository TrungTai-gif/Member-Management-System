import React from "react";
import { useLocation } from "react-router-dom";
import Button from "../../../components/Button/Button";
import { useSafeBack } from "../../../hooks/useSafeBack";

const getCustomerFallback = (pathname: string) => {
  if (pathname.startsWith("/customers/enterprise")) return "/customers/enterprise";
  if (pathname.startsWith("/customers/individual")) return "/customers/individual";
  if (pathname.startsWith("/customers/partners")) return "/customers/partners";
  return "/customers";
};

// Màn hình báo không tìm thấy khách hàng, kèm nút quay lại trang trước.
const CustomerNotFound = () => {
  const location = useLocation();
  const goBack = useSafeBack(getCustomerFallback(location.pathname));

  return (
    <section className="content not-found-card">
      <h1 className="h1">Không tìm thấy khách hàng</h1>
      <p className="not-found-message">
        Khách hàng này không tồn tại hoặc đã bị xóa.
      </p>
      <div className="not-found-actions">
        <Button text="Quay lại" primary={false} onClick={() => goBack()} />
      </div>
    </section>
  );
};

export default CustomerNotFound;
