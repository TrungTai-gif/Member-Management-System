/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Event } from '../models/Event';
import type { EventDeleteResult } from '../models/EventDeleteResult';
import type { EventParticipantItem } from '../models/EventParticipantItem';
import type { EventQrCheckInRequest } from '../models/EventQrCheckInRequest';
import type { EventQrCheckInResult } from '../models/EventQrCheckInResult';
import type { ExternalGuestCheckInRequest } from '../models/ExternalGuestCheckInRequest';
import type { InvitationSendReport } from '../models/InvitationSendReport';
import type { InvitationSendRequest } from '../models/InvitationSendRequest';
import type { JoinEvent } from '../models/JoinEvent';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class EventService {
    /**
     * @param eventId
     * @returns Event OK
     * @throws ApiError
     */
    public static getApiEvent(
        eventId: number,
    ): CancelablePromise<Event> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Event/{eventId}',
            path: {
                'eventId': eventId,
            },
            errors: {
                404: `Not Found`,
            },
        });
    }
    /**
     * @param eventId
     * @param requestBody
     * @returns Event OK
     * @throws ApiError
     */
    public static putApiEvent(
        eventId: number,
        requestBody?: Event,
    ): CancelablePromise<Event> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Event/{eventId}',
            path: {
                'eventId': eventId,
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
     * @param eventId
     * @returns EventDeleteResult OK
     * @throws ApiError
     */
    public static deleteApiEvent(
        eventId: number,
    ): CancelablePromise<EventDeleteResult> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Event/{eventId}',
            path: {
                'eventId': eventId,
            },
            errors: {
                400: `Bad Request`,
                404: `Not Found`,
            },
        });
    }
    /**
     * @param eventId
     * @returns any OK
     * @throws ApiError
     */
    public static getApiEventParticipants(
        eventId: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Event/{eventId}/participants',
            path: {
                'eventId': eventId,
            },
            errors: {
                404: `Not Found`,
            },
        });
    }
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
        searchText: string = '',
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
        searchText: string = '',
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
     * @param eventId
     * @param memberCode
     * @param status
     * @returns EventParticipantItem OK
     * @throws ApiError
     */
    public static postApiEventCheckIn(
        eventId: number,
        memberCode: string,
        status?: string,
    ): CancelablePromise<EventParticipantItem> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Event/{eventId}/check-in/{memberCode}',
            path: {
                'eventId': eventId,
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
     * @param eventId
     * @param requestBody
     * @returns EventQrCheckInResult OK
     * @throws ApiError
     */
    public static postApiEventCheckInQr(
        eventId: number,
        requestBody?: EventQrCheckInRequest,
    ): CancelablePromise<EventQrCheckInResult> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Event/{eventId}/check-in-qr',
            path: {
                'eventId': eventId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request`,
                401: `Unauthorized`,
                403: `Forbidden`,
                404: `Not Found`,
            },
        });
    }
    /**
     * @param eventId
     * @param requestBody
     * @returns EventParticipantItem OK
     * @throws ApiError
     */
    public static postApiEventExternalGuestsCheckIn(
        eventId: number,
        requestBody?: ExternalGuestCheckInRequest,
    ): CancelablePromise<EventParticipantItem> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Event/{eventId}/external-guests/check-in',
            path: {
                'eventId': eventId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request`,
                401: `Unauthorized`,
                403: `Forbidden`,
                404: `Not Found`,
            },
        });
    }
    /**
     * @param token
     * @returns any OK
     * @throws ApiError
     */
    public static getApiEventCheckInQrImage(
        token?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Event/check-in-qr-image',
            query: {
                'token': token,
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
    public static getApiEventRsvp(
        token?: string,
        status?: string,
        action?: string,
        nlog?: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Event/rsvp',
            query: {
                'token': token,
                'status': status,
                'action': action,
                'nlog': nlog,
            },
        });
    }
    /**
     * @param eventId
     * @param requestBody
     * @returns InvitationSendReport OK
     * @throws ApiError
     */
    public static postApiEventSendInvitations(
        eventId: number,
        requestBody?: InvitationSendRequest,
    ): CancelablePromise<InvitationSendReport> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Event/{eventId}/send-invitations',
            path: {
                'eventId': eventId,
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
    /**
     * @param eventId
     * @returns string OK
     * @throws ApiError
     */
    public static getApiEventFiles(
        eventId: number,
    ): CancelablePromise<Array<string>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Event/{eventId}/files',
            path: {
                'eventId': eventId,
            },
        });
    }
    /**
     * @param eventId
     * @param formData
     * @returns any OK
     * @throws ApiError
     */
    public static postApiEventFiles(
        eventId: number,
        formData?: {
            Files?: Array<Blob>;
        },
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Event/{eventId}/files',
            path: {
                'eventId': eventId,
            },
            formData: formData,
            mediaType: 'multipart/form-data',
        });
    }
    /**
     * @param eventId
     * @param fileName
     * @returns any OK
     * @throws ApiError
     */
    public static getApiEventDownload(
        eventId: number,
        fileName: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Event/download/{eventId}/{fileName}',
            path: {
                'eventId': eventId,
                'fileName': fileName,
            },
        });
    }
    /**
     * @param eventId
     * @param fileName
     * @returns any OK
     * @throws ApiError
     */
    public static deleteApiEventFiles(
        eventId: number,
        fileName: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Event/{eventId}/files/{fileName}',
            path: {
                'eventId': eventId,
                'fileName': fileName,
            },
        });
    }
}
