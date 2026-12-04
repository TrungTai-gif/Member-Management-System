import PartnerForm from "./PartnerForm";
import { buildPartnerPayload } from "../../../utils/mapper/mapperPartner";
import type { ContactInfo, FormValues } from "../../../types/typesPartner";
import { addPartnerApi } from "../../../services/apiPartner";
import { useSafeBack } from "../../../hooks/useSafeBack";

// Trang thêm mới đối tác sử dụng form chung ở chế độ create.
const PartnerCreate = () => {
  // Trang tạo mới thông tin đối tác.
  const goBack = useSafeBack("/customers/partners");

  const handleCreate = async (
    values: FormValues,
    additionalContacts: ContactInfo[],
  ) => {
    // Lưu thông tin đối tác mới qua API và điều hướng về trang danh sách.
    const newPartner = buildPartnerPayload(values, additionalContacts);
    await addPartnerApi(newPartner);
    goBack();
  };

  return <PartnerForm mode="create" onSubmit={handleCreate} />;
};

export default PartnerCreate;

