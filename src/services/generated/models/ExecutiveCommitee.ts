/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Member } from './Member';
import type { Payment } from './Payment';
export type ExecutiveCommitee = {
    loginCode?: string | null;
    cardCode?: string | null;
    fullName?: string | null;
    email?: string | null;
    position?: string | null;
    period?: string | null;
    activityStatus?: string | null;
    dateOfBirth?: string;
    gender?: boolean;
    operationStatus?: boolean;
    organisationName?: string | null;
    organisationRole?: string | null;
    phone?: string | null;
    createdDate?: string | null;
    memberAddress?: string | null;
    major?: string | null;
    market?: string | null;
    objectiveCustomer?: string | null;
    memberType?: number;
    avatar?: string | null;
    avatarUrl?: string | null;
    avatarImage?: Blob | null;
    enterPriseCapacity?: string | null;
    webSite?: string | null;
    taxCode?: string | null;
    establishedDate?: string | null;
    enterpriseCapital?: number | null;
    certificate?: string | null;
    prize?: string | null;
    awardedSheet?: string | null;
    leaderName?: string | null;
    leaderBirthDate?: string | null;
    leaderPosition?: string | null;
    leaderPhoneNumber?: string | null;
    leaderGender?: boolean | null;
    leaderEmail?: string | null;
    responseForConnectionName?: string | null;
    responseForConnectionPosition?: string | null;
    responseForConnectionNumber?: string | null;
    responseForConnectionGender?: boolean | null;
    responseForConnectionEmail?: string | null;
    club?: string | null;
    password?: string | null;
    member?: Member;
    incumbency?: Array<string> | null;
    payments?: Array<Payment> | null;
};

