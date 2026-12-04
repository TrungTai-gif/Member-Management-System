import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import PartnerForm from "./PartnerForm";
import {
  buildPartnerPayload,
  extractAdditionalContacts,
  mapPartnerToForm,
} from "../../../utils/mapper/mapperPartner";
import { isAbortError } from "../../../services/apiHelper";
import { getErrorMessage } from "../../../utils/errorMessage";
import { toast } from "../../../utils/toast";
import {
  getPartnerByCode,
  updatePartnerApi,
} from "../../../services/apiPartner";
import { useSafeBack } from "../../../hooks/useSafeBack";
import type {
  ContactInfo,
  FormValues,
  Partner,
  PartnerType,
} from "../../../types/typesPartner";

// Trang chỉnh sửa thông tin đối tác theo mã đăng nhập.
const PartnerEdit = () => {
  // Trang cập nhật thông tin đối tác ở chế độ edit.
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const goBack = useSafeBack("/customers/partners");
  const partnerType = (location.state as { partnerType?: PartnerType } | null)
    ?.partnerType;
  const [partner, setPartner] = useState<Partner | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Tải thông tin đối tác hiện tại từ API để điền vào form chỉnh sửa.
    if (!id) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);

    getPartnerByCode(id, controller.signal, partnerType)
      .then((data) => {
        if (controller.signal.aborted || !data) return;
        setPartner(data);
      })
      .catch((err) => {
        if (isAbortError(err) || controller.signal.aborted) return;
        console.error("Lỗi tải thông tin đối tác để chỉnh sửa:", err);
        toast.error(
          getErrorMessage(
            err,
            "Không thể tải thông tin đối tác. Vui lòng thử lại!",
          ),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [id, partnerType]);

  const handleEdit = async (
    values: FormValues,
    additionalContacts: ContactInfo[],
  ) => {
    // Gửi yêu cầu cập nhật thông tin đối tác qua API và quay lại trang trước.
    if (!id || !partner) return;
    const updatedData = buildPartnerPayload(
      values,
      additionalContacts,
      partner,
    );
    await updatePartnerApi(id, updatedData);
    goBack(
      id ? `/customers/partners/${encodeURIComponent(id)}` : "/customers/partners",
    );
  };

  if (loading) {
    return (
      <CustomerFormLayout
        title="Chỉnh sửa đối tác"
        loading
        loadingText="Đang tải thông tin đối tác..."
      />
    );
  }

  if (!partner) return <CustomerNotFound />;

  return (
    <PartnerForm
      key={id}
      mode="edit"
      initialValues={mapPartnerToForm(partner)}
      initialContacts={extractAdditionalContacts(partner)}
      onSubmit={handleEdit}
    />
  );
};

export default PartnerEdit;

