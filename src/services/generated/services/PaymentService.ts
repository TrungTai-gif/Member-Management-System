/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Payment } from '../models/Payment';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class PaymentService {
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiPayment(
        requestBody?: Payment,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Payment',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @returns any OK
     * @throws ApiError
     */
    public static getApiPayment(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment',
        });
    }
    /**
     * @param loginCode
     * @returns any OK
     * @throws ApiError
     */
    public static getApiPaymentYearnotpay(
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment/yearnotpay/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
        });
    }
    /**
     * @param loginCode
     * @returns any OK
     * @throws ApiError
     */
    public static getApiPaymentPaystatus(
        loginCode: string,
    ): CancelablePromise<any> {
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
     * @param year
     * @returns any OK
     * @throws ApiError
     */
    public static getApiPaymentMobile(
        loginCode: string,
        year: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Payment/mobile/{loginCode}/{year}',
            path: {
                'loginCode': loginCode,
                'year': year,
            },
        });
    }
}
