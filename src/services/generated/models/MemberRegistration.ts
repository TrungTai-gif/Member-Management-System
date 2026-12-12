/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Gender } from './Gender';
export type MemberRegistration = {
    id?: number;
    registrationCode: string;
    memberType: string;
    status: string;
    memberTierId?: number | null;
    memberTierCode?: string | null;
    isAffiliate?: boolean;
    email: string;
    phone: string;
    industry?: string | null;
    field?: string | null;
    nameVi?: string | null;
    nameEn?: string | null;
    shortName?: string | null;
    taxCode?: string | null;
    headOffice?: string | null;
    transactionOffice?: string | null;
    website?: string | null;
    fanpage?: string | null;
    foundedDate?: string | null;
    size?: string | null;
    markets?: Array<string> | null;
    targetCustomers?: Array<string> | null;
    leaderName?: string | null;
    leaderPosition?: string | null;
    leaderPhone?: string | null;
    leaderEmail?: string | null;
    leaderGender?: Gender;
    leaderBirthday?: string | null;
    fullName?: string | null;
    position?: string | null;
    unit?: string | null;
    birthday?: string | null;
    gender?: Gender;
    isBoard?: boolean;
    boardTitle?: string | null;
    boardTerm?: string | null;
    businessLicenseFileName?: string | null;
    businessLicensePath?: string | null;
    expectedFirstYearAmount?: number;
    qrOrderCode?: string | null;
    approvedLoginCode?: string | null;
    approvedBy?: string | null;
    approvedAt?: string | null;
    rejectReason?: string | null;
    rejectedAt?: string | null;
    createdAt?: string;
    updatedAt?: string | null;
};

