import React from "react";
import { useParams } from "react-router-dom";
import CustomerNotFound from "../../features/customers/CustomerNotFound/CustomerNotFound";
import { getEnterpriseValues } from "../../data/customers.mock";
import EnterpriseForm from "./EnterpriseForm";

const EnterpriseEdit = () => {
  const { id } = useParams();
  const values = getEnterpriseValues(id);

  if (!values) return <CustomerNotFound />;

  return <EnterpriseForm key={id} mode="edit" id={id} initialValues={values} />;
};

export default EnterpriseEdit;
