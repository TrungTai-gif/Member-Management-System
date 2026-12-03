import React from "react";
import { useNavigate } from "react-router-dom";
import EnterpriseForm from "./EnterpriseForm";
import { addEnterpriseCustomer } from "../../../services/apiEnterpriseCustomer";
import { EnterpriseFormValues } from "../../../types/typesCustomer";
import { toast } from "../../../utils/toast";

const EnterpriseCreate = () => {
  const navigate = useNavigate();
  const handleCreate = async (values: EnterpriseFormValues) => {
    const newCustomer = await addEnterpriseCustomer(values);
    if (!newCustomer) return;
    toast.success("Thêm khách hàng doanh nghiệp thành công!");
    navigate("/customers/enterprise", { replace: true });
  };
  return <EnterpriseForm mode="create" onSubmit={handleCreate} />;
};

export default EnterpriseCreate;