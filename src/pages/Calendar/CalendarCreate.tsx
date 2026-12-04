import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./CalendarForm.module.css";
import MeetingForm from "../../features/Calendar/MeetingForm/MeetingForm";
import { calendarRoutes } from "../../constants/meeting";
import { useSafeBack } from "../../hooks/useSafeBack";
import { createMeeting } from "../../services/apiMeeting";
import type { EventType, MeetingFormValues } from "../../types/typesMeeting";

type CalendarCreateProps = {
  type: EventType; // meeting: thêm lịch họp, event: thêm lịch sự kiện
};

/** Trang Thêm lịch họp / Thêm lịch sự kiện */
const CalendarCreate: React.FC<CalendarCreateProps> = ({ type }) => {
  const navigate = useNavigate();
  const goBack = useSafeBack(calendarRoutes[type].list);
  // Lưu xong quay về trang lịch của loại tương ứng
  const handleSubmit = async (values: MeetingFormValues) => {
    try {
      await createMeeting(values, type);
    } catch {
      return; // apiMeeting đã hiện toast lỗi, ở lại form để sửa
    }
    navigate(calendarRoutes[type].list);
  };

  return (
    <div className={styles.page}>
      <div className={styles["page__card"]}>
        <MeetingForm
          mode="create"
          kind={type}
          onSubmit={handleSubmit}
          onCancel={() => goBack(calendarRoutes[type].list)}
        />
      </div>
    </div>
  );
};

export default CalendarCreate;
