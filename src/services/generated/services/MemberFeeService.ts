/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { DueMemberFeeSummary } from '../models/DueMemberFeeSummary';
import type { FeeReminderRunReport } from '../models/FeeReminderRunReport';
import type { MemberFee } from '../models/MemberFee';
import type { MemberFeePagedResult } from '../models/MemberFeePagedResult';
import type { MembershipFeeReminderLog } from '../models/MembershipFeeReminderLog';
import type { SingleFeeReminderResult } from '../models/SingleFeeReminderResult';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class MemberFeeService {
    /**
     * @param year
     * @param pageNumber
     * @param pageSize
     * @returns MemberFeePagedResult OK
     * @throws ApiError
     */
    public static getApiMemberFee(
        year?: number,
        pageNumber: number = 1,
        pageSize: number = 20,
    ): CancelablePromise<MemberFeePagedResult> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/MemberFee',
            query: {
                'year': year,
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
        });
    }
    /**
     * @param requestBody
     * @returns MemberFee OK
     * @throws ApiError
     */
    public static postApiMemberFee(
        requestBody?: MemberFee,
    ): CancelablePromise<MemberFee> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/MemberFee',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @returns DueMemberFeeSummary OK
     * @throws ApiError
     */
    public static getApiMemberFeeDueMembers(): CancelablePromise<Array<DueMemberFeeSummary>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/MemberFee/due-members',
        });
    }
    /**
     * @param ignoreCooldown
     * @returns FeeReminderRunReport OK
     * @throws ApiError
     */
    public static postApiMemberFeeSendReminders(
        ignoreCooldown: boolean = false,
    ): CancelablePromise<FeeReminderRunReport> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/MemberFee/send-reminders',
            query: {
                'ignoreCooldown': ignoreCooldown,
            },
        });
    }
    /**
     * @param loginCode
     * @returns SingleFeeReminderResult OK
     * @throws ApiError
     */
    public static postApiMemberFeeSendReminder(
        loginCode: string,
    ): CancelablePromise<SingleFeeReminderResult> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/MemberFee/send-reminder/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
            errors: {
                400: `Bad Request`,
                404: `Not Found`,
            },
        });
    }
    /**
     * @param pageNumber
     * @param pageSize
     * @returns MembershipFeeReminderLog OK
     * @throws ApiError
     */
    public static getApiMemberFeeReminderLogs(
        pageNumber: number = 1,
        pageSize: number = 50,
    ): CancelablePromise<Array<MembershipFeeReminderLog>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/MemberFee/reminder-logs',
            query: {
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns MemberFee OK
     * @throws ApiError
     */
    public static putApiMemberFee(
        id: number,
        requestBody?: MemberFee,
    ): CancelablePromise<MemberFee> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/MemberFee/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @returns boolean OK
     * @throws ApiError
     */
    public static deleteApiMemberFee(
        id: number,
    ): CancelablePromise<boolean> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/MemberFee/{id}',
            path: {
                'id': id,
            },
        });
    }
}
