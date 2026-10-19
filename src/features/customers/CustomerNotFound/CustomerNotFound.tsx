import React from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/Button/Button";
import CustomerFormLayout from "../CustomerFormLayout/CustomerFormLayout";

const CustomerNotFound = () => {
  const navigate = useNavigate();

  return (
    <CustomerFormLayout
      title="Không tìm thấy khách hàng"
      footer={
        <Button text="Quay lại" primary={false} onClick={() => navigate(-1)} />
      }
    >
      <p>Khách hàng này không tồn tại hoặc đã bị xóa.</p>
    </CustomerFormLayout>
  );
};

export default CustomerNotFound;
