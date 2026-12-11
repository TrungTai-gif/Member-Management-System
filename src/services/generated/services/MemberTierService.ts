/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { MemberTier } from '../models/MemberTier';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class MemberTierService {
    /**
     * @param onlyActive
     * @returns MemberTier OK
     * @throws ApiError
     */
    public static getApiMemberTier(
        onlyActive: boolean = true,
    ): CancelablePromise<Array<MemberTier>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/MemberTier',
            query: {
                'onlyActive': onlyActive,
            },
        });
    }
    /**
     * @param requestBody
     * @returns MemberTier OK
     * @throws ApiError
     */
    public static postApiMemberTier(
        requestBody?: MemberTier,
    ): CancelablePromise<MemberTier> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/MemberTier',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @returns MemberTier OK
     * @throws ApiError
     */
    public static getApiMemberTier1(
        id: number,
    ): CancelablePromise<MemberTier> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/MemberTier/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Not Found`,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns MemberTier OK
     * @throws ApiError
     */
    public static putApiMemberTier(
        id: number,
        requestBody?: MemberTier,
    ): CancelablePromise<MemberTier> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/MemberTier/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `Not Found`,
            },
        });
    }
}
