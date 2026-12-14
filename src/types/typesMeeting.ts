import type { MeetingAttendanceSummary } from "../services/generated";

/** Các kiểu dữ liệu của Lịch họp */

export type MeetingStatus = "ongoing" | "upcoming" | "ended"; // Đang diễn ra / Chưa diễn ra / Đã kết thúc
export type AttendeeConfirm = "joined" | "pending" | "declined"; // Tham gia / Chưa xác nhận / Không tham gia
export type EventType = "meeting" | "event"; // Lịch họp / Lịch sự kiện
export type FormMode = "create" | "edit";

export type Option = { value: string; label: string };

/** Người tham dự (khách hàng) */
export interface Attendee {
  id: string;
  code: string; // Mã khách hàng
  name: string;
  email: string;
  memberType: string; // Loại thành viên
  field: string; // Lĩnh vực
  market: string; // Thị trường
  targetCustomer: string; // Khách hàng mục tiêu
  scale: string; // Quy mô
  confirm?: AttendeeConfirm; // Chỉ có khi xem chi tiết
  isDeleted?: boolean;
  isActive?: boolean;
}

/** Lịch họp / lịch sự kiện dùng chung 1 cấu trúc (thời gian dạng ISO string) */
export interface Meeting {
  id: string;
  type: EventType; // meeting: lịch họp, event: lịch sự kiện
  host: string;
  title: string;
  content: string;
  location: string;
  start: string;
  end?: string;
  programCode?: string;
  attendeeIds: string[];
  extraEmails: string[]; // Email ngoài danh sách ("Khác")
  confirms?: Record<string, AttendeeConfirm>; // Xác nhận theo id người tham dự
  externalGuestConfirms?: Record<string, AttendeeConfirm>; // Xác nhận của khách ngoài theo email (lowercase)
  participantDetails?: Record<string, Partial<Attendee>>; // Thông tin người tham dự kèm trong chi tiết lịch
  attendanceSummary?: MeetingAttendanceSummary;
}

/** Sự kiện hiển thị trên lịch tháng */
export interface CalendarEvent {
  id: string;
  title: string;
  type: EventType;
  start: string;
  end?: string;
}

/** Các cột dùng để lọc người tham dự */
export type FilterKey =
  "memberType" | "field" | "market" | "targetCustomer" | "scale";
export type AttendeeFilters = Record<FilterKey, string>;

/** Email ngoài danh sách trong form (checked = có mời) */
export interface ExtraEmail {
  value: string;
  checked: boolean;
}

/** Dữ liệu form Thêm / Sửa lịch họp */
export interface MeetingFormValues {
  host: string;
  title: string;
  programCode: string;
  content: string;
  location: string;
  startHour: string;
  startMinute: string;
  startDate: string; // yyyy-mm-dd
  endHour: string;
  endMinute: string;
  endDate: string;
  attendeeIds: string[];
  extraEmails: ExtraEmail[];
}
