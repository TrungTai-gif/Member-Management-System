import { useNavigate } from "react-router-dom";
import PartnerForm from "./PartnerForm";
import { buildPartnerPayload } from "../../../utils/mapper/mapperPartner";
import type { ContactInfo, FormValues } from "../../../types/typesPartner";
import { addPartnerApi } from "../../../services/apiPartner";

// Trang thêm mới đối tác sử dụng form chung ở chế độ create.
const PartnerCreate = () => {
  // Trang tạo mới thông tin đối tác.
  const navigate = useNavigate();

  const handleCreate = async (
    values: FormValues,
    additionalContacts: ContactInfo[],
  ) => {
    // Lưu thông tin đối tác mới qua API và điều hướng về trang danh sách.
    const newPartner = buildPartnerPayload(values, additionalContacts);
    await addPartnerApi(newPartner);
    navigate(-1);
  };

  return <PartnerForm mode="create" onSubmit={handleCreate} />;
};

export default PartnerCreate;

