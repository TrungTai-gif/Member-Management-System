import { useOutletContext } from "react-router-dom";

import type { MainContext } from "../../../layouts/MainScreen/MainScreen";
import type { CertificateContextType } from "./CertificateLayout";
import CategoryList from "../CategoryList/CategoryList";
import { usePermission } from "../../../hooks/usePermission";

// Quan ly danh sach chung chi
function CertificateManagement() {
  const { items, loading, error, actionError, submitting, reload, deleteItem } =
    useOutletContext<MainContext & CertificateContextType>();

  const { hasPermission } = usePermission();

  return (
    <CategoryList
      items={items}
      itemName="chứng chỉ"
      addPath="/settings/categories/certificates/create"
      detailPath={(id) =>
        `/settings/categories/certificates/${encodeURIComponent(id)}`
      }
      searchPlaceholder="Tìm bằng mã/tên chứng chỉ"
      codeTitle="Mã chứng chỉ"
      nameTitle="Tên chứng chỉ"
      pageSize={6}
      canCreate={hasPermission("19.4")}
      canView={hasPermission("19.1")}
      canDelete={hasPermission("19.2")}
      loading={loading}
      error={error}
      actionError={actionError}
      submitting={submitting}
      onRetry={reload}
      onDelete={deleteItem}
    />
  );
}

export default CertificateManagement;
