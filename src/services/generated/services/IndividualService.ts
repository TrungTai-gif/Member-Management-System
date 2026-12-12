/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { IndividualFormValues } from '../models/IndividualFormValues';
import type { MemberCsvImportResult } from '../models/MemberCsvImportResult';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class IndividualService {
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiIndividual(
        requestBody?: IndividualFormValues,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Individual',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param pageNumber
     * @param pageSize
     * @param industry
     * @param field
     * @param boardTitle
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiIndividual(
        pageNumber: number,
        pageSize: number,
        industry?: string,
        field?: string,
        boardTitle?: string,
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Individual/{pageNumber}/{pageSize}',
            path: {
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
            query: {
                'industry': industry,
                'field': field,
                'boardTitle': boardTitle,
                'searchText': searchText,
            },
        });
    }
    /**
     * @param loginCode
     * @returns any OK
     * @throws ApiError
     */
    public static deleteApiIndividual(
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Individual/{loginCode}',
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
    public static putApiIndividual(
        loginCode: string,
        requestBody?: IndividualFormValues,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Individual/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param loginCode
     * @returns any OK
     * @throws ApiError
     */
    public static getApiIndividualBylogincode(
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Individual/bylogincode/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
        });
    }
    /**
     * @param industry
     * @param field
     * @param boardTitle
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiIndividualCount(
        industry?: string,
        field?: string,
        boardTitle?: string,
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Individual/count',
            query: {
                'industry': industry,
                'field': field,
                'boardTitle': boardTitle,
                'searchText': searchText,
            },
        });
    }
    /**
     * @param activateOnlyAfterPayment
     * @param sendPaymentEmail
     * @param formData
     * @returns MemberCsvImportResult OK
     * @throws ApiError
     */
    public static postApiIndividualImportCsv(
        activateOnlyAfterPayment: boolean = true,
        sendPaymentEmail: boolean = true,
        formData?: {
            File?: Blob;
        },
    ): CancelablePromise<MemberCsvImportResult> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Individual/import-csv',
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
    public static getApiIndividualImportTemplate(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Individual/import-template',
        });
    }
}
