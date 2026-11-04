import type { StatusType } from "../components/Status/Status";
import type {
  AttendeeConfirm,
  AttendeeFilters,
  EventType,
  FilterKey,
  MeetingStatus,
  Option,
} from "../types/typesMeeting";

/** Trạng thái lịch họp -> nhãn + màu (dùng cho DotLabel) */
export const MEETING_STATUS_LABEL: Record<MeetingStatus, string> = {
  ongoing: "Đang diễn ra",
  upcoming: "Chưa diễn ra",
  ended: "Đã kết thúc",
};
export const MEETING_STATUS_TYPE: Record<MeetingStatus, StatusType> = {
  ongoing: "success",
  upcoming: "warning",
  ended: "error",
};

/** Xác nhận tham gia -> nhãn + màu (dùng cho Status) */
export const CONFIRM_LABEL: Record<AttendeeConfirm, string> = {
  joined: "Tham gia",
  pending: "Chưa xác nhận",
  declined: "Không tham gia",
};
export const CONFIRM_TYPE: Record<AttendeeConfirm, StatusType> = {
  joined: "success",
  pending: "warning",
  declined: "error",
};

/** Loại sự kiện trên lịch -> nhãn + màu chấm */
export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  meeting: "Lịch họp",
  event: "Lịch sự kiện",
};
export const EVENT_TYPE_STATUS: Record<EventType, StatusType> = {
  meeting: "success",
  event: "warning",
};

/** Tiêu đề các thứ trong tuần (bắt đầu từ Thứ 2) */
export const WEEKDAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

/** Tháng 01 - 12 cho Select */
export const MONTH_OPTIONS: Option[] = Array.from({ length: 12 }, (_, i) => {
  const m = String(i + 1).padStart(2, "0");
  return { value: String(i + 1), label: m };
});

/** Thời lượng mặc định khi lịch họp chưa có giờ kết thúc (1 giờ) */
export const DEFAULT_DURATION_MS = 60 * 60 * 1000;

/** Các Select lọc người tham dự */
export const FILTER_FIELDS: { key: FilterKey; label: string }[] = [
  { key: "memberType", label: "Loại thành viên" },
  { key: "field", label: "Lĩnh vực" },
  { key: "market", label: "Thị trường" },
  { key: "targetCustomer", label: "Khách hàng mục tiêu" },
  { key: "scale", label: "Quy mô doanh nghiệp" },
];

export const EMPTY_FILTERS: AttendeeFilters = {
  memberType: "",
  field: "",
  market: "",
  targetCustomer: "",
  scale: "",
};

/** Các cột của bảng người tham dự */
export const ATTENDEE_COLUMNS: { key: "code" | "name" | "email" | FilterKey; label: string }[] = [
  { key: "code", label: "Mã Khách hàng" },
  { key: "name", label: "Tên Khách hàng" },
  { key: "email", label: "Email" },
  { key: "memberType", label: "Loại thành viên" },
  { key: "field", label: "Lĩnh vực" },
  { key: "market", label: "Thị trường" },
  { key: "targetCustomer", label: "Khách hàng mục tiêu" },
  { key: "scale", label: "Quy mô" },
];

/** Chữ hiển thị theo loại: lịch họp / lịch sự kiện (form, modal, nút thêm...) */
export const EVENT_KIND_TEXT: Record<
  EventType,
  {
    host: string; // Nhãn người chủ trì / tổ chức
    content: string; // Nhãn nội dung
    add: string; // Nút nổi "Thêm ..."
    createTitle: string;
    editTitle: string;
    detailTitle: string;
    cancelConfirm: string; // Câu hỏi khi bấm "Hủy lịch"
  }
> = {
  meeting: {
    host: "Người chủ trì",
    content: "Nội dung cuộc họp",
    add: "Thêm lịch họp",
    createTitle: "Thêm lịch họp mới",
    editTitle: "Chỉnh sửa lịch họp",
    detailTitle: "Chi tiết lịch họp",
    cancelConfirm: "Bạn có chắc chắn muốn hủy lịch họp này?",
  },
  event: {
    host: "Người tổ chức",
    content: "Nội dung sự kiện",
    add: "Thêm lịch sự kiện",
    createTitle: "Thêm lịch sự kiện mới",
    editTitle: "Chỉnh sửa lịch sự kiện",
    detailTitle: "Chi tiết lịch sự kiện",
    cancelConfirm: "Bạn có chắc chắn muốn hủy lịch sự kiện này?",
  },
};

/** Đường dẫn các trang Lịch (khai báo 1 chỗ để đổi dễ) */
export const CALENDAR_ROUTES = {
  all: "/calendar", // Lịch tổng: cả lịch họp + lịch sự kiện
  meeting: {
    list: "/calendar/meetings",
    create: "/calendar/meetings/create",
    edit: (id: string) => `/calendar/meetings/${id}/edit`,
  },
  event: {
    list: "/calendar/events",
    create: "/calendar/events/create",
    edit: (id: string) => `/calendar/events/${id}/edit`,
  },
};
