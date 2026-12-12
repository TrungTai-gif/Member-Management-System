/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { AdvancePaymentRequest } from '../models/AdvancePaymentRequest';
import type { CreateVietQrRequest } from '../models/CreateVietQrRequest';
import type { ExecutivePaymentStatus } from '../models/ExecutivePaymentStatus';
import type { FeeDeleteCheckResult } from '../models/FeeDeleteCheckResult';
import type { Payment } from '../models/Payment';
import type { PaymentHistoryCountResult } from '../models/PaymentHistoryCountResult';
import type { PaymentHistoryPagedResult } from '../models/PaymentHistoryPagedResult';
import type { PaymentStatus } from '../models/PaymentStatus';
import type { PaymentStatusCountResult } from '../models/PaymentStatusCountResult';
import type { PaymentStatusPagedResult } from '../models/PaymentStatusPagedResult';
import type { SePayWebhookProcessResult } from '../models/SePayWebhookProcessResult';
import type { UpdatePaymentRequest } from '../models/UpdatePaymentRequest';
import type { VietQrPaymentResponse } from '../models/VietQrPaymentResponse';
import type { VietQrStatusResponse } from '../models/VietQrStatusResponse';
import type { YearNotPayItem } from '../models/YearNotPayItem';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class PaymentService {
    /**
     * @param requestBody
     * @returns Payment OK
     * @throws ApiError
     */
    public static postApiPayment(
        requestBody?: Payment,
    ): CancelablePromise<Payment> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Payment',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @returns ExecutivePaymentStatus OK
     * @throws ApiError
     */
    public static getApiPayment(): CancelablePromise<Array<ExecutivePaymentStatus>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment',
        });
    }
    /**
     * @param requestBody
     * @returns Payment OK
     * @throws ApiError
     */
    public static postApiPaymentAdvance(
        requestBody?: AdvancePaymentRequest,
    ): CancelablePromise<Array<Payment>> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Payment/advance',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns Payment OK
     * @throws ApiError
     */
    public static putApiPayment(
        id: number,
        requestBody?: UpdatePaymentRequest,
    ): CancelablePromise<Payment> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Payment/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `Not Found`,
            },
        });
    }
    /**
     * @param memberType
     * @param memberTierId
     * @param year
     * @param status
     * @param fromDate
     * @param toDate
     * @param searchText
     * @param pageNumber
     * @param pageSize
     * @param activeStatus
     * @returns PaymentStatusPagedResult OK
     * @throws ApiError
     */
    public static getApiPaymentPaged(
        memberType: string = 'All',
        memberTierId?: number,
        year?: number,
        status: string = 'all',
        fromDate?: string,
        toDate?: string,
        searchText?: string,
        pageNumber: number = 1,
        pageSize: number = 20,
        activeStatus: string = 'Active',
    ): CancelablePromise<PaymentStatusPagedResult> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment/paged',
            query: {
                'memberType': memberType,
                'memberTierId': memberTierId,
                'year': year,
                'status': status,
                'fromDate': fromDate,
                'toDate': toDate,
                'searchText': searchText,
                'pageNumber': pageNumber,
                'pageSize': pageSize,
                'activeStatus': activeStatus,
            },
        });
    }
    /**
     * @param memberType
     * @param memberTierId
     * @param year
     * @param status
     * @param fromDate
     * @param toDate
     * @param searchText
     * @param activeStatus
     * @returns PaymentStatusCountResult OK
     * @throws ApiError
     */
    public static getApiPaymentPagedCount(
        memberType: string = 'All',
        memberTierId?: number,
        year?: number,
        status: string = 'all',
        fromDate?: string,
        toDate?: string,
        searchText?: string,
        activeStatus: string = 'Active',
    ): CancelablePromise<PaymentStatusCountResult> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment/paged/count',
            query: {
                'memberType': memberType,
                'memberTierId': memberTierId,
                'year': year,
                'status': status,
                'fromDate': fromDate,
                'toDate': toDate,
                'searchText': searchText,
                'activeStatus': activeStatus,
            },
        });
    }
    /**
     * @param loginCode
     * @param memberType
     * @param year
     * @param fromDate
     * @param toDate
     * @param searchText
     * @param pageNumber
     * @param pageSize
     * @returns PaymentHistoryPagedResult OK
     * @throws ApiError
     */
    public static getApiPaymentHistory(
        loginCode?: string,
        memberType: string = 'All',
        year?: number,
        fromDate?: string,
        toDate?: string,
        searchText?: string,
        pageNumber: number = 1,
        pageSize: number = 20,
    ): CancelablePromise<PaymentHistoryPagedResult> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment/history',
            query: {
                'loginCode': loginCode,
                'memberType': memberType,
                'year': year,
                'fromDate': fromDate,
                'toDate': toDate,
                'searchText': searchText,
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
        });
    }
    /**
     * @param loginCode
     * @param memberType
     * @param year
     * @param fromDate
     * @param toDate
     * @param searchText
     * @returns PaymentHistoryCountResult OK
     * @throws ApiError
     */
    public static getApiPaymentHistoryCount(
        loginCode?: string,
        memberType: string = 'All',
        year?: number,
        fromDate?: string,
        toDate?: string,
        searchText?: string,
    ): CancelablePromise<PaymentHistoryCountResult> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment/history/count',
            query: {
                'loginCode': loginCode,
                'memberType': memberType,
                'year': year,
                'fromDate': fromDate,
                'toDate': toDate,
                'searchText': searchText,
            },
        });
    }
    /**
     * @param loginCode
     * @param advanceYearsCount
     * @returns YearNotPayItem OK
     * @throws ApiError
     */
    public static getApiPaymentYearnotpay(
        loginCode: string,
        advanceYearsCount: number = 3,
    ): CancelablePromise<Array<YearNotPayItem>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment/yearnotpay/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
            query: {
                'advanceYearsCount': advanceYearsCount,
            },
        });
    }
    /**
     * @param loginCode
     * @returns PaymentStatus OK
     * @throws ApiError
     */
    public static getApiPaymentPaystatus(
        loginCode: string,
    ): CancelablePromise<Array<PaymentStatus>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment/paystatus/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
        });
    }
    /**
     * @param loginCode
     * @returns FeeDeleteCheckResult OK
     * @throws ApiError
     */
    public static getApiPaymentDeleteCheck(
        loginCode: string,
    ): CancelablePromise<FeeDeleteCheckResult> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment/delete-check/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
            errors: {
                404: `Not Found`,
            },
        });
    }
    /**
     * @param loginCode
     * @param year
     * @returns Payment OK
     * @throws ApiError
     */
    public static getApiPaymentMobile(
        loginCode: string,
        year: number,
    ): CancelablePromise<Array<Payment>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment/mobile/{loginCode}/{year}',
            path: {
                'loginCode': loginCode,
                'year': year,
            },
        });
    }
    /**
     * @param requestBody
     * @returns VietQrPaymentResponse OK
     * @throws ApiError
     */
    public static postApiPaymentVietqr(
        requestBody?: CreateVietQrRequest,
    ): CancelablePromise<VietQrPaymentResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Payment/vietqr',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param orderCode
     * @returns VietQrStatusResponse OK
     * @throws ApiError
     */
    public static getApiPaymentVietqrStatus(
        orderCode: string,
    ): CancelablePromise<VietQrStatusResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment/vietqr/{orderCode}/status',
            path: {
                'orderCode': orderCode,
            },
            errors: {
                404: `Not Found`,
            },
        });
    }
    /**
     * @returns SePayWebhookProcessResult OK
     * @throws ApiError
     */
    public static postApiPaymentWebhookSepay(): CancelablePromise<SePayWebhookProcessResult> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Payment/webhook/sepay',
        });
    }
}
