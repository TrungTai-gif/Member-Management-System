/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Club } from '../models/Club';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class ClubService {
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiClub(
        requestBody?: Club,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Club',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @returns any OK
     * @throws ApiError
     */
    public static getApiClub(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Club',
        });
    }
    /**
     * @param code
     * @returns any OK
     * @throws ApiError
     */
    public static getApiClubBycode(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Club/bycode/{code}',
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
    public static putApiClub(
        code: string,
        requestBody?: Club,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Club/{code}',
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
    public static deleteApiClub(
        code: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Club/{code}',
            path: {
                'code': code,
            },
        });
    }
    /**
     * @param code
     * @param loginCode
     * @returns any OK
     * @throws ApiError
     */
    public static deleteApiClubMember(
        code: string,
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Club/member/{code}/{loginCode}',
            path: {
                'code': code,
                'loginCode': loginCode,
            },
        });
    }
    /**
     * @param code
     * @param loginCode
     * @returns any OK
     * @throws ApiError
     */
    public static getApiClubMember(
        code: string,
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Club/member/{code}/{loginCode}',
            path: {
                'code': code,
                'loginCode': loginCode,
            },
        });
    }
}
