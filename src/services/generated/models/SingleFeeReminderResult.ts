/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type SingleFeeReminderResult = {
    found?: boolean;
    sent?: boolean;
    statusCode?: number;
    loginCode?: string | null;
    memberName?: string | null;
    email?: string | null;
    amountDue?: number;
    unpaidYears?: Array<number> | null;
    qrOrderCode?: string | null;
    status?: string | null;
    message?: string | null;
    sentAt?: string;
};

