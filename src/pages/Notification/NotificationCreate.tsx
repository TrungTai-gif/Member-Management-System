import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./NotificationPage.module.css";
import NotificationForm from "../../features/Notification/NotificationForm/NotificationForm";
import { notificationRoutes } from "../../constants/notification";
import { getAttendees } from "../../services/meetingService";
import { createNotification } from "../../services/notificationService";
import type { Attendee } from "../../types/typesMeeting";
import type { NotificationFormValues } from "../../types/typesNotification";

/** Trang Thêm thông báo mới */
const NotificationCreate: React.FC = () => {
  const navigate = useNavigate();
  const [attendees, setAttendees] = useState<Attendee[]>([]);

  // Danh sách khách hàng để chọn người nhận
  useEffect(() => {
    getAttendees().then(setAttendees);
  }, []);

  // Gửi xong quay về danh sách
  const handleSubmit = async (values: NotificationFormValues) => {
    await createNotification(values);
    navigate(notificationRoutes.list);
  };

  return (
    <div className={styles.page}>
      <NotificationForm
        mode="create"
        attendees={attendees}
        onSubmit={handleSubmit}
        onCancel={() => navigate(notificationRoutes.list)}
      />
    </div>
  );
};

export default NotificationCreate;
