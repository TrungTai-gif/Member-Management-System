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

type MeetingParticipantApiItem = NonNullable<MeetingDto["participants"]>[number] & {
  memberTypeLabel?: string | null;
  isDeleted?: boolean;
  isActive?: boolean;
  isExternal?: boolean;
};

const isExternalMeetingParticipant = (p: MeetingParticipantApiItem): boolean =>
  Boolean(p.isExternal) || Boolean(p.memberCode?.includes("@"));

// Chuyển MeetingDto của backend sang Meeting của Frontend.
// meetingOptions chứa cả mã khách hàng lẫn email ngoài danh sách (chuỗi có "@").
export const mapApiToMeeting = (data: MeetingDto): Meeting => {
  const options = Array.from(new Set(data.meetingOptions ?? [])).filter(
    (item): item is string => !!item,
  );
  const optionMemberIds = options.filter((item) => !item.includes("@"));
  const optionEmails = options.filter((item) => item.includes("@"));
  const dtoExternalEmails = Array.from(new Set(data.externalEmails ?? []))
    .map((e) => e?.trim() ?? "")
    .filter((e) => e.includes("@"));
  const participants = (data.participants ?? []) as MeetingParticipantApiItem[];
  const participantMemberIds = participants
    .filter((p) => !isExternalMeetingParticipant(p))
    .map((p) => p.memberCode?.trim() ?? "")
    .filter(Boolean);
  const participantEmails = participants
    .map((p) => {
      const email = p.email?.trim() || (p.memberCode?.includes("@") ? p.memberCode.trim() : "");
      return { email, isExternal: isExternalMeetingParticipant(p) };
    })
    .filter(
      ({ email, isExternal }) =>
        Boolean(email && email.includes("@")) &&
        (isExternal || optionEmails.includes(email) || dtoExternalEmails.includes(email)),
    )
    .map(({ email }) => email);

  const attendeeIds = Array.from(new Set([...optionMemberIds, ...participantMemberIds]));
  const extraEmails = Array.from(
    new Set([...optionEmails, ...dtoExternalEmails, ...participantEmails]),
  );
  const start = data.meetingStart ?? "";

  const confirms: Record<string, AttendeeConfirm> = {};
  (data.joinMeetings ?? []).forEach((j) => {
    if (!j.memberCode) return;
    confirms[j.memberCode] = normalizeMeetingConfirm(j.status, true);
  });

  const participantDetails: Record<string, Partial<Attendee>> = {};
  const externalGuestConfirms: Record<string, AttendeeConfirm> = {};
  participants.forEach((p) => {
    if (isExternalMeetingParticipant(p)) {
      const extEmail =
        p.email?.trim() ||
        (p.memberCode?.includes("@") ? p.memberCode.trim() : "");
      if (extEmail) {
        externalGuestConfirms[extEmail.toLowerCase()] = normalizeMeetingConfirm(
          p.status,
          false,
        );
      }
      return;
    }
    const code = p.memberCode?.trim();
    if (!code) return;
    confirms[code] = normalizeMeetingConfirm(
      p.status,
      Boolean(p.checkedInAt || p.registerDate),
    );
    participantDetails[code] = {
      id: code,
      code,
      name: p.memberName ?? "",
      email: p.email ?? "",
      memberType: p.memberTypeLabel?.trim() || p.memberType?.trim() || "",
      ...(p.isDeleted !== undefined ? { isDeleted: Boolean(p.isDeleted) } : {}),
      ...(p.isActive !== undefined ? { isActive: Boolean(p.isActive) } : {}),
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
    ...(Object.keys(externalGuestConfirms).length > 0
      ? { externalGuestConfirms }
      : {}),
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
