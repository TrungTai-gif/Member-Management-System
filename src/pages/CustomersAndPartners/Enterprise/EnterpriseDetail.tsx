import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import EnterpriseForm from "./EnterpriseForm";
import { getEnterpriseCustomer } from "../../../services/apiEnterpriseCustomer";
import { EnterpriseFormValues } from "../../../types/typesCustomer";
import { isAbortError } from "../../../services/apiHelper";
import { getErrorMessage } from "../../../utils/errorMessage";
import { toast } from "../../../utils/toast";

// Trang xem chi tiết khách hàng theo loginCode trên URL; không có dữ liệu thì hiện màn hình không tìm thấy.
const EnterpriseDetail = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [customer, setCustomer] = useState<EnterpriseFormValues | null>(
    location.state?.customer ?? null,
  );
  const [loading, setLoading] = useState(
    !location.state?.customer && Boolean(id),
  );

  useEffect(() => {
    if (location.state?.customer) {
      setLoading(false);
      return;
    }
    if (!id) {
      setLoading(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    const handleDetail = async () => {
      try {
        const data = await getEnterpriseCustomer(id, controller.signal);
        if (!active || controller.signal.aborted) return;
        if (!data) {
          return;
        }
        setCustomer(data);
      } catch (err) {
        if (!active || controller.signal.aborted || isAbortError(err)) return;
        console.log(err);
        toast.error(
          getErrorMessage(
            err,
            "Không thể tải thông tin khách hàng doanh nghiệp. Vui lòng thử lại!",
          ),
        );
      } finally {
        if (active && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    };
    handleDetail();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, location.state]);

  if (loading) {
    return (
      <CustomerFormLayout title="Chi tiết Khách hàng" footer={null}>
        <p role="status">Đang tải thông tin khách hàng doanh nghiệp...</p>
      </CustomerFormLayout>
    );
  }
  if (!customer) return <CustomerNotFound />;
  return <EnterpriseForm key={id} mode="view" initialValues={customer} />;
};

export default EnterpriseDetail;
