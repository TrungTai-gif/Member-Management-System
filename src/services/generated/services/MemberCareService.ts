/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { MemberCareLogPagedResult } from '../models/MemberCareLogPagedResult';
import type { MemberCareRunReport } from '../models/MemberCareRunReport';
import type { UpcomingMemberCareResponse } from '../models/UpcomingMemberCareResponse';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class MemberCareService {
    /**
     * @param days
     * @param careType
     * @returns UpcomingMemberCareResponse OK
     * @throws ApiError
     */
    public static getApiMemberCareUpcoming(
        days: number = 30,
        careType?: string,
    ): CancelablePromise<UpcomingMemberCareResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/MemberCare/upcoming',
            query: {
                'days': days,
                'careType': careType,
            },
        });
    }
    /**
     * @param careType
     * @param pageNumber
     * @param pageSize
     * @returns MemberCareLogPagedResult OK
     * @throws ApiError
     */
    public static getApiMemberCareLogs(
        careType?: string,
        pageNumber: number = 1,
        pageSize: number = 50,
    ): CancelablePromise<MemberCareLogPagedResult> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/MemberCare/logs',
            query: {
                'careType': careType,
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
        });
    }
    /**
     * @returns MemberCareRunReport OK
     * @throws ApiError
     */
    public static postApiMemberCareRunDaily(): CancelablePromise<MemberCareRunReport> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/MemberCare/run-daily',
        });
    }
}
