import React from "react";
import { useNavigate } from "react-router-dom";
import IndividualForm from "./IndividualForm";
import { addIndividualCustomer } from "../../../services/apiIndividualCustomer";
import { IndividualFormState } from "../../../types/typesCustomer";
import { toast } from "../../../utils/toast";

// Trang thêm mới khách hàng cá nhân (form ở chế độ "create").
const IndividualCreate = () => {
  const navigate = useNavigate();
  const handleCreate = async (values: IndividualFormState) => {
    const newCustomer = await addIndividualCustomer(values);
    if (!newCustomer) return;
    toast.success("Thêm khách hàng cá nhân thành công!");
    navigate("/customers/individual", { replace: true });
  };
  return <IndividualForm mode="create" onSubmit={handleCreate} />;
};

export default IndividualCreate;