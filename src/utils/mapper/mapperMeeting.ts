import { DEFAULT_DURATION_MS } from "../../constants/meeting";
import type { MeetingDto, SearchMemberDto } from "../../services/apiMeeting";
import type {
  Attendee,
  AttendeeConfirm,
  EventType,
  Meeting,
  MeetingFormValues,
} from "../../types/typesMeeting";
import { meetingFromForm } from "../meeting";

const MINUTE_MS = 60 * 1000;

// Chuyển thời lượng (phút) của backend thành thời gian kết thúc ISO.
const durationToEnd = (start: string, duration?: number | null): string => {
  const minutes = Number(duration);
  const ms = minutes > 0 ? minutes * MINUTE_MS : DEFAULT_DURATION_MS;
  return new Date(new Date(start).getTime() + ms).toISOString();
};

// Chuyển khoảng start -> end thành thời lượng (phút) gửi backend; không có end = 60 phút.
const endToDuration = (start: string, end?: string): number => {
  if (!end) return DEFAULT_DURATION_MS / MINUTE_MS;
  const diff = new Date(end).getTime() - new Date(start).getTime();
  return Math.max(1, Math.round(diff / MINUTE_MS));
};

// Chuẩn hóa trạng thái xác nhận tham gia lịch họp từ backend.
export const normalizeMeetingConfirm = (
  status?: string | null,
  fallbackJoined = false,
): AttendeeConfirm => {
  const normalized = (status ?? "").trim().toLowerCase();
  if (
    normalized === "declined" ||
    normalized === "rejected" ||
    normalized === "absent" ||
    normalized === "cancelled" ||
    normalized === "canceled" ||
    normalized === "no" ||
    normalized === "không tham gia" ||
    normalized === "khong tham gia"
  ) {
    return "declined";
  }
  if (
    normalized === "pending" ||
    normalized === "unconfirmed" ||
    normalized === "invited" ||
    normalized === "waiting" ||
    normalized === "maybe" ||
    normalized === "chưa xác nhận" ||
    normalized === "chua xac nhan"
  ) {
    return "pending";
  }
  if (
    normalized === "confirmed" ||
    normalized === "joined" ||
    normalized === "attended" ||
    normalized === "accepted" ||
    normalized === "yes" ||
    normalized === "tham gia"
  ) {
    return "joined";
  }
  return fallbackJoined ? "joined" : "pending";
};

// Chuyển MeetingDto của backend sang Meeting của Frontend.
// meetingOptions chứa cả mã khách hàng lẫn email ngoài danh sách (chuỗi có "@").
export const mapApiToMeeting = (data: MeetingDto): Meeting => {
  const options = Array.from(new Set(data.meetingOptions ?? [])).filter(
    (item): item is string => !!item,
  );
  const optionMemberIds = options.filter((item) => !item.includes("@"));
  const optionEmails = options.filter((item) => item.includes("@"));
  const participants = data.participants ?? [];
  const participantMemberIds = participants
    .map((p) => p.memberCode)
    .filter((code): code is string => Boolean(code && !code.includes("@")));
  const participantEmails = participants
    .map((p) => p.email || (p.memberCode?.includes("@") ? p.memberCode : ""))
    .filter((email): email is string => Boolean(email && email.includes("@") && optionEmails.includes(email)));

  const attendeeIds = Array.from(new Set([...optionMemberIds, ...participantMemberIds]));
  const extraEmails = Array.from(new Set([...optionEmails, ...participantEmails]));
  const start = data.meetingStart ?? "";

  const confirms: Record<string, AttendeeConfirm> = {};
  (data.joinMeetings ?? []).forEach((j) => {
    if (!j.memberCode) return;
    confirms[j.memberCode] = normalizeMeetingConfirm(j.status, true);
  });

  const participantDetails: Record<string, Partial<Attendee>> = {};
  participants.forEach((p) => {
    if (!p.memberCode) return;
    confirms[p.memberCode] = normalizeMeetingConfirm(
      p.status,
      Boolean(p.checkedInAt || p.registerDate),
    );
    participantDetails[p.memberCode] = {
      id: p.memberCode,
      code: p.memberCode,
      name: p.memberName ?? "",
      email: p.email ?? "",
      memberType: p.memberType ?? "",
    };
  });

  return {
    id: String(data.meetingId ?? ""),
    type: data.meetingType === "event" ? "event" : "meeting",
    host: data.meetingOrganizer ?? "",
    title: data.meetingTitle ?? "",
    content: data.meetingAbstraction ?? "",
    location: data.meetingLocation ?? "",
    start,
    end: durationToEnd(start, data.meetingDuration),
    attendeeIds,
    extraEmails,
    confirms,
    ...(Object.keys(participantDetails).length > 0 ? { participantDetails } : {}),
    ...(data.attendanceSummary ? { attendanceSummary: data.attendanceSummary } : {}),
  };
};

// Chuyển dữ liệu form sang payload gửi backend (POST / PUT).
export const mapFormToMeetingDto = (
  values: MeetingFormValues,
  type: EventType,
  meetingId = 0,
): MeetingDto => {
  const m = meetingFromForm(values, String(meetingId), type);
  return {
    meetingId,
    meetingTitle: m.title,
    meetingStart: m.start,
    meetingDuration: endToDuration(m.start, m.end),
    meetingOrganizer: m.host,
    meetingLocation: m.location,
    meetingAbstraction: m.content,
    meetingType: type,
    meetingOptions: [...m.attendeeIds, ...m.extraEmails],
  };
};

// Chuyển member từ API Search sang người tham dự dùng trong form / modal.
export const mapMemberToAttendee = (data: SearchMemberDto): Attendee => ({
  id: data.loginCode,
  code: data.loginCode,
  name: data.memberName ?? "",
  email: data.email ?? "",
  memberType: data.memberType ?? "",
  field: data.field ?? "",
  market: data.market ?? "",
  targetCustomer: data.targetCustomers ?? "",
  scale: data.size ?? "",
});
