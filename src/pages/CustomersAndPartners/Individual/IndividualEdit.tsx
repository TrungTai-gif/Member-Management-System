import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import IndividualForm from "./IndividualForm";
import { IndividualFormValues } from "../../../types/typesCustomer";
import {
  getIndividualCustomer,
  putIndividualCustomer,
} from "../../../services/apiIndividualCustomer";

// Trang chỉnh sửa khách hàng cá nhân theo loginCode trên URL; không có dữ liệu thì hiện màn hình không tìm thấy.
const IndividualEdit = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [customer, setCustomer] = useState<IndividualFormValues | null>(
    location.state?.customer ?? null
  );

  useEffect(() => {
    if (location.state?.customer) return;
    const handleLoadCustomer = async () => {
      try {
        if (id) {
          const data = await getIndividualCustomer(id);
          if (!data) return;
          setCustomer(data);
        }
      } catch (err) {
        console.log(err);
      }
    };
    handleLoadCustomer();
  }, [id, location.state]);

  const handleEdit = async (value: IndividualFormValues) => {
    try {
      const data = await putIndividualCustomer(value);
      if (data.msg !== "Updated") {
        return;
      }
      // navigate(`/customers/individual/${id}`, {
      //   replace: true,
      //   state: {
      //     customer: value,
      //   },
      // });
      navigate(`/customers/individual`, { replace: true });
    } catch (err) {
      console.log(err);
    }
  };

  if (!customer) return <CustomerNotFound />;
  return (
    <IndividualForm
      key={id}
      mode="edit"
      initialValues={customer}
      onSubmit={handleEdit}
    />
  );
};

export default IndividualEdit;
