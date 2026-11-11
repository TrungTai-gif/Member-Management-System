import React from "react";
import { useNavigate } from "react-router-dom";
import EnterpriseForm from "./EnterpriseForm";
import { addEnterpriseCustomer } from "../../../services/apiEnterpriseCustomer";
import { EnterpriseFormValues } from "../../../types/typesCustomer";

const EnterpriseCreate = () => {
  const navigate = useNavigate();
  const handleCreate = async (values: EnterpriseFormValues) => {
    const newCustomer = await addEnterpriseCustomer(values);
    if (!newCustomer) return;
    // navigate(`/customers/enterprise/${newCustomer.loginCode}`, {
    //   replace: true,
    //   state: {
    //     customer: newCustomer,
    //   },
    // });
    navigate("/customers/enterprise", { replace: true });
  };
  return <EnterpriseForm mode="create" onSubmit={handleCreate} />;
};

export default EnterpriseCreate;
