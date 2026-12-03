/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Market } from '../models/Market';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class MarketService {
    /**
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiMarket(
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Market',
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
    public static postApiMarket(
        requestBody?: Market,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Market',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param code
     * @returns any OK
     * @throws ApiError
     */
    public static getApiMarket1(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Market/{code}',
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
    public static putApiMarket(
        code: string,
        requestBody?: Market,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Market/{code}',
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
    public static deleteApiMarket(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Market/{code}',
            path: {
                'code': code,
            },
        });
    }
}
