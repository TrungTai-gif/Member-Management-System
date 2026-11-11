import React from "react";
import { useNavigate } from "react-router-dom";
import IndividualForm from "./IndividualForm";
import { addIndividualCustomer } from "../../../services/apiIndividualCustomer";
import { IndividualFormValues } from "../../../types/typesCustomer";

// Trang thêm mới khách hàng cá nhân (form ở chế độ "create").
const IndividualCreate = () => {
  const navigate = useNavigate();
  const handleCreate = async (values: IndividualFormValues) => {
    const newCustomer = await addIndividualCustomer(values);
    if (!newCustomer) return;
    // navigate(`/customers/individual/${newCustomer.loginCode}`, {
    //   replace: true,
    //   state: {
    //     customer: newCustomer,
    //   },
    // });
    navigate("/customers/individual", { replace: true });
  };
  return <IndividualForm mode="create" onSubmit={handleCreate} />;
};

export default IndividualCreate;
