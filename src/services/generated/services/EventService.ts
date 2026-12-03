/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Event } from '../models/Event';
import type { JoinEvent } from '../models/JoinEvent';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class EventService {
    /**
     * @param from
     * @param to
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiEventCount(
        from: string,
        to: string,
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Event/count/{from}/{to}',
            path: {
                'from': from,
                'to': to,
            },
            query: {
                'searchText': searchText,
            },
        });
    }
    /**
     * @param from
     * @param to
     * @param pageNumber
     * @param pageSize
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiEventEvents(
        from: string,
        to: string,
        pageNumber: number,
        pageSize: number,
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Event/events/{from}/{to}/{pageNumber}/{pageSize}',
            path: {
                'from': from,
                'to': to,
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
            query: {
                'searchText': searchText,
            },
        });
    }
    /**
     * @param memberType
     * @returns any OK
     * @throws ApiError
     */
    public static getApiEventEventbymembertype(
        memberType: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Event/eventbymembertype/{memberType}',
            path: {
                'memberType': memberType,
            },
        });
    }
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiEventJoinevent(
        requestBody?: JoinEvent,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Event/joinevent',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiEvent(
        requestBody?: Event,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Event',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param eventId
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static putApiEvent(
        eventId: number,
        requestBody?: Event,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Event/{eventId}',
            path: {
                'eventId': eventId,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param eventId
     * @returns any OK
     * @throws ApiError
     */
    public static deleteApiEvent(
        eventId: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Event/{eventId}',
            path: {
                'eventId': eventId,
            },
        });
    }
    /**
     * @param loginCode
     * @param quarter
     * @param year
     * @returns any OK
     * @throws ApiError
     */
    public static getApiEventMobile(
        loginCode: string,
        quarter: number,
        year: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Event/mobile/{loginCode}/{quarter}/{year}',
            path: {
                'loginCode': loginCode,
                'quarter': quarter,
                'year': year,
            },
        });
    }
}
