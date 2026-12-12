/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { InvitationSendRecipientOutcome } from './InvitationSendRecipientOutcome';
export type InvitationSendReport = {
    targetId?: number;
    targetType?: string | null;
    totalTargeted?: number;
    sentCount?: number;
    skippedOrFailedCount?: number;
    details?: Array<InvitationSendRecipientOutcome> | null;
};

