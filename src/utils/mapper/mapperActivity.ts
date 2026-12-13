import type {
  ActivityGuest,
  ActivityParticipant,
  ActivityParticipantStatus,
  ActivityRecord,
  ActivityValues,
  Audience,
} from "../../types/typesActivity";
import type {
  Event as ApiEvent,
  EventParticipantItem as ApiEventParticipantItem,
  JoinEvent as ApiJoinEvent,
} from "../../services/generated";

// Cấu trúc Event nhận từ Backend Swagger OpenAPI
export type ActivityBackendDto = ApiEvent;

type EventParticipantApiItem = ApiEventParticipantItem & {
  memberTypeLabel?: string | null;
  isDeleted?: boolean;
  isActive?: boolean;
};

// Cấu trúc người tham gia trả về từ Backend Swagger OpenAPI
export type ActivityJoinBackendDto = ApiJoinEvent;

// Payload tạo hoặc cập nhật Event theo Backend Swagger OpenAPI
export type ActivityMutationDto = ApiEvent;

// Chuyển thời gian từ API sang datetime-local theo giờ máy.
const formatLocalDateTime = (value?: string | null): string => {
  if (!value || value.startsWith("0001-01-01")) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (number: number) => String(number).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// Chuyển thời gian từ datetime-local sang ISO gửi Backend.
const formatApiDateTime = (value: string): string => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
};

// Backend chưa có field riêng cho người ngoài hệ thống: lưu trong eventOptions dưới dạng "guest:<họ tên>|<email>" cùng với các nhóm đối tượng.
const GUEST_PREFIX = "guest:";

// Chuyển người ngoài hệ thống thành chuỗi gửi Backend.
const encodeGuest = (guest: ActivityGuest): string =>
  `${GUEST_PREFIX}${guest.name.trim().replace(/\|/g, " ")}|${guest.email.trim()}`;

// Tách một chuỗi trong eventOptions thành người ngoài hệ thống (null nếu không phải).
const decodeGuest = (
  option: string,
  eventId: number | undefined,
  index: number,
): ActivityGuest | null => {
  if (!option.startsWith(GUEST_PREFIX)) return null;
  const body = option.slice(GUEST_PREFIX.length);
  const separator = body.lastIndexOf("|");
  if (separator < 0) return null;
  return {
    id: `guest-${eventId ?? "event"}-${index}`,
    name: body.slice(0, separator),
    email: body.slice(separator + 1),
  };
};

// Chuyển dữ liệu form sang payload Event của Backend.
export const mapFormToApiActivity = (
  values: ActivityValues,
  eventId = 0,
  eventOrganizer = "",
): ActivityMutationDto => {
  const cleanedExternalEmails = Array.from(
    new Set(
      (values.externalEmails ?? [])
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    ),
  );
  return {
    eventId,
    eventTitle: values.name.trim(),
    eventStart: formatApiDateTime(values.startsAt),
    eventEnd: formatApiDateTime(values.endsAt),
    eventOrganizer: eventOrganizer.trim(),
    eventLocation: values.location.trim(),
    eventAbstraction: values.content.trim(),
    eventOptions: [
      ...values.audience,
      ...values.guests
        .filter((guest) => guest.name.trim() && guest.email.trim())
        .map(encodeGuest),
    ],
    joinEvents: [],
    ...(cleanedExternalEmails.length > 0
      ? { externalEmails: cleanedExternalEmails }
      : {}),
  };
};

// Đoán nhóm đối tượng từ loại thành viên backend trả về; không khớp thì xếp "individual".
const toAudience = (memberType: unknown): Audience => {
  const text = String(memberType ?? "").toLowerCase();
  if (text.includes("đối tác") || text.includes("partner")) {
    return text.includes("cá nhân") || text.includes("individual")
      ? "individual-partner"
      : "business-partner";
  }
  if (
    text.includes("bch") ||
    text.includes("ban chấp hành") ||
    text.includes("committee") ||
    text.includes("executive")
  ) {
    return "committee";
  }
  if (text.includes("liên kết") || text.includes("linked")) return "linked";
  if (
    text.includes("đơn vị") ||
    text.includes("unit") ||
    text.includes("doanh nghiệp") ||
    text.includes("enterprise")
  ) {
    return "unit";
  }
  return "individual";
};

