/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ExecutivePaymentStatus } from './ExecutivePaymentStatus';
export type PaymentStatusPagedResult = {
    items?: Array<ExecutivePaymentStatus> | null;
    totalCount?: number;
    pageNumber?: number;
    pageSize?: number;
    readonly totalPages?: number;
    totalHaveToPay?: number;
    totalAdvancePaidAmount?: number;
    totalCollectedAmount?: number;
};

