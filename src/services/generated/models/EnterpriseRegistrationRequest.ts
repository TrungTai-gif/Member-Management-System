/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Gender } from './Gender';
export type EnterpriseRegistrationRequest = {
    nameVi?: string | null;
    nameEn?: string | null;
    shortName?: string | null;
    headOffice?: string | null;
    transactionOffice?: string | null;
    taxCode?: string | null;
    phone?: string | null;
    email?: string | null;
    website?: string | null;
    fanpage?: string | null;
    foundedDate?: string | null;
    industry?: string | null;
    field?: string | null;
    size?: string | null;
    markets?: Array<string> | null;
    targetCustomers?: Array<string> | null;
    memberTierId?: number | null;
    isAffiliate?: boolean;
    leaderName?: string | null;
    leaderPosition?: string | null;
    leaderPhone?: string | null;
    leaderEmail?: string | null;
    leaderGender?: Gender;
    leaderBirthday?: string | null;
};

