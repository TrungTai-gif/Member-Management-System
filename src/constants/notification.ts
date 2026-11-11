import type { StatusType } from "../components/Status/Status";
import { filterFields } from "./meeting";
import type { FilterKey } from "../types/typesMeeting";
import type {
  NotificationChannel,
  NotificationStatus,
  SendMode,
} from "../types/typesNotification";

export const channelLabel: Record<NotificationChannel, string> = {
  email: "Email",
  notification: "Notification",
};

export const channelOptions = (
  Object.keys(channelLabel) as NotificationChannel[]
).map((value) => ({ value, label: channelLabel[value] }));

export const channelFilterOptions = [
  { label: "Tất cả", value: "" },
  ...channelOptions,
];

export const sendModeOptions: { value: SendMode; label: string }[] = [
  { value: "now", label: "Ngay lập tức" },
  { value: "custom", label: "Tùy chọn" },
];

export const notificationStatusLabel: Record<NotificationStatus, string> = {
  unsent: "Chưa gửi",
  sent: "Đã gửi",
};

export const notificationStatusType: Record<NotificationStatus, StatusType> = {
  unsent: "error",
  sent: "success",
};

export const recipientFilterFields: { key: FilterKey; label: string }[] =
  filterFields.map((f) => (f.key === "scale" ? { ...f, label: "Quy mô" } : f));

export const notificationRoutes = {
  list: "/notifications",
  create: "/notifications/create",
  edit: (id: string) => `/notifications/${id}/edit`,
  detail: (id: string) => `/notifications/${id}`,
};

export const NOTIFICATION_PAGE_SIZE = 10;

export const editorFontSizes = [
  { label: "Nhỏ", value: "2" },
  { label: "Vừa", value: "3" },
  { label: "Lớn", value: "5" },
  { label: "Rất lớn", value: "6" },
];

export const editorColors = [
  "#333333",
  "#ff7506",
  "#803b03",
  "#c1393e",
  "#0bda06",
  "#0083b3",
];

