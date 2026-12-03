/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { TargetCustomer } from '../models/TargetCustomer';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class TargetCustomerService {
    /**
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiTargetCustomer(
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/TargetCustomer',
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
    public static postApiTargetCustomer(
        requestBody?: TargetCustomer,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/TargetCustomer',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param code
     * @returns any OK
     * @throws ApiError
     */
    public static getApiTargetCustomer1(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/TargetCustomer/{code}',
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
    public static putApiTargetCustomer(
        code: string,
        requestBody?: TargetCustomer,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/TargetCustomer/{code}',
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
    public static deleteApiTargetCustomer(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/TargetCustomer/{code}',
            path: {
                'code': code,
            },
        });
    }
}
