import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./NotificationPage.module.css";
import NotificationForm from "../../features/Notification/NotificationForm/NotificationForm";
import { notificationRoutes } from "../../constants/notification";
import { createNotification } from "../../services/apiNotification";
import { useAuth } from "../../context/AuthContext";
import { toast } from "../../utils/toast";
import type { Attendee } from "../../types/typesMeeting";
import type { NotificationFormValues } from "../../types/typesNotification";
// tải dữ liệu từng trang, không cần tải danh sách người nhận đầy đủ.
const EMPTY_RECIPIENTS: Attendee[] = [];

/** Trang Thêm thông báo mới */
const NotificationCreate: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  // Gửi xong quay về danh sách
  const handleSubmit = async (values: NotificationFormValues) => {
    await createNotification(values, user?.fullName ?? "");
    toast.success("Đã tạo thông báo.");
    navigate(notificationRoutes.list);
  };

  return (
    <div className={styles.page}>
      <NotificationForm
        mode="create"
        attendees={EMPTY_RECIPIENTS}
        serverPagination
        onSubmit={handleSubmit}
        onCancel={() => navigate(notificationRoutes.list)}
      />
    </div>
  );
};

export default NotificationCreate;
