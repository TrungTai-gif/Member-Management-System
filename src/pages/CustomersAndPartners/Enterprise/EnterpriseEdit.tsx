import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import EnterpriseForm from "./EnterpriseForm";
import { EnterpriseFormValues } from "../../../types/typesCustomer";
import {
  getEnterpriseCustomer,
  putEnterpriseCustomer,
} from "../../../services/apiEnterpriseCustomer";

// Trang chỉnh sửa khách hàng theo loginCode trên URL; không có dữ liệu thì hiện màn hình không tìm thấy.
const EnterpriseEdit = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [customer, setCustomer] = useState<EnterpriseFormValues | null>(
    location.state?.customer ?? null
  );

  useEffect(() => {
    if (location.state?.customer) return;
    const handleLoadCustomer = async () => {
      try {
        if (id) {
          const data = await getEnterpriseCustomer(id);
          if (!data) return;
          setCustomer(data);
        }
      } catch (err) {
        console.log(err);
      }
    };
    handleLoadCustomer();
  }, [id, location.state]);

  const handleEdit = async (value: EnterpriseFormValues) => {
    try {
      const data = await putEnterpriseCustomer(value);
      if (!data) {
        return;
      }
      // navigate(`/customers/enterprise/${id}`, {
      //   replace: true,
      //   state: {
      //     customer: value,
      //   },
      // });
      navigate(-1);
    } catch (err) {
      console.log(err);
    }
  };

  if (!customer) return <CustomerNotFound />;
  return (
    <EnterpriseForm
      key={id}
      mode="edit"
      initialValues={customer}
      onSubmit={handleEdit}
    />
  );
};

export default EnterpriseEdit;
