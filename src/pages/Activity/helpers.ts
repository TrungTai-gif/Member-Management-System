import type {
  ActivityErrors,
  ActivityGuest,
  ActivityParticipant,
  ActivityRecord,
  ActivityStatus,
  ActivityValues,
  Audience,
} from "../../types/typesActivity";
import type { DateRangeValue } from "../../components/DateRangePicker/DateRangePicker";
import { formatDate, formatTime } from "../../utils/date";
import { checkEmail, checkRequired } from "../../utils/validate/validateCommon";

export const audienceOptions: Array<{
  label: string;
  value: Audience | "all";
}> = [
  { label: "Tất cả", value: "all" },
  { label: "Ban chấp hành", value: "committee" },
  { label: "Khách hàng doanh nghiệp", value: "unit" },
  { label: "Khách hàng cá nhân", value: "individual" },
  { label: "Đối tác doanh nghiệp", value: "business-partner" },
  { label: "Đối tác cá nhân", value: "individual-partner" },
];

export const audienceValues: Audience[] = audienceOptions.flatMap((option) =>
  option.value === "all" ? [] : [option.value],
);

let nextGuest = 100;

// Tạo form rỗng mới để các lần thêm không dùng chung mảng người tham dự.
export const emptyActivity = (): ActivityValues => ({
  name: "",
  startsAt: "",
  endsAt: "",
  location: "",
  content: "",
  audience: [],
  attachment: null,
  guests: [],
});

// Cấp ID riêng cho người ngoài hệ thống được thêm trong form Activity.
export const createGuest = (): ActivityGuest => ({
  id: `guest-${nextGuest++}`,
  name: "",
  email: "",
});

export const statusLabels: Record<ActivityStatus, string> = {
  upcoming: "Chưa diễn ra",
  ongoing: "Đang diễn ra",
  ended: "Đã kết thúc",
};

// Giữ hoạt động giao với khoảng ngày đã chọn, bao gồm cả ngày bắt đầu và kết thúc.
export const matchesPeriod = (
  activity: ActivityValues,
  period: DateRangeValue,
): boolean => {
  if (!period.startDate && !period.endDate) return true;
  const start = (activity.startsAt || activity.endsAt).slice(0, 10);
  const end = (activity.endsAt || activity.startsAt).slice(0, 10);
  return (
    Boolean(start) &&
    (!period.startDate || end >= period.startDate) &&
    (!period.endDate || start <= period.endDate)
  );
};

// Suy ra trạng thái từ ngày giờ thực tế, không lưu thêm một trạng thái dễ lệch dữ liệu.
export const getStatus = (
  activity: ActivityValues,
  now = Date.now(),
): ActivityStatus => {
  const start = Date.parse(activity.startsAt);
  const end = Date.parse(activity.endsAt);
  if (Number.isFinite(end) && end <= now) return "ended";
  if (Number.isFinite(start) && start <= now) return "ongoing";
  return "upcoming";
};