const normalizeParticipantStatus = (
  rawStatus?: string | null,
  hasCheckedIn = false,
): ActivityParticipantStatus | null => {
  if (hasCheckedIn) return "attended";
  const text = String(rawStatus ?? "").trim().toLowerCase();
  if (!text) return null;
  if (
    text === "attended" ||
    text === "checkedin" ||
    text === "checked_in" ||
    text === "participated" ||
    text === "joined" ||
    text.includes("đã tham gia") ||
    text === "tham gia"
  ) {
    return "attended";
  }
  if (
    text === "declined" ||
    text === "absent" ||
    text === "notparticipated" ||
    text === "rejected" ||
    text.includes("không tham gia") ||
    text.includes("từ chối")
  ) {
    return "declined";
  }
  if (
    text === "registered" ||
    text === "confirmed" ||
    text.includes("đã đăng ký") ||
    text.includes("đã xác nhận")
  ) {
    return "registered";
  }
  if (
    text === "invited" ||
    text === "notresponded" ||
    text === "not_responded" ||
    text === "pending" ||
    text.includes("chưa phản hồi") ||
    text.includes("được mời")
  ) {
    return "invited";
  }
  return null;
};

const isExternalParticipant = (
  isExternal?: boolean,
  memberType?: string | null,
  rawCode = "",
) => {
  if (isExternal) return true;
  if (rawCode.includes("@")) return true;
  const normalizedType = String(memberType ?? "").trim().toLowerCase();
  return (
    normalizedType.includes("khách ngoài") ||
    normalizedType.includes("ngoài hệ thống") ||
    normalizedType === "external" ||
    normalizedType === "guest"
  );
};

// Chuyển EventParticipantItem (BE trả cả người được mời + người đăng ký/check-in) sang Frontend.
const mapParticipantItem = (
  item: EventParticipantApiItem,
  eventId: number | undefined,
  index: number,
): ActivityParticipant => {
  const rawCode = item.memberCode?.trim() ?? "";
  const email =
    item.email?.trim() || (rawCode.includes("@") ? rawCode : "");
  const code = isExternalParticipant(item.isExternal, item.memberType, rawCode)
    ? ""
    : rawCode;
  const checkedInAt = formatLocalDateTime(item.checkedInAt);
  const registeredAt = formatLocalDateTime(item.registerDate);
  const resolvedStatus =
    normalizeParticipantStatus(item.status, Boolean(checkedInAt)) ?? "invited";
  const attended = resolvedStatus === "attended";
  const resolvedMemberType =
    item.memberType?.trim() || item.memberTypeLabel?.trim() || "";
  return {
    id: `${eventId ?? "event"}-${rawCode || email || index}`,
    code,
    name: item.memberName?.trim() ?? "",
    email,
    audience: toAudience(resolvedMemberType),
    attended,
    joinedAt: checkedInAt || (attended ? registeredAt : ""),
    registeredAt,
    checkedInAt,
    ...(item.checkedInBy?.trim()
      ? { checkedInBy: item.checkedInBy.trim() }
      : {}),
    ...(item.memberType?.trim()
      ? { memberType: item.memberType.trim() }
      : {}),
    ...(item.memberTypeLabel?.trim()
      ? { memberTypeLabel: item.memberTypeLabel.trim() }
      : {}),
    ...(item.isDeleted !== undefined ? { isDeleted: Boolean(item.isDeleted) } : {}),
    ...(item.isActive !== undefined ? { isActive: Boolean(item.isActive) } : {}),
    ...(item.isExternal !== undefined ? { isExternal: Boolean(item.isExternal) } : {}),
    ...(item.phone?.trim() ? { phone: item.phone.trim() } : {}),
    status: resolvedStatus,
    isInvited: item.isInvited,
  };
};

const isUpcomingEvent = (
  eventStart?: string | null,
  eventEnd?: string | null,
  now = Date.now(),
): boolean => {
  const start = Date.parse(eventStart ?? "");
  const end = Date.parse(eventEnd ?? "");
  if (Number.isFinite(end) && end <= now) return false;
  if (Number.isFinite(start) && start <= now) return false;
  return true;
};

