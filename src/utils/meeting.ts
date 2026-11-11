/** Các hàm xử lý nghiệp vụ Lịch họp dùng chung */
import { searchItems } from "./search";
import { buildDateTime, splitDateTime, toDateKey } from "./date";
import { validateExtraEmails } from "./validate/validateCalendar";
import {
  DEFAULT_DURATION_MS,
  eventKindText,
  filterFields,
} from "../constants/meeting";
import type {
  CalendarEvent,
  EventType,
  Attendee,
  AttendeeFilters,
  FilterKey,
  FormMode,
  Meeting,
  MeetingFormValues,
  MeetingStatus,
  Option,
} from "../types/typesMeeting";

/** Xác định trạng thái lịch họp theo thời gian hiện tại */
export const getMeetingStatus = (
  start: Date | string,
  end?: Date | string,
  now: Date = new Date(),
): MeetingStatus => {
  const s = new Date(start).getTime();
  const e = end ? new Date(end).getTime() : s + DEFAULT_DURATION_MS;
  const t = now.getTime();
  if (t < s) return "upcoming";
  if (t <= e) return "ongoing";
  return "ended";
};

/** Tạo option cho Select lọc từ danh sách người tham dự (bỏ trùng, không gồm "Tất cả" - dùng placeholder của Select) */
export const getOptions = (items: Attendee[], key: FilterKey): Option[] => {
  const values = Array.from(new Set(items.map((i) => i[key]).filter(Boolean)));
  return values.map((v) => ({ value: v, label: v }));
};

/** Lọc người tham dự theo các Select + từ khoá */
export const filterAttendees = (
  items: Attendee[],
  filters: AttendeeFilters,
  keyword: string,
): Attendee[] => {
  const byFilter = items.filter((a) =>
    filterFields.every(({ key }) => !filters[key] || a[key] === filters[key]),
  );
  return keyword.trim()
    ? searchItems(byFilter, keyword, (a) => [a.code, a.name, a.email])
    : byFilter;
};

/** Giá trị mặc định của form Thêm */
export const createEmptyForm = (): MeetingFormValues => ({
  host: "",
  title: "",
  programCode: "",
  content: "",
  location: "",
  startHour: "",
  startMinute: "",
  startDate: toDateKey(new Date()),
  endHour: "",
  endMinute: "",
  endDate: toDateKey(new Date()),
  attendeeIds: [],
  extraEmails: [{ value: "", checked: false }],
});

/** Đổi Meeting thành giá trị form Sửa */
export const formFromMeeting = (m: Meeting): MeetingFormValues => {
  const s = splitDateTime(m.start);
  const e = splitDateTime(m.end ?? m.start);
  return {
    host: m.host,
    title: m.title,
    programCode: m.programCode ?? "",
    content: m.content,
    location: m.location,
    startHour: s.hour,
    startMinute: s.minute,
    startDate: s.date,
    endHour: e.hour,
    endMinute: e.minute,
    endDate: e.date,
    attendeeIds: m.attendeeIds,
    extraEmails: [
      ...m.extraEmails.map((value) => ({ value, checked: true })),
      { value: "", checked: false },
    ],
  };
};
/** Giới hạn khoảng giá trị của giờ và phút */
const isValidTime = (h: string, m: string) => {
  const hh = Number(h),
    mm = Number(m);
  return (
    Number.isInteger(hh) &&
    hh >= 0 &&
    hh <= 23 &&
    Number.isInteger(mm) &&
    mm >= 0 &&
    mm <= 59
  );
};

export const validateMeetingTimePart = (
  part: "hour" | "minute",
  value: string,
): string | undefined => {
  if (value === "") return undefined;
  const number = Number(value);
  const max = part === "hour" ? 23 : 59;
  const label = part === "hour" ? "giờ (0-23)" : "phút (0-59)";
  return Number.isInteger(number) && number >= 0 && number <= max
    ? undefined
    : `Vui lòng nhập ${label}`;
};
/** Kiểm tra form, trả về object lỗi theo tên field (rỗng = hợp lệ) */
export const validateMeetingForm = (
  v: MeetingFormValues,
  mode: FormMode,
  kind: EventType = "meeting",
): Record<string, string> => {
  const errors: Record<string, string> = {};
  if (!v.host.trim())
    errors.host = `Vui lòng nhập ${eventKindText[kind].host.toLowerCase()}`;
  if (!v.title.trim()) errors.title = "Vui lòng nhập tiêu đề";
  if (!v.location.trim()) errors.location = "Vui lòng nhập địa điểm";
  if (!v.startDate || v.startHour === "" || v.startMinute === "") {
    errors.startDate = "Vui lòng nhập thời gian bắt đầu";
  } else if (!isValidTime(v.startHour, v.startMinute)) {
    errors.startDate = "Giờ (0-23) hoặc phút (0-59) không hợp lệ";
  } else if (mode === "create") {
    // Thêm mới: không cho đặt lịch ở quá khứ (so theo phút)
    const now = new Date();
    now.setSeconds(0, 0);
    if (buildDateTime(v.startDate, v.startHour, v.startMinute) < now) {
      errors.startDate = "Thời gian bắt đầu phải từ hiện tại trở đi";
    }
  }

  const hasEndInput = v.endDate && v.endHour !== "" && v.endMinute !== "";
  if (hasEndInput) {
    if (!isValidTime(v.endHour, v.endMinute)) {
      errors.endDate = "Giờ (0-23) hoặc phút (0-59) không hợp lệ";
    } else if (!errors.startDate) {
      const start = buildDateTime(v.startDate, v.startHour, v.startMinute);
      const end = buildDateTime(v.endDate, v.endHour, v.endMinute);
      if (end <= start)
        errors.endDate = "Thời gian kết thúc phải sau thời gian bắt đầu";
    }
  }
  const extraEmailError = validateExtraEmails(v.extraEmails);
  if (extraEmailError) errors.extraEmails = extraEmailError;
  return errors;
};

/** Đổi dữ liệu form thành Meeting (dùng khi lưu; prev = lịch cũ khi sửa để giữ confirms, end) */
export const meetingFromForm = (
  v: MeetingFormValues,
  id: string,
  type: EventType,
  prev?: Meeting,
): Meeting => {
  const hasEnd = v.endDate && v.endHour !== "" && v.endMinute !== "";
  return {
    ...prev,
    id,
    type: prev?.type ?? type,
    host: v.host.trim(),
    title: v.title.trim(),
    content: v.content.trim(),
    location: v.location.trim(),
    programCode: v.programCode.trim() || undefined,
    start: buildDateTime(v.startDate, v.startHour, v.startMinute).toISOString(),
    end: hasEnd
      ? buildDateTime(v.endDate, v.endHour, v.endMinute).toISOString()
      : undefined, // bỏ trống = dùng thời lượng mặc định 1 giờ
    attendeeIds: v.attendeeIds,
    extraEmails: v.extraEmails
      .filter((e) => e.checked && e.value.trim())
      .map((e) => e.value.trim()),
  };
};

/** Đổi Meeting thành sự kiện hiển thị trên lịch tháng */
export const meetingToEvent = (m: Meeting): CalendarEvent => ({
  id: m.id,
  title: m.title,
  type: m.type,
  start: m.start,
  end: m.end,
});
