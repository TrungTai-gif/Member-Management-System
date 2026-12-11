/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { FeeYearBreakdownItem } from './FeeYearBreakdownItem';
export type DueMemberFeeSummary = {
    loginCode?: string | null;
    fullName?: string | null;
    email?: string | null;
    organisationName?: string | null;
    unpaidYears?: Array<FeeYearBreakdownItem> | null;
    totalRemaining?: number;
};

