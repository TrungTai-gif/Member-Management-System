/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { PublicCatalogOptionDto } from './PublicCatalogOptionDto';
import type { PublicRegistrationTierDto } from './PublicRegistrationTierDto';
export type PublicRegistrationInfoResponse = {
    currentYear?: number;
    currentQuarter?: number;
    firstYearRate?: number;
    enterpriseJoiningFee?: number;
    individualJoiningFee?: number;
    individualAnnualFee?: number;
    estimatedIndividualFee?: number;
    policyNote?: string | null;
    enterpriseTiers?: Array<PublicRegistrationTierDto> | null;
    industries?: Array<PublicCatalogOptionDto> | null;
    fields?: Array<PublicCatalogOptionDto> | null;
    markets?: Array<PublicCatalogOptionDto> | null;
    targetCustomers?: Array<PublicCatalogOptionDto> | null;
};

