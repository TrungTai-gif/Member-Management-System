/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { JoinMeeting } from './JoinMeeting';
export type Meeting = {
    meetingId?: number;
    meetingTitle?: string | null;
    meetingStart?: string;
    meetingDuration?: number;
    meetingOrganizer?: string | null;
    meetingLocation?: string | null;
    meetingAbstraction?: string | null;
    meetingType?: string | null;
    meetingOptions?: Array<string> | null;
    joinMeetings?: Array<JoinMeeting> | null;
};

