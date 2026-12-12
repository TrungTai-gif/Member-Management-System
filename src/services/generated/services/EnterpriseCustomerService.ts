/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { EnterpriseCustomer } from '../models/EnterpriseCustomer';
import type { MemberCsvImportResult } from '../models/MemberCsvImportResult';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class EnterpriseCustomerService {
    /**
     * @param requestBody
     * @returns EnterpriseCustomer OK
     * @throws ApiError
     */
    public static postApiEnterpriseCustomer(
        requestBody?: EnterpriseCustomer,
    ): CancelablePromise<EnterpriseCustomer> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/EnterpriseCustomer',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param pageNumber
     * @param pageSize
     * @param field
     * @param market
     * @param targetCustomer
     * @param address
     * @param searchText
     * @returns EnterpriseCustomer OK
     * @throws ApiError
     */
    public static getApiEnterpriseCustomer(
        pageNumber: number,
        pageSize: number,
        field: string,
        market: string,
        targetCustomer?: string,
        address?: string,
        searchText?: string,
    ): CancelablePromise<Array<EnterpriseCustomer>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/EnterpriseCustomer/{pageNumber}/{pageSize}/{field}/{market}',
            path: {
                'pageNumber': pageNumber,
                'pageSize': pageSize,
                'field': field,
                'market': market,
            },
            query: {
                'targetCustomer': targetCustomer,
                'address': address,
                'searchText': searchText,
            },
        });
    }
    /**
     * @param field
     * @param market
     * @param targetCustomer
     * @param address
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiEnterpriseCustomerCount(
        field: string,
        market: string,
        targetCustomer?: string,
        address?: string,
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/EnterpriseCustomer/count/{field}/{market}',
            path: {
                'field': field,
                'market': market,
            },
            query: {
                'targetCustomer': targetCustomer,
                'address': address,
                'searchText': searchText,
            },
        });
    }
    /**
     * @param loginCode
     * @returns any OK
     * @throws ApiError
     */
    public static getApiEnterpriseCustomerBylogincode(
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/EnterpriseCustomer/bylogincode/{loginCode}',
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
    public static deleteApiEnterpriseCustomer(
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/EnterpriseCustomer/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
        });
    }
    /**
     * @param loginCode
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static putApiEnterpriseCustomer(
        loginCode: string,
        requestBody?: EnterpriseCustomer,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/EnterpriseCustomer/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param activateOnlyAfterPayment
     * @param sendPaymentEmail
     * @param formData
     * @returns MemberCsvImportResult OK
     * @throws ApiError
     */
    public static postApiEnterpriseCustomerImportCsv(
        activateOnlyAfterPayment: boolean = true,
        sendPaymentEmail: boolean = true,
        formData?: {
            File?: Blob;
        },
    ): CancelablePromise<MemberCsvImportResult> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/EnterpriseCustomer/import-csv',
            query: {
                'activateOnlyAfterPayment': activateOnlyAfterPayment,
                'sendPaymentEmail': sendPaymentEmail,
            },
            formData: formData,
            mediaType: 'multipart/form-data',
        });
    }
    /**
     * @returns any OK
     * @throws ApiError
     */
    public static getApiEnterpriseCustomerImportTemplate(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/EnterpriseCustomer/import-template',
        });
    }
}
