/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { JoinMeeting } from './JoinMeeting';
import type { MeetingAttendanceSummary } from './MeetingAttendanceSummary';
import type { MeetingParticipantItem } from './MeetingParticipantItem';
export type Meeting = {
    meetingId?: number;
    meetingTitle?: string | null;
    meetingStart?: string;
    meetingDuration?: number;
    scheduleUpdatedAt?: string | null;
    meetingOrganizer?: string | null;
    meetingLocation?: string | null;
    meetingAbstraction?: string | null;
    meetingType?: string | null;
    meetingOptions?: Array<string> | null;
    joinMeetings?: Array<JoinMeeting> | null;
    participants?: Array<MeetingParticipantItem> | null;
    attendanceSummary?: MeetingAttendanceSummary;
    externalEmails?: Array<string> | null;
    externalEmailsNotified?: Array<string> | null;
};

