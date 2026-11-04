import React from "react";
import { useParams } from "react-router-dom";
import CustomerNotFound from "../../../features/customers/CustomerNotFound/CustomerNotFound";
import { getEnterpriseValues } from "../../../data/customers.mock";
import EnterpriseForm from "./EnterpriseForm";

// Trang chỉnh sửa khách hàng theo id trên URL; không có dữ liệu thì hiện màn hình không tìm thấy.
const EnterpriseEdit = () => {
  const { id } = useParams();
  const values = getEnterpriseValues(id);

  if (!values) return <CustomerNotFound />;

  return <EnterpriseForm key={id} mode="edit" id={id} initialValues={values} />;
};

export default EnterpriseEdit;
