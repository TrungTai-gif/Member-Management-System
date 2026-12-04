import React, { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import EnterpriseForm from "./EnterpriseForm";
import { EnterpriseFormValues } from "../../../types/typesCustomer";
import {
  getEnterpriseCustomer,
  putEnterpriseCustomer,
} from "../../../services/apiEnterpriseCustomer";
import { isAbortError } from "../../../services/apiHelper";
import { getErrorMessage } from "../../../utils/errorMessage";
import { toast } from "../../../utils/toast";
import { useSafeBack } from "../../../hooks/useSafeBack";

// Trang chỉnh sửa khách hàng theo loginCode trên URL; không có dữ liệu thì hiện màn hình không tìm thấy.
const EnterpriseEdit = () => {
  const { id } = useParams<{ id: string }>();
  const goBack = useSafeBack("/customers/enterprise");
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
    const handleLoadCustomer = async () => {
      try {
        const data = await getEnterpriseCustomer(id, controller.signal);
        if (!active || controller.signal.aborted) return;
        if (!data) return;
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
    handleLoadCustomer();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, location.state]);

  const handleEdit = async (value: EnterpriseFormValues) => {
    try {
      const data = await putEnterpriseCustomer(value);
      if (!data) {
        return;
      }
      goBack(
        id
          ? `/customers/enterprise/${encodeURIComponent(id)}`
          : "/customers/enterprise",
      );
    } catch (err) {
      console.log(err);
    }
  };

  if (loading) {
    return (
      <CustomerFormLayout
        title="Chỉnh sửa Khách hàng"
        loading
        loadingText="Đang tải thông tin khách hàng doanh nghiệp..."
      />
    );
  }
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
