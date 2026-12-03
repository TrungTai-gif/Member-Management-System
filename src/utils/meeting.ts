/** Các hàm xử lý nghiệp vụ Lịch họp dùng chung */
import { buildDateTime, splitDateTime, toDateKey } from "./date";
import { validateExtraEmails } from "./validate/validateCalendar";
import { isBlank } from "./validate/validateCommon";
import { DEFAULT_DURATION_MS, eventKindText } from "../constants/meeting";
import type {
  CalendarEvent,
  EventType,
  FormMode,
  Meeting,
  MeetingFormValues,
  MeetingStatus,
} from "../types/typesMeeting";

/** Xác định trạng thái lịch họp theo thời gian hiện tại */
export const getMeetingStatus = (
  start: Date | string,
  end?: Date | string,
  now: Date = new Date(),
): MeetingStatus => {
  const s = new Date(start).getTime();
  // Chưa xác định được giờ bắt đầu thì không coi là đã kết thúc
  if (Number.isNaN(s)) return "upcoming";
  const parsedEnd = end ? new Date(end).getTime() : NaN;
  const e = Number.isNaN(parsedEnd) ? s + DEFAULT_DURATION_MS : parsedEnd;
  const t = now.getTime();
  if (t < s) return "upcoming";
  if (t <= e) return "ongoing";
  return "ended";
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
    attendeeIds: [...(m.attendeeIds ?? [])],
    extraEmails: [
      ...(m.extraEmails ?? []).map((value) => ({ value, checked: true })),
      { value: "", checked: false },
    ],
  };
};
/** Giờ và phút chỉ gồm 1-2 chữ số, không nhận khoảng trắng hay cách viết số khác (0x10, 1e1, +5) */
const TIME_PART_REGEX = /^\d{1,2}$/;

const isInRange = (value: string, max: number): boolean =>
  TIME_PART_REGEX.test(value) && Number(value) <= max;

/** Giới hạn khoảng giá trị của giờ và phút */
const isValidTime = (h: string, m: string) =>
  isInRange(h, 23) && isInRange(m, 59);

/** Ngày yyyy-mm-dd có thật trên lịch (không nhận 30/02, tháng 13...) */
const isRealDate = (value: string): boolean => {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

export const validateMeetingTimePart = (
  part: "hour" | "minute",
  value: string,
): string | undefined => {
  if (value === "") return undefined;
  const max = part === "hour" ? 23 : 59;
  const label = part === "hour" ? "giờ (0-23)" : "phút (0-59)";
  return isInRange(value, max) ? undefined : `Vui lòng nhập ${label}`;
};
/** Kiểm tra form, trả về object lỗi theo tên field (rỗng = hợp lệ) */
export const validateMeetingForm = (
  v: MeetingFormValues,
  mode: FormMode,
  kind: EventType = "meeting",
): Record<string, string> => {
  const errors: Record<string, string> = {};
  if (isBlank(v.host))
    errors.host = `Vui lòng nhập ${eventKindText[kind].host.toLowerCase()}`;
  if (isBlank(v.title)) errors.title = "Vui lòng nhập tiêu đề";
  if (isBlank(v.location)) errors.location = "Vui lòng nhập địa điểm";
  if (!v.startDate || v.startHour === "" || v.startMinute === "") {
    errors.startDate = "Vui lòng nhập thời gian bắt đầu";
  } else if (!isValidTime(v.startHour, v.startMinute)) {
    errors.startDate = "Giờ (0-23) hoặc phút (0-59) không hợp lệ";
  } else if (!isRealDate(v.startDate)) {
    errors.startDate = "Ngày bắt đầu không hợp lệ";
  } else if (mode === "create") {
    // Thêm mới: không cho đặt lịch ở quá khứ (so theo phút)
    const now = new Date();
    now.setSeconds(0, 0);
    if (buildDateTime(v.startDate, v.startHour, v.startMinute) < now) {
      errors.startDate = "Thời gian bắt đầu phải từ hiện tại trở đi";
    }
  }

  if (!v.endDate || v.endHour === "" || v.endMinute === "") {
    errors.endDate = "Vui lòng nhập thời gian kết thúc";
  } else if (!isValidTime(v.endHour, v.endMinute)) {
    errors.endDate = "Giờ (0-23) hoặc phút (0-59) không hợp lệ";
  } else if (!isRealDate(v.endDate)) {
    errors.endDate = "Ngày kết thúc không hợp lệ";
  } else if (!errors.startDate) {
    const start = buildDateTime(v.startDate, v.startHour, v.startMinute);
    const end = buildDateTime(v.endDate, v.endHour, v.endMinute);
    if (end <= start)
      errors.endDate = "Thời gian kết thúc phải sau thời gian bắt đầu";
  }
  const extraEmailError = validateExtraEmails(v.extraEmails);
  if (extraEmailError) errors.extraEmails = extraEmailError;
  return errors;
};

/** Loại email trùng nhau (không phân biệt hoa thường), giữ thứ tự đầu tiên */
const uniqueEmails = (emails: string[]): string[] => {
  const seen = new Set<string>();
  return emails.filter((email) => {
    const key = email.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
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
    attendeeIds: [...v.attendeeIds],
    extraEmails: uniqueEmails(
      v.extraEmails
        .filter((e) => e.checked && e.value.trim())
        .map((e) => e.value.trim()),
    ),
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

// sessionStorage khi bấm "Chỉnh sửa", trang Edit đọc lại (F5 vẫn còn dữ liệu).
const cacheKey = (id: string) => `calendar:meeting:${id}`;

/** Lưu lịch vào bộ nhớ tạm để trang Edit đọc lại */
export const cacheMeeting = (meeting: Meeting): void => {
  try {
    sessionStorage.setItem(cacheKey(meeting.id), JSON.stringify(meeting));
  } catch {
    // sessionStorage bị chặn: bỏ qua
  }
};

const isMeetingLike = (value: unknown): value is Meeting =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  typeof (value as Meeting).id === "string";

/** Chi tiết 1 lịch từ bộ nhớ tạm (null nếu chưa từng mở từ trang Lịch) */
export const getMeetingById = async (id: string): Promise<Meeting | null> => {
  try {
    const raw = sessionStorage.getItem(cacheKey(id));
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isMeetingLike(parsed) ? parsed : null;
  } catch {
    return null;
  }
};
