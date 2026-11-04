import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./NotificationDetail.module.css";
import pageStyles from "./NotificationPage.module.css";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import NotificationRecipientTable from "../../features/Notification/NotificationRecipientTable/NotificationRecipientTable";
import {
  CHANNEL_LABEL,
  NOTIFICATION_ROUTES,
} from "../../data/constantsNotification";
import { getAttendees } from "../../services/meetingService";
import { getNotificationById } from "../../services/notificationService";
import { formatSendTime } from "../../utils/notification";
import { sanitizeHtml } from "../../utils/sanitizeHtml";
import type { Attendee } from "../../types/typesMeeting";
import type { NotificationItem } from "../../types/typesNotification";

/** Trang Chi tiết thông báo (chỉ xem): thông tin chung + danh sách người nhận và trạng thái xác nhận */
const NotificationDetail: React.FC = () => {
  const navigate = useNavigate();
  const { id = "" } = useParams();

  const [item, setItem] = useState<NotificationItem | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getNotificationById(id), getAttendees()]).then(([n, a]) => {
      setItem(n);
      setAttendees(a);
      setLoading(false);
    });
  }, [id]);

  // Người nhận của thông báo kèm trạng thái xác nhận (chưa có thì "Chưa xác nhận")
  const recipients = useMemo(() => {
    if (!item) return [];
    return attendees
      .filter((a) => item.recipientIds.includes(a.id))
      .map((a) => ({
        ...a,
        confirm: item.confirms?.[a.id] ?? ("pending" as const),
      }));
  }, [item, attendees]);

  if (loading) return null;
  if (!item) return <p>Không tìm thấy thông báo</p>;

  return (
    <div className={pageStyles.page}>
      <h1 className="h1">Chi tiết thông báo</h1>

      <div className={styles.info}>
        <div className={styles.row}>
          <span className={styles.label}>Tiêu đề</span>
          <Input readOnly className={styles.field} value={item.title} onChange={() => undefined} />
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Hình thức</span>
          <Input
            readOnly
            className={styles.field}
            value={CHANNEL_LABEL[item.channel]}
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

      <div className={styles.actions}>
        <Button
          text="Đóng"
          primary={false}
          onClick={() => navigate(NOTIFICATION_ROUTES.list)}
        />
      </div>
    </div>
  );
};

export default NotificationDetail;
