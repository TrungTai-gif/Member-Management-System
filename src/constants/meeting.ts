import type { StatusType } from "../components/Status/Status";
import type {
  AttendeeConfirm,
  AttendeeFilters,
  EventType,
  FilterKey,
  MeetingStatus,
  Option,
} from "../types/typesMeeting";

export const meetingStatusLabel: Record<MeetingStatus, string> = {
  ongoing: "Đang diễn ra",
  upcoming: "Chưa diễn ra",
  ended: "Đã kết thúc",
};

export const meetingStatusType: Record<MeetingStatus, StatusType> = {
  ongoing: "success",
  upcoming: "warning",
  ended: "error",
};

export const confirmLabel: Record<AttendeeConfirm, string> = {
  joined: "Tham gia",
  pending: "Chưa xác nhận",
  declined: "Không tham gia",
};

export const confirmType: Record<AttendeeConfirm, StatusType> = {
  joined: "success",
  pending: "warning",
  declined: "error",
};

export const eventTypeLabel: Record<EventType, string> = {
  meeting: "Lịch họp",
  event: "Lịch sự kiện",
};

export const eventTypeStatus: Record<EventType, StatusType> = {
  meeting: "success",
  event: "warning",
};

export const weekdays = [
  "Thứ 2",
  "Thứ 3",
  "Thứ 4",
  "Thứ 5",
  "Thứ 6",
  "Thứ 7",
  "Chủ nhật",
];
export const weekdaysShort = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export const monthOptions: Option[] = Array.from({ length: 12 }, (_, i) => {
  const m = String(i + 1).padStart(2, "0");
  return { value: m, label: m };
});

export const DEFAULT_DURATION_MS = 60 * 60 * 1000;

export const filterFields: { key: FilterKey; label: string }[] = [
  { key: "memberType", label: "Loại thành viên" },
  { key: "field", label: "Lĩnh vực" },
  { key: "market", label: "Thị trường" },
  { key: "targetCustomer", label: "Khách hàng mục tiêu" },
  { key: "scale", label: "Quy mô doanh nghiệp" },
];

export const emptyFilters: AttendeeFilters = {
  memberType: "",
  field: "",
  market: "",
  targetCustomer: "",
  scale: "",
};

export const attendeeColumns: {
  key: "code" | "name" | "email" | FilterKey;
  label: string;
}[] = [
  { key: "code", label: "Mã Khách hàng" },
  { key: "name", label: "Tên Khách hàng" },
  { key: "email", label: "Email" },
  { key: "memberType", label: "Loại thành viên" },
  { key: "field", label: "Lĩnh vực" },
  { key: "market", label: "Thị trường" },
  { key: "targetCustomer", label: "Khách hàng mục tiêu" },
  { key: "scale", label: "Quy mô" },
];

export const eventKindText: Record<
  EventType,
  {
    host: string;
    content: string;
    add: string;
    createTitle: string;
    editTitle: string;
    detailTitle: string;
    cancelConfirm: string;
  }
> = {
  meeting: {
    host: "Người chủ trì",
    content: "Nội dung cuộc họp",
    add: "Thêm lịch họp",
    createTitle: "Thêm lịch họp mới",
    editTitle: "Chỉnh sửa lịch họp",
    detailTitle: "Chi tiết lịch họp",
    cancelConfirm:
      "Bạn có chắc chắn muốn hủy lịch họp này? Xóa lịch sẽ tự động gửi thông báo hủy qua App/Email tới các thành viên và khách ngoài đã mời.",
  },
  event: {
    host: "Người tổ chức",
    content: "Nội dung sự kiện",
    add: "Thêm lịch sự kiện",
    createTitle: "Thêm lịch sự kiện mới",
    editTitle: "Chỉnh sửa lịch sự kiện",
    detailTitle: "Chi tiết lịch sự kiện",
    cancelConfirm:
      "Bạn có chắc chắn muốn hủy lịch sự kiện này? Xóa lịch sẽ tự động gửi thông báo hủy qua App/Email tới các thành viên và khách ngoài đã mời.",
  },
};

export const calendarRoutes = {
  all: "/calendar",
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
