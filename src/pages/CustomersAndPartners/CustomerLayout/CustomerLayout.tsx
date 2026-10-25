import { Outlet, useLocation, useOutletContext } from "react-router-dom";
import TabNavigation from "../../../components/TabNavigation/TabNavigation";
import { MainContext } from "../../../layouts/MainScreen/MainScreen";

const customerTabs = [
  { label: "Ban chấp hành", path: "/customers" },
  { label: "Khách hàng doanh nghiệp", path: "/customers/enterprise" },
  { label: "Khách hàng cá nhân", path: "/customers/individual" },
  { label: "Đối tác", path: "/customers/partners" },
];

function CustomerLayout() {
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

  return (
    <div className="content">
      <h1 className="h1">{getTitle()}</h1>
      <TabNavigation tabs={customerTabs} />
      <Outlet context={context} />
    </div>
  );
}

export default CustomerLayout;