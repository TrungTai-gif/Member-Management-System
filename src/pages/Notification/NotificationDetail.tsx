import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import styles from "./NotificationDetail.module.css";
import pageStyles from "./NotificationPage.module.css";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import LoadingState from "../../components/LoadingState/LoadingState";
import Status from "../../components/Status/Status";
import Table, { type TableColumn } from "../../components/Table/Table";
import NotificationRecipientTable, {
  type NotificationRecipientRow,
} from "../../features/Notification/NotificationRecipientTable/NotificationRecipientTable";
import MemberStatusTag from "../../features/MembershipFee/MemberStatusTag";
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
import type {
  NotificationItem,
  NotificationRecipientLogDetail,
} from "../../types/typesNotification";

type NotificationRecipientLogItem = NotificationRecipientLog &
  NotificationRecipientLogDetail;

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
  const [deliveryLogs, setDeliveryLogs] = useState<NotificationRecipientLogItem[]>([]);
  const [retrying, setRetrying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setItem(null);
    setAttendees([]);
    setDeliveryLogs([]);
    getNotificationById(id, controller.signal)
      .then(async (n) => {
        if (controller.signal.aborted) return;
        setItem(n);
        if (!n) return;

        // BE trả sẵn recipientDetails (gồm cả hội viên đã xóa) thì không cần tra cứu lại danh sách active.
        const hasRecipientDetails =
          Array.isArray(n.recipientDetails) &&
          (n.recipientDetails.length > 0 || n.recipientIds.length === 0);

        const [a, logs] = await Promise.all([
          hasRecipientDetails
            ? Promise.resolve<Attendee[]>([])
            : getNotificationRecipients(controller.signal),
          getNotificationDeliveryLogs(id, undefined, controller.signal).catch(
            () => [],
          ),
        ]);
        if (controller.signal.aborted) return;
        setAttendees(a);
        setDeliveryLogs(logs as NotificationRecipientLogItem[]);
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

  const recipients = useMemo<NotificationRecipientRow[]>(() => {
    if (!item) return [];
    const logByCode = new Map<string, NotificationRecipientLogItem>();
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

    const hasRecipientDetails =
      Array.isArray(item.recipientDetails) &&
      (item.recipientDetails.length > 0 || item.recipientIds.length === 0);

    if (hasRecipientDetails && item.recipientDetails) {
      return item.recipientDetails.map((detail, index): NotificationRecipientRow => {
        const code = detail.memberCode?.trim() || "";
        const log = code ? logByCode.get(code.toLowerCase()) : undefined;
        const participation = detail.participationStatus ?? log?.participationStatus;
        return {
          id: code ? `${code}__${index}` : `recipient-${index}`,
          code: code || "--",
          name: detail.memberName?.trim() || "--",
          email: detail.email?.trim() || log?.email || "",
          memberType:
            detail.memberTypeLabel?.trim() ||
            detail.memberType?.trim() ||
            log?.memberTypeLabel?.trim() ||
            log?.memberType?.trim() ||
            "",
          confirm: mapParticipationStatus(participation),
          isDeleted: detail.isDeleted === true || log?.isDeleted === true,
          isActive: detail.isActive !== false && log?.isActive !== false,
          emailStatus:
            detail.emailStatus ??
            log?.emailStatus ??
            log?.status ??
            (item.channel === "notification" && item.status === "sent"
              ? "Sent"
              : null),
          emailErrorMessage:
            detail.emailErrorMessage ??
            log?.emailErrorMessage ??
            log?.errorMessage ??
            null,
        };
      });
    }

    const byId = new Map(attendees.map((attendee) => [attendee.id, attendee]));
    return item.recipientIds.map((recipientId): NotificationRecipientRow => {
      const matchedAttendee = byId.get(recipientId);
      const log = logByCode.get(recipientId.trim().toLowerCase());
      const confirm = log
        ? mapParticipationStatus(log.participationStatus)
        : item.confirms?.[recipientId];

      return {
        id: recipientId,
        code: matchedAttendee?.code || recipientId,
        name:
          matchedAttendee?.name ||
          log?.recipientName?.trim() ||
          "Chưa có thông tin khách hàng",
        email: matchedAttendee?.email || log?.email || "",
        memberType:
          matchedAttendee?.memberType || log?.memberTypeLabel?.trim() || "",
        confirm,
        isDeleted: log?.isDeleted === true,
        isActive: log?.isActive !== false,
        emailStatus:
          log?.emailStatus ??
          log?.status ??
          (item.channel === "notification" && item.status === "sent"
            ? "Sent"
            : null),
        emailErrorMessage:
          log?.emailErrorMessage ?? log?.errorMessage ?? null,
      };
    });
  }, [item, attendees, deliveryLogs]);

  const logColumns = useMemo<TableColumn<NotificationRecipientLogItem>[]>(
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
        width: "24%",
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
        width: "34%",
        render: (_v, log) => {
          const recipientLabel = log.recipientName || log.recipientCode || "—";
          return (
            <span className={styles.logNameCell}>
              <span className={styles.logNameText} title={recipientLabel}>
                {recipientLabel}
              </span>
              <MemberStatusTag
                isDeleted={log.isDeleted === true}
                isActive={log.isActive !== false}
              />
            </span>
          );
        },
      },
      {
        key: "status",
        title: "Trạng thái",
        width: "14%",
        render: (_v, log) => {
          const effectiveStatus = log.emailStatus || log.status;
          return (
            <Status
              text={
                effectiveStatus === "Sent"
                  ? "Đã gửi"
                  : effectiveStatus === "Failed"
                    ? "Thất bại"
                    : effectiveStatus === "SkippedDuplicate"
                      ? "Bỏ qua (trùng)"
                      : "Chờ gửi"
              }
              status={
                effectiveStatus === "Sent"
                  ? "success"
                  : effectiveStatus === "Failed"
                    ? "error"
                    : "warning"
              }
            />
          );
        },
      },
      {
        key: "detail",
        title: "Chi tiết lỗi / Thời gian",
        width: "22%",
        render: (_v, log) => {
          const effectiveStatus = log.emailStatus || log.status;
          const note =
            log.emailErrorMessage?.trim() || log.errorMessage?.trim() || "";
          if (effectiveStatus === "SkippedDuplicate") {
            const skippedText = note || "Bỏ qua gửi email do trùng địa chỉ.";
            return (
              <span className={styles.logSkipped} title={skippedText}>
                {skippedText}
              </span>
            );
          }
          if (note) {
            return (
              <span className={styles.logError} title={note}>
                {note}
              </span>
            );
          }
          return log.sentAt
            ? new Intl.DateTimeFormat("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }).format(new Date(log.sentAt))
            : "—";
        },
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
          <Table<NotificationRecipientLogItem>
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
