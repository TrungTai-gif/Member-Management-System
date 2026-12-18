/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { EventAttendanceSummary } from './EventAttendanceSummary';
import type { EventParticipantItem } from './EventParticipantItem';
import type { JoinEvent } from './JoinEvent';
export type Event = {
    eventId?: number;
    eventTitle?: string | null;
    eventStart?: string;
    eventEnd?: string;
    scheduleUpdatedAt?: string | null;
    eventOrganizer?: string | null;
    eventLocation?: string | null;
    eventAbstraction?: string | null;
    eventOptions?: Array<string> | null;
    joinEvents?: Array<JoinEvent> | null;
    externalEmails?: Array<string> | null;
    externalEmailsNotified?: Array<string> | null;
    fileNames?: Array<string> | null;
    participants?: Array<EventParticipantItem> | null;
    attendanceSummary?: EventAttendanceSummary;
};

