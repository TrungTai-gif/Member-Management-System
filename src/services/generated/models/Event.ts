/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { JoinEvent } from './JoinEvent';
export type Event = {
    eventId?: number;
    eventTitle?: string | null;
    eventStart?: string;
    eventEnd?: string;
    eventOrganizer?: string | null;
    eventLocation?: string | null;
    eventAbstraction?: string | null;
    eventOptions?: Array<string> | null;
    joinEvents?: Array<JoinEvent> | null;
};

