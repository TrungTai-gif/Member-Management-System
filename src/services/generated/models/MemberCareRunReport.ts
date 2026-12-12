/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { MemberCareRunDetail } from './MemberCareRunDetail';
export type MemberCareRunReport = {
    runDateVn?: string | null;
    birthdayEligibleCount?: number;
    joinAnniversaryEligibleCount?: number;
    foundedMilestoneEligibleCount?: number;
    sentCount?: number;
    skippedDuplicateCount?: number;
    failedCount?: number;
    details?: Array<MemberCareRunDetail> | null;
};

