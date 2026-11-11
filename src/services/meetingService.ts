/**
 * Service Lịch (lịch họp + lịch sự kiện) - hiện dùng mock data (lưu trong bộ nhớ, tải lại trang sẽ mất).
 * Khi có API: giữ nguyên tên hàm + kiểu trả về, chỉ thay phần thân bằng axios/fetch.
 */
import { MOCK_ATTENDEES, MOCK_EVENTS, MOCK_MEETINGS } from "../data/mockMeeting";
import { meetingFromForm } from "../utils/meeting";
import type { Attendee, EventType, Meeting, MeetingFormValues } from "../types/typesMeeting";

let db: Meeting[] = [...MOCK_MEETINGS, ...MOCK_EVENTS];

/** Giả lập độ trễ mạng */
const delay = <T,>(data: T, ms = 200): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(data), ms));

/** Danh sách khách hàng để chọn người tham dự */
export const getAttendees = (): Promise<Attendee[]> => delay(MOCK_ATTENDEES);

/** Danh sách lịch: không truyền type = cả lịch họp và lịch sự kiện */
export const getMeetings = (type?: EventType): Promise<Meeting[]> =>
  delay(db.filter((m) => !type || m.type === type));

/** Chi tiết 1 lịch (null nếu không có) */
export const getMeetingById = (id: string): Promise<Meeting | null> =>
  delay(db.find((m) => m.id === id) ?? null);

/** Thêm lịch họp / lịch sự kiện */
export const createMeeting = (values: MeetingFormValues, type: EventType): Promise<Meeting> => {
  const item = meetingFromForm(values, `${type[0]}${Date.now()}`, type);
  db = [...db, item];
  return delay(item);
};

/** Cập nhật lịch */
export const updateMeeting = (id: string, values: MeetingFormValues): Promise<Meeting | null> => {
  const prev = db.find((m) => m.id === id);
  if (!prev) return delay(null);
  const next = meetingFromForm(values, id, prev.type, prev);
  db = db.map((m) => (m.id === id ? next : m));
  return delay(next);
};

/** Hủy (xóa) lịch */
export const cancelMeeting = (id: string): Promise<boolean> => {
  db = db.filter((m) => m.id !== id);
  return delay(true);
};
