import React from "react";
import IndividualForm from "./IndividualForm";
import { addIndividualCustomer } from "../../../services/apiIndividualCustomer";
import { IndividualFormState } from "../../../types/typesCustomer";
import { useSafeBack } from "../../../hooks/useSafeBack";

// Trang thêm mới khách hàng cá nhân (form ở chế độ "create").
const IndividualCreate = () => {
  const goBack = useSafeBack("/customers/individual");
  const handleCreate = async (values: IndividualFormState) => {
    const newCustomer = await addIndividualCustomer(values);
    if (!newCustomer) return;
    goBack();
  };
  return <IndividualForm mode="create" onSubmit={handleCreate} />;
};

export default IndividualCreate;