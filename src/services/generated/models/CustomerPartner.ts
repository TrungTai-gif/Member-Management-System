/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Contact } from './Contact';
import type { Member } from './Member';
export type CustomerPartner = {
    loginCode?: string | null;
    cardCode?: string | null;
    nameVi: string;
    nameEn?: string | null;
    shortName?: string | null;
    isInternational?: boolean | null;
    headOffice: string;
    transactionOffice?: string | null;
    taxCode?: string | null;
    phone?: string | null;
    website?: string | null;
    fanpage?: string | null;
    password?: string | null;
    leaderEmail: string;
    leaderName?: string | null;
    leaderPhone?: string | null;
    leaderPosition?: string | null;
    leaderGender?: boolean | null;
    isOperating?: boolean;
    createdDate?: string | null;
    contacts?: Array<Contact> | null;
    member?: Member;
};

