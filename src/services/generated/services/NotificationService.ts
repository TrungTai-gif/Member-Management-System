/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { EmailProviderResult } from '../models/EmailProviderResult';
import type { Notification } from '../models/Notification';
import type { NotificationPagedResult } from '../models/NotificationPagedResult';
import type { NotificationRecipientLog } from '../models/NotificationRecipientLog';
import type { NotificationRetryResult } from '../models/NotificationRetryResult';
import type { SendExternalEmailRequest } from '../models/SendExternalEmailRequest';
import type { TestEmailRequest } from '../models/TestEmailRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class NotificationService {
    /**
     * @param pageNumber
     * @param pageSize
     * @param fromDate
     * @param toDate
     * @param searchText
     * @returns Notification OK
     * @throws ApiError
     */
    public static getApiNotification(
        pageNumber: number,
        pageSize: number,
        fromDate?: string,
        toDate?: string,
        searchText?: string,
    ): CancelablePromise<Array<Notification>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Notification/{pageNumber}/{pageSize}',
            path: {
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
            query: {
                'fromDate': fromDate,
                'toDate': toDate,
                'searchText': searchText,
            },
        });
    }
    /**
     * @param fromDate
     * @param toDate
     * @param searchText
     * @param status
     * @param pageNumber
     * @param pageSize
     * @returns NotificationPagedResult OK
     * @throws ApiError
     */
    public static getApiNotificationPaged(
        fromDate?: string,
        toDate?: string,
        searchText?: string,
        status?: string,
        pageNumber: number = 1,
        pageSize: number = 20,
    ): CancelablePromise<NotificationPagedResult> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Notification/paged',
            query: {
                'fromDate': fromDate,
                'toDate': toDate,
                'searchText': searchText,
                'status': status,
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
        });
    }
    /**
     * @param id
     * @returns Notification OK
     * @throws ApiError
     */
    public static getApiNotification1(
        id: number,
    ): CancelablePromise<Notification> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Notification/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Not Found`,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns Notification OK
     * @throws ApiError
     */
    public static putApiNotification(
        id: number,
        requestBody?: Notification,
    ): CancelablePromise<Notification> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Notification/{id}',
            path: {
                'id': id,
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
     * @param id
     * @returns boolean OK
     * @throws ApiError
     */
    public static deleteApiNotification(
        id: number,
    ): CancelablePromise<boolean> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Notification/{id}',
            path: {
                'id': id,
            },
            errors: {
                400: `Bad Request`,
                404: `Not Found`,
            },
        });
    }
    /**
     * @param loginCode
     * @returns Notification OK
     * @throws ApiError
     */
    public static getApiNotificationMobile(
        loginCode: string,
    ): CancelablePromise<Array<Notification>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Notification/mobile/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
        });
    }
    /**
     * @param id
     * @param status
     * @returns NotificationRecipientLog OK
     * @throws ApiError
     */
    public static getApiNotificationRecipients(
        id: number,
        status?: string,
    ): CancelablePromise<Array<NotificationRecipientLog>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Notification/{id}/recipients',
            path: {
                'id': id,
            },
            query: {
                'status': status,
            },
        });
    }
    /**
     * @param token
     * @param status
     * @param action
     * @returns any OK
     * @throws ApiError
     */
    public static getApiNotificationRsvp(
        token?: string,
        status?: string,
        action?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Notification/rsvp',
            query: {
                'token': token,
                'status': status,
                'action': action,
            },
        });
    }
    /**
     * @param id
     * @param memberCode
     * @param status
     * @returns NotificationRecipientLog OK
     * @throws ApiError
     */
    public static putApiNotificationAttendance(
        id: number,
        memberCode: string,
        status: string = 'Confirmed',
    ): CancelablePromise<NotificationRecipientLog> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Notification/{id}/attendance/{memberCode}',
            path: {
                'id': id,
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
     * @param id
     * @returns NotificationRetryResult OK
     * @throws ApiError
     */
    public static postApiNotificationRetryFailed(
        id: number,
    ): CancelablePromise<NotificationRetryResult> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Notification/{id}/retry-failed',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param requestBody
     * @returns NotificationRetryResult OK
     * @throws ApiError
     */
    public static postApiNotificationSendExternal(
        requestBody?: SendExternalEmailRequest,
    ): CancelablePromise<NotificationRetryResult> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Notification/send-external',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns EmailProviderResult OK
     * @throws ApiError
     */
    public static postApiNotificationTestEmail(
        requestBody?: TestEmailRequest,
    ): CancelablePromise<EmailProviderResult> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Notification/test-email',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns Notification OK
     * @throws ApiError
     */
    public static postApiNotification(
        requestBody?: Notification,
    ): CancelablePromise<Notification> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Notification',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
