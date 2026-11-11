/**
 * Service Thông báo - hiện dùng mock data (lưu trong bộ nhớ, tải lại trang sẽ mất).
 * Khi có API: giữ nguyên tên hàm + kiểu trả về, chỉ thay phần thân bằng axios/fetch.
 * Danh sách khách hàng (người nhận) dùng chung getAttendees của meetingService.
 */
import { MOCK_NOTIFICATIONS } from "../data/mockNotification";
import { notificationFromForm } from "../utils/notification";
import type {
  NotificationFormValues,
  NotificationItem,
} from "../types/typesNotification";

let db: NotificationItem[] = [...MOCK_NOTIFICATIONS];

/** Giả lập độ trễ mạng */
const delay = <T,>(data: T, ms = 200): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(data), ms));

/** Danh sách thông báo */
export const getNotifications = (): Promise<NotificationItem[]> => delay([...db]);

/** Chi tiết 1 thông báo (null nếu không có) */
export const getNotificationById = (id: string): Promise<NotificationItem | null> =>
  delay(db.find((n) => n.id === id) ?? null);

/** Thêm thông báo */
export const createNotification = (
  values: NotificationFormValues,
): Promise<NotificationItem> => {
  const item = notificationFromForm(values, `n${Date.now()}`);
  db = [item, ...db];
  return delay(item);
};

/** Cập nhật thông báo */
export const updateNotification = (
  id: string,
  values: NotificationFormValues,
): Promise<NotificationItem | null> => {
  const prev = db.find((n) => n.id === id);
  if (!prev) return delay(null);
  const next = notificationFromForm(values, id, prev);
  db = db.map((n) => (n.id === id ? next : n));
  return delay(next);
};

/** Xóa thông báo */
export const deleteNotification = (id: string): Promise<boolean> => {
  db = db.filter((n) => n.id !== id);
  return delay(true);
};
