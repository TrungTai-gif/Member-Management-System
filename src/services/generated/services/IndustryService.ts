/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Industry } from '../models/Industry';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class IndustryService {
    /**
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiIndustry(
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Industry',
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
    public static postApiIndustry(
        requestBody?: Industry,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Industry',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param code
     * @returns any OK
     * @throws ApiError
     */
    public static getApiIndustry1(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Industry/{code}',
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
    public static putApiIndustry(
        code: string,
        requestBody?: Industry,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Industry/{code}',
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
    public static deleteApiIndustry(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Industry/{code}',
            path: {
                'code': code,
            },
        });
    }
}
