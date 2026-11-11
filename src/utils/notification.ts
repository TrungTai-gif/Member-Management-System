/** Các hàm xử lý nghiệp vụ Thông báo dùng chung */
import {
  buildDateTime,
  formatDate,
  formatTime,
  splitDateTime,
  toDateKey,
} from "./date";
import { isValidNotificationEmail } from "./validate/validateNotification";
import { validateExtraEmails } from "./validate/validateCalendar";
import { hasHtmlText } from "./sanitizeHtml";
import type { ExtraEmail } from "../types/typesMeeting";
import type {
  NotificationFormMode,
  NotificationFormValues,
  NotificationItem,
  SendMode,
} from "../types/typesNotification";

/** 10:00  24/06/2022 (giờ trước, ngày sau, cách nhau 2 khoảng trắng như thiết kế) */
export const formatSendTime = (d: Date | string): string =>
  `${formatTime(d)}  ${formatDate(d)}`;

/** Tổng số người nhận = khách hàng được chọn + email ngoài danh sách */
export const getRecipientCount = (n: NotificationItem): number =>
  n.recipientIds.length + n.extraEmails.length;

const isValidTime = (h: string, m: string) => {
  const hh = Number(h);
  const mm = Number(m);
  return (
    h !== "" &&
    m !== "" &&
    Number.isInteger(hh) &&
    hh >= 0 &&
    hh <= 23 &&
    Number.isInteger(mm) &&
    mm >= 0 &&
    mm <= 59
  );
};

/** Kiểm tra riêng giờ hoặc phút khi nhấn Enter (trả về "" nếu hợp lệ) */
export const validateTimePart = (
  part: "hour" | "minute",
  value: string,
): string => {
  const n = Number(value);
  const max = part === "hour" ? 23 : 59;
  const label = part === "hour" ? "giờ (0-23)" : "phút (0-59)";
  return value !== "" && Number.isInteger(n) && n >= 0 && n <= max
    ? ""
    : `Vui lòng nhập ${label}`;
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

/** Đổi NotificationItem thành giá trị form Sửa */
export const formFromNotification = (
  n: NotificationItem,
): NotificationFormValues => {
  const s = splitDateTime(n.sendAt);
  return {
    title: n.title,
    programCode: n.programCode ?? "",
    channel: n.channel,
    sendMode: "custom",
    sendHour: s.hour,
    sendMinute: s.minute,
    sendDate: s.date,
    content: n.content,
    recipientIds: n.recipientIds,
    extraEmails: [
      ...n.extraEmails.map((value) => ({ value, checked: true })),
      { value: "", checked: false },
    ],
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
  emails.filter((e) => e.checked && e.value.trim()).map((e) => e.value.trim());

/** Kiểm tra form, trả về object lỗi theo tên field (rỗng = hợp lệ) */
export const validateNotificationForm = (
  v: NotificationFormValues,
  _mode: NotificationFormMode,
): Record<string, string> => {
  const errors: Record<string, string> = {};

  if (!v.title.trim()) errors.title = "Vui lòng nhập tiêu đề thông báo";
  if (!v.programCode.trim())
    errors.programCode = "Vui lòng chọn/nhập mã chương trình";

  if (v.sendMode === "custom") {
    if (!v.sendDate || !isValidTime(v.sendHour, v.sendMinute)) {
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

/**
 * Đổi dữ liệu form thành NotificationItem (dùng khi lưu).
 * prev = thông báo cũ khi sửa: giữ người tạo, ngày tạo.
 */
export const notificationFromForm = (
  v: NotificationFormValues,
  id: string,
  prev?: NotificationItem,
): NotificationItem => {
  const now = new Date();
  const immediate = v.sendMode === "now";
  const sendAt = immediate
    ? now
    : buildDateTime(v.sendDate, v.sendHour, v.sendMinute);

  return {
    ...prev,
    id,
    title: v.title.trim(),
    programCode: v.programCode.trim() || undefined,
    channel: v.channel,
    sendAt: sendAt.toISOString(),
    content: v.content,
    recipientIds: v.recipientIds,
    extraEmails: getCheckedEmails(v.extraEmails),
    creator: prev?.creator ?? "Người dùng 1",
    createdAt: prev?.createdAt ?? now.toISOString(),
    // Gửi ngay -> Đã gửi; hẹn giờ -> Chưa gửi
    status: immediate ? "sent" : "unsent",
  };
};
