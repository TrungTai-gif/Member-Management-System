import { Outlet, useLocation, useOutletContext } from "react-router-dom";
import TabNavigation from "../../../components/TabNavigation/TabNavigation";
import { MainContext } from "../../../layouts/MainScreen/MainScreen";
import { usePermission } from "../../../hooks/usePermission";

const customerTabs = [
  { label: "Ban chấp hành", path: "/customers", permision: "3.1" },
  {
    label: "Khách hàng doanh nghiệp",
    path: "/customers/enterprise",
    permision: "4.1",
  },
  {
    label: "Khách hàng cá nhân",
    path: "/customers/individual",
    permision: "5.1",
  },
  { label: "Đối tác", path: "/customers/partners", permision: "6.1" },
];

function CustomerLayout() {
  const { hasPermission } = usePermission();
  const context = useOutletContext<MainContext>();
  const location = useLocation();

  const getTitle = () => {
    if (location.pathname.startsWith("/customers/partners")) {
      return "Danh sách đối tác";
    }
    if (location.pathname.startsWith("/customers/enterprise")) {
      return "Danh sách khách hàng";
    }
    if (location.pathname.startsWith("/customers/individual")) {
      return "Danh sách khách hàng";
    }
    return "Danh sách khách hàng";
  };

  const visibleTabs = customerTabs.filter((tab) =>
    hasPermission(tab.permision),
  );

  return (
    <div className="content">
      <h1 className="h1">{getTitle()}</h1>
      <TabNavigation tabs={visibleTabs} />
      <Outlet context={context} />
    </div>
  );
}

export default CustomerLayout;
