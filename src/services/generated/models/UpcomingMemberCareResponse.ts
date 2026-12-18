/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { UpcomingMemberCareItem } from './UpcomingMemberCareItem';
export type UpcomingMemberCareResponse = {
    todayVn?: string | null;
    windowDays?: number;
    totalCount?: number;
    birthdaysCount?: number;
    joinAnniversariesCount?: number;
    foundedMilestonesCount?: number;
    items?: Array<UpcomingMemberCareItem> | null;
};

