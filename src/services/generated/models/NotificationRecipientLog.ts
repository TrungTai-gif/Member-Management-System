/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type NotificationRecipientLog = {
    id?: number;
    notificationId?: number;
    recipientCode?: string | null;
    recipientName?: string | null;
    email: string;
    isExternal?: boolean;
    status: string;
    errorMessage?: string | null;
    attemptCount?: number;
    provider?: string | null;
    sentAt?: string | null;
    participationStatus: string;
    participationRespondedAt?: string | null;
    memberType?: string | null;
    memberTypeLabel?: string | null;
    isDeleted?: boolean;
    isActive?: boolean;
};

