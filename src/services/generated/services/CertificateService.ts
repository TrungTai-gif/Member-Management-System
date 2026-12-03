/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Certificate } from '../models/Certificate';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class CertificateService {
    /**
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiCertificate(
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Certificate',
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
    public static postApiCertificate(
        requestBody?: Certificate,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Certificate',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param code
     * @returns any OK
     * @throws ApiError
     */
    public static getApiCertificate1(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Certificate/{code}',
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
    public static putApiCertificate(
        code: string,
        requestBody?: Certificate,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Certificate/{code}',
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
    public static deleteApiCertificate(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Certificate/{code}',
            path: {
                'code': code,
            },
        });
    }
}
