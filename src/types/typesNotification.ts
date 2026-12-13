/** Các kiểu dữ liệu của Thông báo */
import type { AttendeeConfirm, ExtraEmail } from "./typesMeeting";

/** Chi tiết từng người nhận trong response chi tiết thông báo */
export interface NotificationRecipientDetail {
  memberCode?: string | null;
  memberName?: string | null;
  email?: string | null;
  memberTypeLabel?: string | null;
  memberType?: string | null;
  participationStatus?: string | null;
  participationRespondedAt?: string | null;
  isDeleted?: boolean;
  isActive?: boolean;
  emailStatus?: string | null;
  emailErrorMessage?: string | null;
}

/** Các field mới trên NotificationRecipientLog */
export interface NotificationRecipientLogDetail {
  emailStatus?: string | null;
  emailErrorMessage?: string | null;
  isDeleted?: boolean;
  isActive?: boolean;
  memberType?: string | null;
  memberTypeLabel?: string | null;
}

//khai báo cấu trúc dữ liệu BE
export interface NotificationDto {
  id: number;
  title: string;
  programCode: string | null;
  channel: NotificationChannel;
  sendAt: string;
  content: string;
  recipientIds: string[] | null;
  recipientDetails?: NotificationRecipientDetail[] | null;
  creator: string;
  createdAt: string;
  status: string;
  externalEmails?: string[] | null;
  totalRecipients?: number;
  sentCount?: number;
  failedCount?: number;
  pendingCount?: number;
  badgeColor?: string | null;
  statusText?: string | null;
}

export type NotificationChannel = "email" | "notification"; // Hình thức gửi
export type NotificationStatus = "unsent" | "sent"; // Chưa gửi / Đã gửi
export type SendMode = "now" | "custom"; // Ngay lập tức / Tùy chọn
export type NotificationFormMode = "create" | "edit";

/** Một thông báo */
export interface NotificationItem {
  id: string;
  title: string;
  programCode?: string; // Mã chương trình (không bắt buộc)
  channel: NotificationChannel;
  sendAt: string; // Thời gian gửi (ISO string)
  content: string; // Nội dung (HTML từ trình soạn thảo)
  recipientIds: string[]; // Id khách hàng nhận (dùng lại Attendee của Lịch)
  recipientDetails?: NotificationRecipientDetail[]; // Chi tiết người nhận BE trả sẵn (kể cả hội viên đã xóa)
  extraEmails: string[]; // Email ngoài danh sách ("Khác")
  confirms?: Record<string, AttendeeConfirm>; // Xác nhận tham gia theo id người nhận
  creator: string; // Người tạo
  createdAt: string; // Ngày tạo (ISO string)
  status: NotificationStatus;
  rawStatus?: string;
  badgeColor?: string | null;
  statusText?: string | null;
  totalRecipients?: number;
  sentCount?: number;
  failedCount?: number;
  pendingCount?: number;
}

/** Dữ liệu form Thêm / Sửa thông báo */
export interface NotificationFormValues {
  title: string;
  programCode: string;
  channel: NotificationChannel;
  sendMode: SendMode;
  sendHour: string;
  sendMinute: string;
  sendDate: string; // yyyy-mm-dd
  content: string; // HTML
  recipientIds: string[];
  extraEmails: ExtraEmail[];
}
