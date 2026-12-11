/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Payment } from './Payment';
export type VietQrStatusResponse = {
    orderCode?: string | null;
    loginCode?: string | null;
    memberName?: string | null;
    targetYears?: Array<number> | null;
    expectedAmount?: number;
    paidAmount?: number;
    remainingAmount?: number;
    status?: string | null;
    externalTransactionId?: string | null;
    referenceCode?: string | null;
    gateway?: string | null;
    createdAt?: string;
    paidAt?: string | null;
    expiresAt?: string;
    payments?: Array<Payment> | null;
};

