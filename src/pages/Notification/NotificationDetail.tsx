import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import styles from "./NotificationDetail.module.css";
import pageStyles from "./NotificationPage.module.css";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import LoadingState from "../../components/LoadingState/LoadingState";
import Status from "../../components/Status/Status";
import Table, { type TableColumn } from "../../components/Table/Table";
import NotificationRecipientTable from "../../features/Notification/NotificationRecipientTable/NotificationRecipientTable";
import { channelLabel, notificationRoutes } from "../../constants/notification";
import { useSafeBack } from "../../hooks/useSafeBack";
import { getNotificationRecipients } from "../../services/apiNotificationRecipient";
import {
  getNotificationById,
  getNotificationRecipients as getNotificationDeliveryLogs,
  retryFailedNotification,
} from "../../services/apiNotification";
import type { NotificationRecipientLog } from "../../services/generated";
import { formatSendTime } from "../../utils/notification";
import { sanitizeHtml } from "../../utils/sanitizeHtml";
import { toast } from "../../utils/toast";
import type { Attendee, AttendeeConfirm } from "../../types/typesMeeting";
import type { NotificationItem } from "../../types/typesNotification";

/** Ánh xạ trạng thái xác nhận tham gia từ BE (Confirmed/Declined/Unconfirmed) sang AttendeeConfirm của UI */
const mapParticipationStatus = (status?: string | null): AttendeeConfirm => {
  switch (status?.trim().toLowerCase()) {
    case "confirmed":
    case "joined":
      return "joined";
    case "declined":
      return "declined";
    default:
      return "pending";
  }
};

/** Trang Chi tiết thông báo (chỉ xem): thông tin chung + danh sách người nhận và trạng thái xác nhận */
const NotificationDetail: React.FC = () => {
  const goBack = useSafeBack(notificationRoutes.list);
  const { id = "" } = useParams();

  const [item, setItem] = useState<NotificationItem | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [deliveryLogs, setDeliveryLogs] = useState<NotificationRecipientLog[]>([]);
  const [retrying, setRetrying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setItem(null);
    setDeliveryLogs([]);
    Promise.all([
      getNotificationById(id, controller.signal),
      getNotificationRecipients(controller.signal),
    ])
      .then(async ([n, a]) => {
        if (controller.signal.aborted) return;
        setItem(n);
        setAttendees(a);
        if (n) {
          const logs = await getNotificationDeliveryLogs(
            id,
            undefined,
            controller.signal,
          ).catch(() => []);
          if (!controller.signal.aborted) {
            setDeliveryLogs(logs);
          }
        }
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
    const logByCode = new Map<string, NotificationRecipientLog>();
    deliveryLogs.forEach((log) => {
      const key = log.recipientCode?.trim().toLowerCase();
      if (!key) return;
      const existing = logByCode.get(key);
      if (
        !existing ||
        (log.participationStatus &&
          log.participationStatus.trim().toLowerCase() !== "unconfirmed")
      ) {
        logByCode.set(key, log);
      }
    });

    return item.recipientIds.map((recipientId): Attendee => {
      const matchedAttendee = byId.get(recipientId);
      const log = logByCode.get(recipientId.trim().toLowerCase());
      const confirm = log
        ? mapParticipationStatus(log.participationStatus)
        : item.confirms?.[recipientId];

      return {
        ...(matchedAttendee ?? {
          id: recipientId,
          code: recipientId,
          name: log?.recipientName?.trim() || "Chưa có thông tin khách hàng",
          email: log?.email || "",
          memberType: "",
          field: "",
          market: "",
          targetCustomer: "",
          scale: "",
        }),
        confirm,
      };
    });
  }, [item, attendees, deliveryLogs]);

  const logColumns = useMemo<TableColumn<NotificationRecipientLog>[]>(
    () => [
      {
        key: "index",
        title: "STT",
        width: "6%",
        align: "center",
        render: (_v, _r, index) => index + 1,
      },
      {
        key: "email",
        title: "Email",
        width: "30%",
        render: (_v, log) => (
          <span>
            {log.email || "—"}
            {log.isExternal && (
              <span className={styles.externalTag}> (Ngoài HT)</span>
            )}
          </span>
        ),
      },
      {
        key: "recipient",
        title: "Người nhận",
        width: "22%",
        render: (_v, log) => log.recipientName || log.recipientCode || "—",
      },
      {
        key: "status",
        title: "Trạng thái",
        width: "16%",
        render: (_v, log) => (
          <Status
            text={
              log.status === "Sent"
                ? "Đã gửi"
                : log.status === "Failed"
                  ? "Thất bại"
                  : "Chờ gửi"
            }
            status={
              log.status === "Sent"
                ? "success"
                : log.status === "Failed"
                  ? "error"
                  : "warning"
            }
          />
        ),
      },
      {
        key: "detail",
        title: "Chi tiết lỗi / Thời gian",
        width: "26%",
        render: (_v, log) =>
          log.errorMessage ? (
            <span className={styles.logError}>{log.errorMessage}</span>
          ) : log.sentAt ? (
            new Intl.DateTimeFormat("vi-VN", {
              timeZone: "Asia/Ho_Chi_Minh",
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }).format(new Date(log.sentAt))
          ) : (
            "—"
          ),
      },
    ],
    [],
  );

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

      {deliveryLogs.length > 0 && (
        <div className={styles.recipients}>
          <div className={styles.logsHeader}>
            <h2 className={styles.section}>
              Lịch sử gửi Email ({item.statusText || `${deliveryLogs.length} người nhận`})
            </h2>
            {deliveryLogs.some((l) => l.status === "Failed") && (
              <Button
                text="Gửi lại người lỗi"
                primary
                loading={retrying}
                className={styles.retryButton}
                onClick={async () => {
                  if (!item || retrying) return;
                  setRetrying(true);
                  try {
                    const res = await retryFailedNotification(item.id);
                    toast.success(
                      `Đã gửi lại: ${res.newlySucceededCount ?? 0} thành công, còn ${res.failedCount ?? 0} lỗi.`,
                    );
                    const updatedLogs = await getNotificationDeliveryLogs(item.id);
                    setDeliveryLogs(updatedLogs);
                  } catch {
                    toast.error("Không thể gửi lại email lỗi.");
                  } finally {
                    setRetrying(false);
                  }
                }}
              />
            )}
          </div>
          <Table<NotificationRecipientLog>
            columns={logColumns}
            data={deliveryLogs}
            rowKey={(log) =>
              String(log.id ?? `${log.email ?? ""}-${log.recipientCode ?? ""}`)
            }
            className={styles.logsTable}
          />
        </div>
      )}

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
