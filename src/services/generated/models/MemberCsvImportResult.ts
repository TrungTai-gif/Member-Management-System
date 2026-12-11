/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { MemberCsvImportItemResult } from './MemberCsvImportItemResult';
export type MemberCsvImportResult = {
    totalRows?: number;
    waitingPaymentCount?: number;
    completedCount?: number;
    skippedCount?: number;
    items?: Array<MemberCsvImportItemResult> | null;
    errors?: Array<string> | null;
};

