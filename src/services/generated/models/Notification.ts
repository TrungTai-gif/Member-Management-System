/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { NotificationRecipientDetail } from './NotificationRecipientDetail';
export type Notification = {
    id: number;
    title: string;
    programCode?: string | null;
    channel: string;
    sendAt?: string;
    content: string;
    recipientIds?: Array<string> | null;
    externalEmails?: Array<string> | null;
    creator: string;
    createdAt?: string;
    status: string;
    totalRecipients?: number;
    sentCount?: number;
    failedCount?: number;
    pendingCount?: number;
    badgeColor?: string | null;
    statusText?: string | null;
    recipientDetails?: Array<NotificationRecipientDetail> | null;
};