// Chuyển một bản ghi đăng ký tham gia của Backend sang người tham gia ở Frontend.
const mapJoinToParticipant = (
  join: ActivityJoinBackendDto,
  index: number,
  isUpcoming = false,
): ActivityParticipant => {
  const rawCode = join.memberCode?.trim() ?? "";
  const isEmailCode = rawCode.includes("@");
  const code = isEmailCode ? "" : rawCode;
  const email = isEmailCode ? rawCode : "";
  const checkedInAt = formatLocalDateTime(join.checkedInAt);
  const registeredAt = formatLocalDateTime(join.registerDate);
  const hasExplicitStatus = Boolean(
    join.status?.trim() || join.checkedInAt?.trim(),
  );
  const resolvedStatus: ActivityParticipantStatus = hasExplicitStatus
    ? (normalizeParticipantStatus(join.status, Boolean(checkedInAt)) ??
        "registered")
    : registeredAt
      ? isUpcoming
        ? "registered"
        : "attended"
      : "invited";
  const attended = resolvedStatus === "attended";
  return {
    id: `${join.eventId ?? "event"}-${rawCode || index}`,
    code,
    name: "",
    email,
    audience: toAudience(undefined),
    attended,
    joinedAt: checkedInAt || registeredAt,
    registeredAt,
    checkedInAt,
    status: resolvedStatus,
  };
};

export interface ParticipantMemberInfo {
  code: string;
  name: string;
  email: string;
  memberType: string;
}

/** Bổ sung tên, email và nhóm đối tượng cho người tham gia từ danh sách thành viên. */
export const enrichActivityParticipants = (
  activity: ActivityRecord,
  members: ParticipantMemberInfo[],
): ActivityRecord => {
  if (!activity.participants.length || !members.length) return activity;
  const byCode = new Map<string, ParticipantMemberInfo>();
  members.forEach((member) => {
    const key = member.code.trim().toLowerCase();
    if (key) byCode.set(key, member);
  });
  return {
    ...activity,
    participants: activity.participants.map((person) => {
      const match = byCode.get(person.code.trim().toLowerCase());
      if (!match) return person;
      return {
        ...person,
        name: person.name || match.name,
        email: person.email || match.email,
        audience: match.memberType
          ? toAudience(match.memberType)
          : person.audience,
      };
    }),
  };
};

// Chuyển dữ liệu Event từ Backend sang form Frontend.
export const mapApiToActivity = (data: ActivityBackendDto): ActivityRecord => {
  const options = (data.eventOptions ?? []).filter(
    (item): item is string => !!item,
  );
  const guests = options.flatMap((option, index) => {
    const guest = decodeGuest(option, data.eventId, index);
    return guest ? [guest] : [];
  });
  const fileNames = (data.fileNames ?? [])
    .map((file) => file?.trim())
    .filter((file): file is string => Boolean(file));
  const isUpcoming = isUpcomingEvent(data.eventStart, data.eventEnd);
  const participants = Array.isArray(data.participants)
    ? data.participants.map((item, index) =>
        mapParticipantItem(item, data.eventId, index),
      )
    : (data.joinEvents ?? []).map((join, index) =>
        mapJoinToParticipant(join, index, isUpcoming),
      );

  const externalEmails = (data.externalEmails ?? [])
    .map((email) => email?.trim())
    .filter((email): email is string => Boolean(email));
  const externalEmailsNotified = (data.externalEmailsNotified ?? [])
    .map((email) => email?.trim())
    .filter((email): email is string => Boolean(email));

  return {
    id: String(data.eventId),
    organizer: data.eventOrganizer ?? "",
    name: data.eventTitle ?? "",
    startsAt: formatLocalDateTime(data.eventStart),
    endsAt: formatLocalDateTime(data.eventEnd),
    location: data.eventLocation ?? "",
    content: data.eventAbstraction ?? "",
    audience: options.filter(
      (option) => !option.startsWith(GUEST_PREFIX),
    ) as Audience[],
    attachment: fileNames.length > 0 ? { name: fileNames[0] } : null,
    fileNames,
    ...(externalEmails.length > 0 ? { externalEmails } : {}),
    ...(externalEmailsNotified.length > 0 ? { externalEmailsNotified } : {}),
    ...(data.attendanceSummary !== undefined
      ? { attendanceSummary: data.attendanceSummary }
      : {}),
    guests,
    participants,
  };
};
