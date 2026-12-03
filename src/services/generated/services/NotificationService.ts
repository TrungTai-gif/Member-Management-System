/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Notification } from '../models/Notification';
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
     * @returns any OK
     * @throws ApiError
     */
    public static getApiNotification(
        pageNumber: number,
        pageSize: number,
        fromDate?: string,
        toDate?: string,
        searchText?: string,
    ): CancelablePromise<any> {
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
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiNotification(
        requestBody?: Notification,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Notification',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static putApiNotification(
        id: number,
        requestBody?: Notification,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Notification/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @returns any OK
     * @throws ApiError
     */
    public static deleteApiNotification(
        id: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Notification/{id}',
            path: {
                'id': id,
            },
        });
    }
}
