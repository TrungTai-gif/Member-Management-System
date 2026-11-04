import React, { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import styles from "./NotificationPage.module.css";
import NotificationForm from "../../features/Notification/NotificationForm/NotificationForm";
import { NOTIFICATION_ROUTES } from "../../data/constantsNotification";
import { getAttendees } from "../../services/meetingService";
import {
  getNotificationById,
  updateNotification,
} from "../../services/notificationService";
import { formFromNotification } from "../../utils/notification";
import type { Attendee } from "../../types/typesMeeting";
import type {
  NotificationFormValues,
  NotificationItem,
} from "../../types/typesNotification";

/** Trang Chỉnh sửa thông báo (chỉ thông báo chưa gửi mới sửa được) */
const NotificationEdit: React.FC = () => {
  const navigate = useNavigate();
  const { id = "" } = useParams();

  const [item, setItem] = useState<NotificationItem | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);

  // Tải thông báo + danh sách khách hàng
  useEffect(() => {
    Promise.all([getNotificationById(id), getAttendees()]).then(([n, a]) => {
      setItem(n);
      setAttendees(a);
      setLoading(false);
    });
  }, [id]);

  if (loading) return null;
  if (!item) return <p>Không tìm thấy thông báo</p>;

  // Đã gửi rồi thì không cho sửa: chuyển sang trang chi tiết
  if (item.status === "sent") {
    return <Navigate to={NOTIFICATION_ROUTES.detail(item.id)} replace />;
  }

  const handleSubmit = async (values: NotificationFormValues) => {
    await updateNotification(id, values);
    navigate(NOTIFICATION_ROUTES.list);
  };

  return (
    <div className={styles.page}>
      <NotificationForm
        mode="edit"
        attendees={attendees}
        initialValues={formFromNotification(item)}
        onSubmit={handleSubmit}
        onCancel={() => navigate(NOTIFICATION_ROUTES.list)}
      />
    </div>
  );
};

export default NotificationEdit;
