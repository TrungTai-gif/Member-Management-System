import type { EventAttendanceSummary } from "../services/generated";

export type ActivityMode = "create" | "view" | "edit";
export type ActivityStatus = "upcoming" | "ongoing" | "ended";
export type Audience =
  | "committee"
  | "unit"
  | "linked"
  | "individual"
  | "business-partner"
  | "individual-partner";

export interface ActivityFile {
  name: string;
  file?: File;
}

export interface ActivityGuest {
  id: string;
  name: string;
  email: string;
}

export type ActivityParticipantStatus =
  | "attended"
  | "registered"
  | "declined"
  | "invited";

export interface ActivityParticipant {
  id: string;
  code: string;
  name: string;
  email: string;
  audience: Audience;
  attended: boolean;
  joinedAt: string;
  registeredAt?: string;
  checkedInAt?: string;
  checkedInBy?: string;
  memberType?: string;
  memberTypeLabel?: string;
  isDeleted?: boolean;
  isActive?: boolean;
  isExternal?: boolean;
  phone?: string;
  status?: ActivityParticipantStatus;
  isInvited?: boolean;
}

export interface ActivityValues {
  name: string;
  startsAt: string;
  endsAt: string;
  location: string;
  content: string;
  audience: Audience[];
  attachment: ActivityFile | null;
  guests: ActivityGuest[];
  externalEmails?: string[];
}

export interface ActivityRecord extends ActivityValues {
  id: string;
  organizer?: string; // Người tổ chức (eventOrganizer), gửi lại khi cập nhật
  fileNames?: string[];
  externalEmailsNotified?: string[];
  attendanceSummary?: EventAttendanceSummary;
  participants: ActivityParticipant[];
}

export type ActivityErrors = Record<string, string>;
