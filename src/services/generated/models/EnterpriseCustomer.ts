/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Contact } from './Contact';
import type { MemberTier } from './MemberTier';
export type EnterpriseCustomer = {
    loginCode?: string | null;
    cardCode?: string | null;
    nameVi: string;
    nameEn?: string | null;
    shortName?: string | null;
    headOffice: string;
    transactionOffice?: string | null;
    taxCode?: string | null;
    phone: string;
    website?: string | null;
    fanpage?: string | null;
    foundedDate?: string | null;
    charterCapital?: number | null;
    revenue2021?: number | null;
    email: string;
    password?: string | null;
    industry?: string | null;
    field?: string | null;
    markets?: Array<string> | null;
    targetCustomers?: Array<string> | null;
    size?: string | null;
    createdDate?: string | null;
    certificate?: string | null;
    award?: string | null;
    commendation?: string | null;
    leaderEmail?: string | null;
    leader?: Contact;
    contacts?: Array<Contact> | null;
    clubs?: Array<string> | null;
    memberTierId?: number | null;
    memberTier?: MemberTier;
    isAffiliate?: boolean | null;
    isActive?: boolean | null;
};

