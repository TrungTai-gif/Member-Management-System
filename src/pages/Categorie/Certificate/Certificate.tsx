import { useContext } from "react";

import { CertificateContext } from "./CertificateLayout";
import CategoryList from "../CategoryList/CategoryList";

function CertificateManagement() {
  const certificateContext = useContext(CertificateContext);

  if (!certificateContext) {
    throw new Error("CertificateContext chua duoc khoi tao");
  }

  const { certificates, setCertificates } = certificateContext;

  return (
    <CategoryList
      items={certificates}
      setItems={setCertificates}
      itemName="chứng chỉ"
      addPath="/settings/categories/certificates/create"
      detailPath={(id) => `/settings/categories/certificates/${id}`}
      searchPlaceholder="Tìm bằng mã/tên chứng chỉ"
      codeTitle="Mã chứng chỉ"
      nameTitle="Tên chứng chỉ"
      pageSize={4}
    />
  );
}

export default CertificateManagement;