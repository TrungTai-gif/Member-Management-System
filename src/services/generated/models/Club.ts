/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Contact } from './Contact';
export type Club = {
    code: string;
    nameVi: string;
    nameEn?: string | null;
    shortName?: string | null;
    address?: string | null;
    taxCode?: string | null;
    phone?: string | null;
    email?: string | null;
    website?: string | null;
    fanpage?: string | null;
    foundedDate?: string | null;
    decision?: string | null;
    industry?: string | null;
    field?: string | null;
    market?: string | null;
    memberCount?: number | null;
    contacts?: Array<Contact> | null;
    members?: Array<string> | null;
    isActive?: boolean;
};

