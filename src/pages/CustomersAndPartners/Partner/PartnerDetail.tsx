import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import CustomerNotFound from "../../../features/Customers/CustomerNotFound/CustomerNotFound";
import PartnerForm from "./PartnerForm";
import {
  extractAdditionalContacts,
  mapPartnerToForm,
} from "../../../utils/mapper/mapperPartner";
import { isAbortError } from "../../../services/apiHelper";
import { getErrorMessage } from "../../../utils/errorMessage";
import { toast } from "../../../utils/toast";
import { getPartnerByCode } from "../../../services/apiPartner";
import type { Partner, PartnerType } from "../../../types/typesPartner";

// Trang xem chi tiết đối tác theo mã đăng nhập.
const PartnerDetail = () => {
  // Trang hiển thị thông tin chi tiết của đối tác ở chế độ view.
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const partnerType = (location.state as { partnerType?: PartnerType } | null)
    ?.partnerType;
  const [partner, setPartner] = useState<Partner | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Tải dữ liệu chi tiết của đối tác từ API theo id.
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
        console.error("Lỗi tải thông tin chi tiết đối tác:", err);
        toast.error(
          getErrorMessage(
            err,
            "Không thể tải thông tin chi tiết đối tác. Vui lòng thử lại!",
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

  if (loading) {
    return (
      <CustomerFormLayout title="Chi tiết đối tác" footer={null}>
        <p role="status">Đang tải thông tin đối tác...</p>
      </CustomerFormLayout>
    );
  }

  if (!partner) return <CustomerNotFound />;

  return (
    <PartnerForm
      key={id}
      mode="view"
      initialValues={mapPartnerToForm(partner)}
      initialContacts={extractAdditionalContacts(partner)}
    />
  );
};

export default PartnerDetail;

