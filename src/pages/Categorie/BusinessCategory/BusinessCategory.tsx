import { useOutletContext } from "react-router-dom";

import type { MainContext } from "../../../layouts/MainScreen/MainScreen";
import type { BusinessCategoryContextType } from "./BusinessCategoryLayout";
import CategoryList from "../CategoryList/CategoryList";
import { usePermission } from "../../../hooks/usePermission";

// Hiển thị danh sách danh mục doanh nghiệp
function BusinessCategory() {
  const {
    items,
    loading,
    error,
    actionError,
    submitting,
    reload,
    deleteItem,
  } = useOutletContext<MainContext & BusinessCategoryContextType>();

  const { hasPermission } = usePermission();

  return (
    <CategoryList
      items={items}
      itemName="doanh nghiệp"
      addPath="/settings/categories/enterprises/create"
      detailPath={(id) => `/settings/categories/enterprises/${id}`}
      searchPlaceholder="Tìm bằng mã/tên doanh nghiệp"
      codeTitle="Mã doanh nghiệp"
      nameTitle="Tên doanh nghiệp"
      pageSize={4}
      canCreate={hasPermission("21.4")}
      canView={hasPermission("21.1")}
      canDelete={hasPermission("21.2")}
      loading={loading}
      error={error}
      actionError={actionError}
      submitting={submitting}
      onRetry={reload}
      onDelete={deleteItem}
    />
  );
}

export default BusinessCategory;