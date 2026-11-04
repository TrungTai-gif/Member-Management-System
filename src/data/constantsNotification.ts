import type { StatusType } from "../components/Status/Status";
import { FILTER_FIELDS } from "./constantsMeeting";
import type { FilterKey } from "../types/typesMeeting";
import type {
  NotificationChannel,
  NotificationStatus,
  SendMode,
} from "../types/typesNotification";

/** Hình thức gửi -> nhãn */
export const CHANNEL_LABEL: Record<NotificationChannel, string> = {
  email: "Email",
  notification: "Notification",
};

/** Option cho Radio "Hình thức" */
export const CHANNEL_OPTIONS = (
  Object.keys(CHANNEL_LABEL) as NotificationChannel[]
).map((value) => ({ value, label: CHANNEL_LABEL[value] }));

/** Option cho Radio "Thời gian gửi" */
export const SEND_MODE_OPTIONS: { value: SendMode; label: string }[] = [
  { value: "now", label: "Ngay lập tức" },
  { value: "custom", label: "Tùy chọn" },
];

/** Trạng thái thông báo -> nhãn + màu (dùng cho Status) */
export const NOTIFICATION_STATUS_LABEL: Record<NotificationStatus, string> = {
  unsent: "Chưa gửi",
  sent: "Đã gửi",
};
export const NOTIFICATION_STATUS_TYPE: Record<NotificationStatus, StatusType> =
  {
    unsent: "error",
    sent: "success",
  };

/** Các Filter của danh sách: "Tất cả" + từng hình thức (Filter nhận mảng chuỗi) */
export const ALL_CHANNELS = "Tất cả";
export const CHANNEL_FILTERS = [
  ALL_CHANNELS,
  ...Object.values(CHANNEL_LABEL),
];

/** Các Filter lọc người nhận (giống Lịch, riêng nhãn cuối theo thiết kế là "Quy mô") */
export const RECIPIENT_FILTER_FIELDS: { key: FilterKey; label: string }[] =
  FILTER_FIELDS.map((f) =>
    f.key === "scale" ? { ...f, label: "Quy mô" } : f,
  );

/** Đường dẫn các trang Thông báo (khai báo 1 chỗ để đổi dễ) */
export const NOTIFICATION_ROUTES = {
  list: "/notifications",
  create: "/notifications/create",
  edit: (id: string) => `/notifications/${id}/edit`,
  detail: (id: string) => `/notifications/${id}`,
};

export const NOTIFICATION_PAGE_SIZE = 10;

/** Cỡ chữ cho nút đổi cỡ chữ của trình soạn thảo (giá trị của execCommand fontSize) */
export const EDITOR_FONT_SIZES = [
  { label: "Nhỏ", value: "2" },
  { label: "Vừa", value: "3" },
  { label: "Lớn", value: "5" },
  { label: "Rất lớn", value: "6" },
];

/** Bảng màu chữ của trình soạn thảo */
export const EDITOR_COLORS = [
  "#333333",
  "#ff7506",
  "#803b03",
  "#c1393e",
  "#0bda06",
  "#0083b3",
];
