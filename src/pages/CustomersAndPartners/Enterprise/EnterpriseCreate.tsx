import React from "react";
import EnterpriseForm from "./EnterpriseForm";
import { addEnterpriseCustomer } from "../../../services/apiEnterpriseCustomer";
import { EnterpriseFormValues } from "../../../types/typesCustomer";
import { useSafeBack } from "../../../hooks/useSafeBack";

const EnterpriseCreate = () => {
  const goBack = useSafeBack("/customers/enterprise");
  const handleCreate = async (values: EnterpriseFormValues) => {
    const newCustomer = await addEnterpriseCustomer(values);
    if (!newCustomer) return;
    goBack();
  };
  return <EnterpriseForm mode="create" onSubmit={handleCreate} />;
};

export default EnterpriseCreate;