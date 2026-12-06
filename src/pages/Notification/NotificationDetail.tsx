import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import styles from "./NotificationDetail.module.css";
import pageStyles from "./NotificationPage.module.css";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import LoadingState from "../../components/LoadingState/LoadingState";
import NotificationRecipientTable from "../../features/Notification/NotificationRecipientTable/NotificationRecipientTable";
import { channelLabel, notificationRoutes } from "../../constants/notification";
import { useSafeBack } from "../../hooks/useSafeBack";
import { getNotificationRecipients } from "../../services/apiNotificationRecipient";
import { getNotificationById } from "../../services/apiNotification";
import { formatSendTime } from "../../utils/notification";
import { sanitizeHtml } from "../../utils/sanitizeHtml";
import { toast } from "../../utils/toast";
import type { Attendee } from "../../types/typesMeeting";
import type { NotificationItem } from "../../types/typesNotification";

/** Trang Chi tiết thông báo (chỉ xem): thông tin chung + danh sách người nhận và trạng thái xác nhận */
const NotificationDetail: React.FC = () => {
  const goBack = useSafeBack(notificationRoutes.list);
  const { id = "" } = useParams();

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
      .then(([n, a]) => {
        if (controller.signal.aborted) return;
        setItem(n);
        setAttendees(a);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          const isNetworkError =
            reason instanceof TypeError ||
            (reason instanceof Error &&
              /failed to fetch|networkerror|load failed/i.test(reason.message));
          const message =
            !isNetworkError && reason instanceof Error && reason.message.trim()
              ? reason.message
              : "Không thể tải thông tin thông báo.";
          setError(message);
          toast.error(message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  const recipients = useMemo(() => {
    if (!item) return [];
    const byId = new Map(attendees.map((attendee) => [attendee.id, attendee]));
    return item.recipientIds.map(
      (recipientId): Attendee => ({
        ...(byId.get(recipientId) ?? {
          id: recipientId,
          code: recipientId,
          name: "Chưa có thông tin khách hàng",
          email: "",
          memberType: "",
          field: "",
          market: "",
          targetCustomer: "",
          scale: "",
        }),
        confirm: item.confirms?.[recipientId],
      }),
    );
  }, [item, attendees]);

  if (loading)
    return (
      <div className={pageStyles.page}>
        <h1 className="h1">Chi tiết thông báo</h1>
        <LoadingState text="Đang tải thông báo..." />
      </div>
    );
  if (error || !item)
    return (
      <div className={`${pageStyles.page} not-found-card`}>
        <h1 className="h1">Chi tiết thông báo</h1>
        <p className="not-found-message" role="alert">
          {error
            ? "Không thể tải thông tin thông báo."
            : "Không tìm thấy thông báo."}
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

  return (
    <div
      className={`${pageStyles.page} mobile-form-surface mobile-view-cards`}
    >
      <h1 className="h1">Chi tiết thông báo</h1>

      <div className={styles.info}>
        <div className={styles.row}>
          <span className={styles.label}>Tiêu đề</span>
          <Input
            readOnly
            className={styles.field}
            value={item.title}
            onChange={() => undefined}
          />
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Hình thức</span>
          <Input
            readOnly
            className={styles.field}
            value={channelLabel[item.channel]}
            onChange={() => undefined}
          />
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Thời gian gửi</span>
          <Input
            readOnly
            className={styles.field}
            value={formatSendTime(item.sendAt)}
            onChange={() => undefined}
          />
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Nội dung</span>
          {/* Nội dung là HTML từ trình soạn thảo: làm sạch trước khi hiển thị */}
          <div
            className={styles.content}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.content) }}
          />
        </div>
      </div>

      <div className={styles.recipients}>
        <h2 className={styles.section}>Người nhận</h2>
        <NotificationRecipientTable
          recipients={recipients}
          extraEmails={item.extraEmails}
        />
      </div>

      <div className={`${styles.actions} mobile-sticky-pill`}>
        <Button
          text="Đóng"
          primary={false}
          onClick={() => goBack(notificationRoutes.list)}
        />
      </div>
    </div>
  );
};

export default NotificationDetail;
