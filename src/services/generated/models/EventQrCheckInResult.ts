/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { EventAttendanceSummary } from './EventAttendanceSummary';
export type EventQrCheckInResult = {
    success?: boolean;
    alreadyCheckedIn?: boolean;
    eventId?: number;
    eventTitle?: string | null;
    participantType?: string | null;
    participantKey?: string | null;
    participantName?: string | null;
    memberTypeLabel?: string | null;
    email?: string | null;
    phone?: string | null;
    status?: string | null;
    checkedInAt?: string;
    checkedInBy?: string | null;
    message?: string | null;
    attendanceSummary?: EventAttendanceSummary;
};

