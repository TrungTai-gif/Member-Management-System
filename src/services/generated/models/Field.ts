/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { FieldGroup } from './FieldGroup';
import type { Industry } from './Industry';
export type Field = {
    code: string;
    name: string;
    description?: string | null;
    industryCode: string;
    industry?: Industry;
    groups?: Array<FieldGroup> | null;
};

