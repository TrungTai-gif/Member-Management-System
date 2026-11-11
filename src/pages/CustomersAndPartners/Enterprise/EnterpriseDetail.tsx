import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import EnterpriseForm from "./EnterpriseForm";
import { getEnterpriseCustomer } from "../../../services/apiEnterpriseCustomer";
import { EnterpriseFormValues } from "../../../types/typesCustomer";

// Trang xem chi tiết khách hàng theo loginCode trên URL; không có dữ liệu thì hiện màn hình không tìm thấy.
const EnterpriseDetail = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [customer, setCustomer] = useState<EnterpriseFormValues | null>(
    location.state?.customer ?? null
  );

  useEffect(() => {
    if (location.state?.customer) return;
    const handleDetail = async () => {
      try {
        if (id) {
          const data = await getEnterpriseCustomer(id);
          if (!data) {
            return;
          }
          setCustomer(data);
        }
      } catch (err) {
        console.log(err);
      }
    };
    handleDetail();
  }, [id, location.state]);

  if (!customer) return <CustomerNotFound />;
  return <EnterpriseForm key={id} mode="view" initialValues={customer} />;
};

export default EnterpriseDetail;
