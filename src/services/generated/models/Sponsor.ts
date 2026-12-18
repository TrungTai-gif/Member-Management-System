/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Member } from './Member';
export type Sponsor = {
    id?: number;
    memberCode?: string | null;
    memberName?: string | null;
    quantity?: number;
    unitPrice?: number;
    sponsorContent?: string | null;
    productName?: string | null;
    files?: Array<Blob> | null;
    unitCalculation?: string | null;
    sponsorDate?: string;
    receivedBy?: string | null;
    receivedByUserName?: string | null;
    fileNames?: Array<string> | null;
    member?: Member;
};

