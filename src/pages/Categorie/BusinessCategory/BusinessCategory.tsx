
import { useContext } from "react";
import CategoryList from "../CategoryList/CategoryList";
import { BusinessCategoryContext } from "./BusinessCategoryLayout";
import { usePermission } from "../../../hooks/usePermission";

// Hien thi danh sach danh muc doanh nghiep
function BusinessCategory() {
  const categoryContext = useContext(BusinessCategoryContext);
  const { hasPermission } = usePermission();

  if (!categoryContext) {
    throw new Error(
      "BusinessCategory phai nam trong BusinessCategoryLayout"
    );
  }

  const { businessCategories, setBusinessCategories } = categoryContext;

  return (
    <CategoryList
      items={businessCategories}
      setItems={setBusinessCategories}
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
    />
  );
}

export default BusinessCategory;
