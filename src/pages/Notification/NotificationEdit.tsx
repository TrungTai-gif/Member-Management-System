import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./NotificationPage.module.css";
import Button from "../../components/Button/Button";
import LoadingState from "../../components/LoadingState/LoadingState";
import NotificationForm from "../../features/Notification/NotificationForm/NotificationForm";
import { notificationRoutes } from "../../constants/notification";
import { useSafeBack } from "../../hooks/useSafeBack";
import { useAuth } from "../../context/AuthContext";
import {
  getNotificationById,
  updateNotification,
} from "../../services/apiNotification";
import { getNotificationRecipients } from "../../services/apiNotificationRecipient";
import { getErrorMessage } from "../../utils/errorMessage";
import {
  isNotificationPending,
  toNotificationFormValues,
} from "../../utils/notification";
import { toast } from "../../utils/toast";
import type { Attendee } from "../../types/typesMeeting";
import type {
  NotificationFormValues,
  NotificationItem,
} from "../../types/typesNotification";

const NotificationEdit: React.FC = () => {
  const navigate = useNavigate();
  const goBack = useSafeBack(notificationRoutes.list);
  const { id = "" } = useParams();
  const { user } = useAuth();

  const [item, setItem] = useState<NotificationItem | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setItem(null);

    Promise.all([
      getNotificationById(id, controller.signal),
      getNotificationRecipients(controller.signal),
    ])
      .then(([notification, recipientList]) => {
        if (controller.signal.aborted) return;
        setItem(notification);
        setAttendees(recipientList);
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        const message = getErrorMessage(
          reason,
          "Không thể tải thông tin thông báo.",
        );
        setError(message);
        toast.error(message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  const handleSubmit = async (values: NotificationFormValues) => {
    const creator = user?.fullName?.trim() || item?.creator || "";
    await updateNotification(id, values, creator);
    toast.success("Cập nhật thông báo thành công!");
    goBack(notificationRoutes.list);
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <h1 className="h1">Chỉnh sửa thông báo</h1>
        <LoadingState text="Đang tải thông báo..." />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className={`${styles.page} not-found-card`}>
        <h1 className="h1">Chỉnh sửa thông báo</h1>
        <p className="not-found-message" role="alert">
          {error || "Không tìm thấy thông báo."}
        </p>
        <div className="not-found-actions">
          <Button
            text="Quay lại"
            primary={false}
            onClick={() => goBack(notificationRoutes.list)}
          />
        </div>
      </div>
    );
  }

  if (!isNotificationPending(item, Date.now())) {
    const isSending = item.rawStatus?.trim().toLowerCase() === "sending";
    return (
      <div className={`${styles.page} not-found-card`}>
        <h1 className="h1">Chỉnh sửa thông báo</h1>
        <p className="not-found-message" role="status">
          {isSending
            ? "Thông báo đang gửi không thể chỉnh sửa."
            : "Thông báo đã gửi không thể chỉnh sửa."}
        </p>
        <div className={`not-found-actions ${styles.sentActions}`}>
          <Button
            text="Quay lại"
            primary={false}
            onClick={() => goBack(notificationRoutes.list)}
          />
          <Button
            text="Xem chi tiết"
            className={styles.detailActionButton}
            onClick={() => navigate(notificationRoutes.detail(id))}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <NotificationForm
        key={item.id}
        mode="edit"
        attendees={attendees}
        serverPagination
        initialValues={toNotificationFormValues(item)}
        onSubmit={handleSubmit}
        onCancel={() => goBack(notificationRoutes.list)}
      />
    </div>
  );
};

export default NotificationEdit;
