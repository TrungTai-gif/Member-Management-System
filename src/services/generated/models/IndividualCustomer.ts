/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Gender } from './Gender';
import type { Member } from './Member';
export type IndividualCustomer = {
    loginCode?: string | null;
    cardCode?: string | null;
    fullName: string;
    position?: string | null;
    birthday?: string | null;
    gender?: Gender;
    phone: string;
    email: string;
    unit?: string | null;
    industry?: string | null;
    field?: string | null;
    createdDate?: string | null;
    isBoard?: boolean | null;
    boardTitle?: string | null;
    boardTerm?: string | null;
    isActive?: boolean | null;
    password?: string | null;
    member?: Member;
};

