/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { InvitationSendReport } from '../models/InvitationSendReport';
import type { InvitationSendRequest } from '../models/InvitationSendRequest';
import type { JoinMeeting } from '../models/JoinMeeting';
import type { Meeting } from '../models/Meeting';
import type { MeetingDeleteResult } from '../models/MeetingDeleteResult';
import type { MeetingParticipantItem } from '../models/MeetingParticipantItem';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class MeetingService {
    /**
     * @param meetingId
     * @returns Meeting OK
     * @throws ApiError
     */
    public static getApiMeeting(
        meetingId: number,
    ): CancelablePromise<Meeting> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Meeting/{meetingId}',
            path: {
                'meetingId': meetingId,
            },
            errors: {
                404: `Not Found`,
            },
        });
    }
    /**
     * @param meetingId
     * @param requestBody
     * @returns Meeting OK
     * @throws ApiError
     */
    public static putApiMeeting(
        meetingId: number,
        requestBody?: Meeting,
    ): CancelablePromise<Meeting> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Meeting/{meetingId}',
            path: {
                'meetingId': meetingId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request`,
                404: `Not Found`,
            },
        });
    }
    /**
     * @param meetingId
     * @returns MeetingDeleteResult OK
     * @throws ApiError
     */
    public static deleteApiMeeting(
        meetingId: number,
    ): CancelablePromise<MeetingDeleteResult> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Meeting/{meetingId}',
            path: {
                'meetingId': meetingId,
            },
            errors: {
                400: `Bad Request`,
                404: `Not Found`,
            },
        });
    }
    /**
     * @param meetingId
     * @returns any OK
     * @throws ApiError
     */
    public static getApiMeetingParticipants(
        meetingId: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Meeting/{meetingId}/participants',
            path: {
                'meetingId': meetingId,
            },
            errors: {
                404: `Not Found`,
            },
        });
    }
    /**
     * @param month
     * @param year
     * @param memberCode
     * @param type
     * @returns any OK
     * @throws ApiError
     */
    public static getApiMeeting1(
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
     * @param memberCode
     * @param status
     * @returns MeetingParticipantItem OK
     * @throws ApiError
     */
    public static putApiMeetingAttendance(
        meetingId: number,
        memberCode: string,
        status: string = 'Confirmed',
    ): CancelablePromise<MeetingParticipantItem> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Meeting/{meetingId}/attendance/{memberCode}',
            path: {
                'meetingId': meetingId,
                'memberCode': memberCode,
            },
            query: {
                'status': status,
            },
            errors: {
                404: `Not Found`,
            },
        });
    }
    /**
     * @param token
     * @param status
     * @param action
     * @param nlog
     * @returns any OK
     * @throws ApiError
     */
    public static getApiMeetingRsvp(
        token?: string,
        status?: string,
        action?: string,
        nlog?: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Meeting/rsvp',
            query: {
                'token': token,
                'status': status,
                'action': action,
                'nlog': nlog,
            },
        });
    }
    /**
     * @param meetingId
     * @param requestBody
     * @returns InvitationSendReport OK
     * @throws ApiError
     */
    public static postApiMeetingSendInvitations(
        meetingId: number,
        requestBody?: InvitationSendRequest,
    ): CancelablePromise<InvitationSendReport> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Meeting/{meetingId}/send-invitations',
            path: {
                'meetingId': meetingId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `Not Found`,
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