// Hiển thị giờ và ngày nhất quán trên danh sách, form và bảng tham gia.
export const formatDateTime = (value: string, separator = " "): string => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${formatTime(date)}${separator}${formatDate(date)}`;
};

// Đồng bộ trang hiển thị và STT khi số dòng bị giảm sau khi lọc hoặc xóa.
export const pageNumber = (total: number, page: number, size: number): number =>
  Math.min(Math.max(1, page), Math.max(1, Math.ceil(total / size)));

// Dùng chung phân trang và luôn giữ trang hợp lệ khi số dòng bị giảm.
export const pageItems = <T>(items: T[], page: number, size: number): T[] => {
  const current = pageNumber(items.length, page, size);
  return items.slice((current - 1) * size, current * size);
};

// Kiểm tra thứ tự thời gian; trang thêm mới không chấp nhận mốc trước phút hiện tại.
export const validateTimes = (
  values: ActivityValues,
  futureOnly = false,
  now = Date.now(),
): ActivityErrors => {
  const errors: ActivityErrors = {};
  const currentMinute = Math.floor(now / 60000) * 60000;
  for (const key of ["startsAt", "endsAt"] as const) {
    if (!values[key]) continue;
    const time = Date.parse(values[key]);
    if (!Number.isFinite(time)) errors[key] = "Ngày giờ không hợp lệ.";
    else if (futureOnly && time < currentMinute) {
      errors[key] =
        `Thời gian ${key === "startsAt" ? "bắt đầu" : "kết thúc"} không được ở quá khứ.`;
    }
  }
  if (
    values.startsAt &&
    values.endsAt &&
    Date.parse(values.endsAt) < Date.parse(values.startsAt)
  ) {
    errors.endsAt = "Thời gian kết thúc không được trước thời gian bắt đầu.";
  }
  return errors;
};

// Kiểm tra dữ liệu hoạt động và từng khách mời; dùng quy tắc required, email chung.
export const validateActivity = (
  values: ActivityValues,
  futureOnly = false,
): ActivityErrors => {
  // Giữ quy tắc thời gian riêng của Activity, sau đó kiểm tra các trường bắt buộc.
  const errors = validateTimes(values, futureOnly);
  checkRequired(errors, "name", values.name, "Vui lòng nhập tên hoạt động.");
  checkRequired(
    errors,
    "startsAt",
    values.startsAt,
    "Vui lòng chọn thời gian bắt đầu.",
  );
  checkRequired(
    errors,
    "endsAt",
    values.endsAt,
    "Vui lòng chọn thời gian kết thúc.",
  );
  checkRequired(
    errors,
    "location",
    values.location,
    "Vui lòng nhập địa điểm.",
  );
  if (!values.audience.length)
    errors.audience = "Vui lòng chọn đối tượng được tham gia.";
  values.guests.forEach((guest) => {
    checkRequired(
      errors,
      `guests.${guest.id}.name`,
      guest.name,
      "Vui lòng nhập họ và tên.",
    );
    checkRequired(
      errors,
      `guests.${guest.id}.email`,
      guest.email,
      "Vui lòng nhập email.",
    );
    checkEmail(errors, `guests.${guest.id}.email`, guest.email);
  });
  return errors;
};

// Đếm trên dữ liệu của cùng hoạt động; khi chưa diễn ra chỉ tính người từ chối là không tham gia.
export const participationCounts = (activity: ActivityRecord) => {
  const upcoming = getStatus(activity) === "upcoming";
  const summary = activity.attendanceSummary;
  const declinedFromParticipants = activity.participants.filter(
    (person) => person.status === "declined",
  ).length;
  if (summary && summary.totalParticipants !== undefined) {
    const total = Number(summary.totalParticipants ?? 0);
    const attended = Number(summary.attendedCount ?? 0);
    const absent = upcoming
      ? summary.declinedCount !== undefined && summary.declinedCount !== null
        ? Number(summary.declinedCount)
        : declinedFromParticipants
      : Math.max(0, total - attended);
    return { total, attended, absent };
  }
  const attended = activity.participants.filter(
    (person) => person.attended || person.status === "attended",
  ).length;
  return {
    total: activity.participants.length,
    attended,
    absent: upcoming
      ? declinedFromParticipants
      : activity.participants.length - attended,
  };
};

// Dùng cùng nhãn tham gia cho bảng và nội dung CSV xuất ra.
export const participantStatus = (
  activity: ActivityRecord,
  person: ActivityParticipant,
) => {
  if (person.attended || person.status === "attended") {
    return { label: "Tham gia", type: "success" as const };
  }
  if (getStatus(activity) === "upcoming") {
    if (person.status === "declined") {
      return { label: "Không tham gia", type: "error" as const };
    }
    if (person.status === "registered") {
      return { label: "Đã đăng ký", type: "warning" as const };
    }
    return { label: "Chưa xác nhận", type: "warning" as const };
  }
  return { label: "Không tham gia", type: "error" as const };
};

// Giữ thời gian tham gia trên bảng và CSV nhất quán với trạng thái hoạt động.
export const participantTime = (
  activity: ActivityRecord,
  person: ActivityParticipant,
): string => {
  if (!person.attended && person.status !== "attended") return "";
  const status = participantStatus(activity, person);
  if (status.type !== "success") return "";
  return formatDateTime(person.checkedInAt || person.joinedAt, " - ");
};
