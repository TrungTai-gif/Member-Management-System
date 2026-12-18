/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { PaymentHistoryItem } from './PaymentHistoryItem';
export type PaymentHistoryPagedResult = {
    items?: Array<PaymentHistoryItem> | null;
    totalCount?: number;
    pageNumber?: number;
    pageSize?: number;
    readonly totalPages?: number;
    sum?: number;
    totalAdvanceAmount?: number;
};

