import React from "react";
import { useParams } from "react-router-dom";
import CustomerNotFound from "../../../features/customers/CustomerNotFound/CustomerNotFound";
import { getIndividualValues } from "../../../data/customers.mock";
import IndividualForm from "./IndividualForm";

// Trang xem chi tiết khách hàng cá nhân theo id trên URL; không có dữ liệu thì hiện màn hình không tìm thấy.
const IndividualDetail = () => {
  const { id } = useParams();
  const values = getIndividualValues(id);

  if (!values) return <CustomerNotFound />;

  return <IndividualForm key={id} mode="view" id={id} initialValues={values} />;
};

export default IndividualDetail;
