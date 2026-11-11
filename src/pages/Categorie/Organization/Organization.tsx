
import { useContext } from "react";
import { OrganizationContext } from "./OrganizationLayout";
import CategoryList from "../CategoryList/CategoryList";
import { usePermission } from "../../../hooks/usePermission";

// Hien thi danh sach va thao tac quan ly to chuc
function Organization() {
  const organizationContext = useContext(OrganizationContext);
  const { hasPermission } = usePermission();

  if (!organizationContext) {
    throw new Error(
      "Organization phai nam trong OrganizationLayout"
    );
  }

  const { organizations, setOrganizations } = organizationContext;

  return (
    <CategoryList
      items={organizations}
      setItems={setOrganizations}
      itemName="tổ chức"
      addPath="/settings/categories/organizations/create"
      detailPath={(id) => `/settings/categories/organizations/${id}`}
      searchPlaceholder="Tìm bằng mã/tên tổ chức"
      codeTitle="Mã tổ chức"
      nameTitle="Tên tổ chức"
      pageSize={4}
      canCreate={hasPermission("20.4")}
      canView={hasPermission("20.1")}
      canDelete={hasPermission("20.2")}
    />
  );
}

export default Organization;
