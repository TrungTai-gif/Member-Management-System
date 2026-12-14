/** Các hàm xử lý nghiệp vụ Thông báo dùng chung */
import {
  buildDateTime,
  formatDate,
  formatTime,
  splitDateTime,
  toDateKey,
} from "./date";
import { hasHtmlText } from "./sanitizeHtml";
import { isBlank } from "./validate/validateCommon";
import { validateExtraEmails } from "./validate/validateCalendar";
import { isValidNotificationEmail } from "./validate/validateNotification";
import type { ExtraEmail } from "../types/typesMeeting";
import type {
  NotificationFormMode,
  NotificationFormValues,
  NotificationDto,
  NotificationItem,
  NotificationStatus,
  SendMode,
} from "../types/typesNotification";

/** 10:00  24/06/2022 (giờ trước, ngày sau, cách nhau 2 khoảng trắng như thiết kế) */
export const formatSendTime = (d: Date | string): string => {
  const time = formatTime(d);
  const date = formatDate(d);
  return time && date ? `${time}  ${date}` : "";
};

/** Tổng số người nhận = khách hàng được chọn + email ngoài danh sách */
export const getRecipientCount = (n: NotificationItem): number =>
  (n.recipientIds?.length ?? 0) + (n.extraEmails?.length ?? 0);

export const getNotificationDisplayStatus = (
  notification: NotificationItem,
  now: number,
): NotificationStatus => {
  if (notification.status === "sent") return "sent";
  const sendTime = Date.parse(notification.sendAt);
  return Number.isFinite(sendTime) && now > sendTime ? "sent" : "unsent";
};

const LOCKED_NOTIFICATION_STATUSES = new Set([
  "sending",
  "sent",
  "partialfailed",
  "failed",
]);

/** Chỉ thông báo đang ở trạng thái Pending (Chờ gửi) và chưa từng gửi mới được Sửa/Xóa */
export const isNotificationPending = (
  notification: NotificationItem,
  now: number = Date.now(),
): boolean => {
  const raw = notification.rawStatus?.trim().toLowerCase();
  if (raw && (LOCKED_NOTIFICATION_STATUSES.has(raw) || raw !== "pending")) {
    return false;
  }
  if ((notification.sentCount ?? 0) > 0 || (notification.failedCount ?? 0) > 0) {
    return false;
  }
  return getNotificationDisplayStatus(notification, now) === "unsent";
};

/** Giờ và phút chỉ gồm 1-2 chữ số, không nhận khoảng trắng hay cách viết số khác (0x10, 1e1, +5) */
const TIME_PART_REGEX = /^\d{1,2}$/;

const isInRange = (value: string, max: number): boolean =>
  TIME_PART_REGEX.test(value) && Number(value) <= max;

const isValidTime = (h: string, m: string) =>
  isInRange(h, 23) && isInRange(m, 59);

