import { useContext } from "react";

import { CertificateContext } from "./CertificateLayout";
import CategoryList from "../CategoryList/CategoryList";
import { usePermission } from "../../../hooks/usePermission";

function CertificateManagement() {
  const certificateContext = useContext(CertificateContext);
  const { hasPermission } = usePermission();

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
      canCreate={hasPermission("19.4")}
      canView={hasPermission("19.1")}
      canDelete={hasPermission("19.2")}
    />
  );
}

export default CertificateManagement;