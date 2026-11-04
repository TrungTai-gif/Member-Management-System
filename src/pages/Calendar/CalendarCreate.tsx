import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./CalendarForm.module.css";
import MeetingForm from "../../features/Calendar/MeetingForm/MeetingForm";
import { CALENDAR_ROUTES } from "../../data/constantsMeeting";
import { createMeeting, getAttendees } from "../../services/meetingService";
import type {
  Attendee,
  EventType,
  MeetingFormValues,
} from "../../types/typesMeeting";

type CalendarCreateProps = {
  type: EventType; // meeting: thêm lịch họp, event: thêm lịch sự kiện
};

/** Trang Thêm lịch họp / Thêm lịch sự kiện */
const CalendarCreate: React.FC<CalendarCreateProps> = ({ type }) => {
  const navigate = useNavigate();
  const [attendees, setAttendees] = useState<Attendee[]>([]);

  useEffect(() => {
    getAttendees().then(setAttendees);
  }, []);

  // Lưu xong quay về trang lịch của loại tương ứng
  const handleSubmit = async (values: MeetingFormValues) => {
    await createMeeting(values, type);
    navigate(CALENDAR_ROUTES[type].list);
  };

  return (
    <div className={styles.page}>
      <div className={styles["page__card"]}>
        <MeetingForm
          mode="create"
          kind={type}
          attendees={attendees}
          onSubmit={handleSubmit}
          onCancel={() => navigate(CALENDAR_ROUTES[type].list)}
        />
      </div>
    </div>
  );
};

export default CalendarCreate;