/** Ngày yyyy-mm-dd có thật trên lịch (không nhận 30/02, tháng 13...) */
const isRealDate = (value: string): boolean => {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  return (
    year > 0 &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

/** Kiểm tra riêng giờ hoặc phút khi nhấn Enter (trả về "" nếu hợp lệ) */
export const validateTimePart = (
  part: "hour" | "minute",
  value: string,
): string => {
  const max = part === "hour" ? 23 : 59;
  const label = part === "hour" ? "giờ (0-23)" : "phút (0-59)";
  return isInRange(value, max) ? "" : `Vui lòng nhập ${label}`;
};

/** Giờ / phút / ngày của thời điểm hiện tại (dùng khi chọn "Ngay lập tức") */
export const getNowParts = () => {
  const { date, hour, minute } = splitDateTime(new Date());
  return { sendDate: date, sendHour: hour, sendMinute: minute };
};

/** Giá trị mặc định của form Thêm */
export const createEmptyNotificationForm = (): NotificationFormValues => ({
  title: "",
  programCode: "",
  channel: "email",
  sendMode: "now",
  ...getNowParts(),
  content: "",
  recipientIds: [],
  extraEmails: [{ value: "", checked: false }],
});

/** Chuyển thông báo hiện có sang giá trị khởi tạo cho form Chỉnh sửa */
export const toNotificationFormValues = (
  item: NotificationItem,
): NotificationFormValues => {
  const { date, hour, minute } = splitDateTime(item.sendAt);
  const nowParts = getNowParts();
  return {
    title: item.title,
    programCode: item.programCode ?? "",
    channel: item.channel,
    sendMode: "custom",
    sendDate: date || nowParts.sendDate,
    sendHour: hour || nowParts.sendHour,
    sendMinute: minute || nowParts.sendMinute,
    content: item.content,
    recipientIds: [...(item.recipientIds ?? [])],
    extraEmails:
      item.extraEmails && item.extraEmails.length > 0
        ? item.extraEmails.map((email) => ({ value: email, checked: true }))
        : [{ value: "", checked: false }],
  };
};

/** Đổi sendMode: "now" lấy giờ hiện tại, "custom" để trống giờ/phút cho người dùng nhập */
export const applySendMode = (
  v: NotificationFormValues,
  sendMode: SendMode,
): NotificationFormValues =>
  sendMode === "now"
    ? { ...v, sendMode, ...getNowParts() }
    : {
        ...v,
        sendMode,
        sendHour: "",
        sendMinute: "",
        sendDate: toDateKey(new Date()),
      };

/** Các email "Khác" đã tick và có nhập */
export const getCheckedEmails = (emails: ExtraEmail[]): string[] =>
  emails
    .filter((e) => e.checked && typeof e.value === "string" && e.value.trim())
    .map((e) => e.value.trim());

/** Kiểm tra form, trả về object lỗi theo tên field (rỗng = hợp lệ) */
export const validateNotificationForm = (
  v: NotificationFormValues,
  _mode: NotificationFormMode,
): Record<string, string> => {
  const errors: Record<string, string> = {};

  if (isBlank(v.title)) errors.title = "Vui lòng nhập tiêu đề thông báo";
  else if (v.title.trim().length > 120)
    errors.title = "Tiêu đề không được vượt quá 120 ký tự.";
  if (!v.programCode.trim())
    errors.programCode = "Vui lòng chọn/nhập mã chương trình";

  if (v.sendMode === "custom") {
    if (
      !v.sendDate ||
      !isValidTime(v.sendHour, v.sendMinute) ||
      !isRealDate(v.sendDate)
    ) {
      errors.sendTime =
        "Vui lòng nhập giờ (0-23), phút (0-59) và ngày gửi hợp lệ";
    } else {
      // Đặt lịch gửi: không được ở quá khứ (so theo phút)
      const now = new Date();
      now.setSeconds(0, 0);
      if (buildDateTime(v.sendDate, v.sendHour, v.sendMinute) < now) {
        errors.sendTime = "Thời gian gửi phải từ hiện tại trở đi";
      }
    }
  }

  if (!hasHtmlText(v.content))
    errors.content = "Vui lòng nhập nội dung thông báo";

  const extraEmailError = validateExtraEmails(
    v.extraEmails,
    isValidNotificationEmail,
  );
  if (extraEmailError) {
    errors.extraEmails = extraEmailError;
  } else if (
    v.recipientIds.length === 0 &&
    getCheckedEmails(v.extraEmails).length === 0
  ) {
    errors.recipients = "Vui lòng chọn ít nhất một người nhận";
  }

  return errors;
};

export const buildNotificationPayload = (
  v: NotificationFormValues,
  creator: string,
  id = 0,
): NotificationDto => {
  const now = new Date();
  const immediate = v.sendMode === "now";
  const sendAt = immediate
    ? now
    : buildDateTime(v.sendDate, v.sendHour, v.sendMinute);

  const externalEmails = getCheckedEmails(v.extraEmails);
  return {
    id,
    title: v.title.trim(),
    programCode: v.programCode.trim() || null,
    channel: v.channel,
    sendAt: sendAt.toISOString(),
    content: v.content,
    recipientIds: Array.from(
      new Set(v.recipientIds.map((id) => id.trim()).filter(Boolean)),
    ),
    ...(externalEmails.length > 0 ? { externalEmails } : {}),
    creator: creator.trim(),
    createdAt: now.toISOString(),
    status: "Pending",
  };
};
