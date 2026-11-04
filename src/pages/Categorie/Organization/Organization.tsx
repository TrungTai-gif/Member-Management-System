
import { useContext } from "react";
import { OrganizationContext } from "./OrganizationLayout";
import CategoryList from "../CategoryList/CategoryList";

// Hien thi danh sach va thao tac quan ly to chuc
function Organization() {
  const organizationContext = useContext(OrganizationContext);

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
    />
  );
}

export default Organization;
