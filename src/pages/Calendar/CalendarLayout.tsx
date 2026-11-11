import { Outlet, useOutletContext } from "react-router-dom";
import styles from "./CalendarLayout.module.css";
import TabNavigation from "../../components/TabNavigation/TabNavigation";
import { MainContext } from "../../layouts/MainScreen/MainScreen";
import { calendarRoutes } from "../../constants/meeting";

// Tab chuyển sang trang lịch họp / lịch sự kiện
const calendarTabs = [
  { label: "Lịch họp", path: calendarRoutes.meeting.list },
  { label: "Lịch sự kiện", path: calendarRoutes.event.list },
];

/** Khung chung của các trang lịch (lịch tổng, lịch họp, lịch sự kiện): thẻ trắng + tab + nội dung */
function CalendarLayout() {
  // Lấy context của MainScreen rồi chuyển tiếp xuống trang con (để trang con dùng setActions)
  const context = useOutletContext<MainContext>();

  return (
    <div className={styles["calendar-layout"]}>
      <TabNavigation tabs={calendarTabs} />
      <Outlet context={context} />
    </div>
  );
}

export default CalendarLayout;
