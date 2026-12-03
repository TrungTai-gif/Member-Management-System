/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Organization } from '../models/Organization';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class OrganizationService {
    /**
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiOrganization(
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Organization',
            query: {
                'searchText': searchText,
            },
        });
    }
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiOrganization(
        requestBody?: Organization,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Organization',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param code
     * @returns any OK
     * @throws ApiError
     */
    public static getApiOrganization1(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Organization/{code}',
            path: {
                'code': code,
            },
        });
    }
    /**
     * @param code
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static putApiOrganization(
        code: string,
        requestBody?: Organization,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Organization/{code}',
            path: {
                'code': code,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param code
     * @returns any OK
     * @throws ApiError
     */
    public static deleteApiOrganization(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Organization/{code}',
            path: {
                'code': code,
            },
        });
    }
}
