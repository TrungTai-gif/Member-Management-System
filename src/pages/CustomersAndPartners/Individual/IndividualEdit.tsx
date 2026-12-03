import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import IndividualForm from "./IndividualForm";
import { IndividualFormState } from "../../../types/typesCustomer";
import {
  getIndividualCustomer,
  putIndividualCustomer,
} from "../../../services/apiIndividualCustomer";
import { isAbortError } from "../../../services/apiHelper";
import { getErrorMessage } from "../../../utils/errorMessage";
import { toast } from "../../../utils/toast";

// Trang chỉnh sửa khách hàng cá nhân theo loginCode trên URL; không có dữ liệu thì hiện màn hình không tìm thấy.
const IndividualEdit = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [customer, setCustomer] = useState<IndividualFormState | null>(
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
    const handleLoadCustomer = async () => {
      try {
        const data = await getIndividualCustomer(id, controller.signal);
        if (!active || controller.signal.aborted) return;
        if (!data) return;
        setCustomer(data);
      } catch (err) {
        if (!active || controller.signal.aborted || isAbortError(err)) return;
        console.log(err);
        toast.error(
          getErrorMessage(
            err,
            "Không thể tải thông tin khách hàng cá nhân. Vui lòng thử lại!",
          ),
        );
      } finally {
        if (active && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    };
    handleLoadCustomer();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, location.state]);

  const handleEdit = async (value: IndividualFormState) => {
    try {
      const data = await putIndividualCustomer(value);
      if (data.msg !== "Updated") {
        return;
      }
      toast.success("Cập nhật khách hàng cá nhân thành công!");
      navigate(`/customers/individual`, { replace: true });
    } catch (err) {
      console.log(err);
    }
  };

  if (loading) {
    return (
      <CustomerFormLayout title="Chỉnh sửa Khách hàng" footer={null}>
        <p role="status">Đang tải thông tin khách hàng cá nhân...</p>
      </CustomerFormLayout>
    );
  }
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
