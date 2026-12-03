/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { JoinMeeting } from '../models/JoinMeeting';
import type { Meeting } from '../models/Meeting';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class MeetingService {
    /**
     * @param month
     * @param year
     * @param memberCode
     * @param type
     * @returns any OK
     * @throws ApiError
     */
    public static getApiMeeting(
        month: number,
        year: number,
        memberCode: string,
        type: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Meeting/{month}/{year}/{memberCode}/{type}',
            path: {
                'month': month,
                'year': year,
                'memberCode': memberCode,
                'type': type,
            },
        });
    }
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiMeetingJoinmeeting(
        requestBody?: JoinMeeting,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Meeting/joinmeeting',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param meetingId
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static putApiMeeting(
        meetingId: number,
        requestBody?: Meeting,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Meeting/{meetingId}',
            path: {
                'meetingId': meetingId,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param meetingId
     * @returns any OK
     * @throws ApiError
     */
    public static deleteApiMeeting(
        meetingId: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Meeting/{meetingId}',
            path: {
                'meetingId': meetingId,
            },
        });
    }
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiMeeting(
        requestBody?: Meeting,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Meeting',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
