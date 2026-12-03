/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ExecutiveCommitee } from './ExecutiveCommitee';
import type { MemberFee } from './MemberFee';
export type Payment = {
    year?: number;
    loginCode?: string | null;
    paymentAmount?: number;
    paymentDate?: string;
    paymentNote?: string | null;
    executiveCommitee?: ExecutiveCommitee;
    memberFee?: MemberFee;
};

