/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Sponsor } from '../models/Sponsor';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class SponsorService {
    /**
     * @param formData
     * @returns any OK
     * @throws ApiError
     */
    public static postApiSponsor(
        formData?: {
            MemberCode?: string;
            MemberName?: string;
            Quantity?: number;
            UnitPrice?: number;
            SponsorContent?: string;
            ProductName?: string;
            Files?: Array<Blob>;
            UnitCalculation?: string;
            SponsorDate?: string;
            ReceivedBy?: string;
        },
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Sponsor',
            formData: formData,
            mediaType: 'multipart/form-data',
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static putApiSponsor(
        id: number,
        requestBody?: Sponsor,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Sponsor/{id}',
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
    public static deleteApiSponsor(
        id: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Sponsor/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param memberCode
     * @param quarter
     * @param year
     * @returns any OK
     * @throws ApiError
     */
    public static getApiSponsor(
        memberCode: string,
        quarter: number,
        year: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Sponsor/{memberCode}/{quarter}/{year}',
            path: {
                'memberCode': memberCode,
                'quarter': quarter,
                'year': year,
            },
        });
    }
    /**
     * @param memberCode
     * @param year
     * @returns any OK
     * @throws ApiError
     */
    public static getApiSponsor1(
        memberCode: string,
        year: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Sponsor/{memberCode}/{year}',
            path: {
                'memberCode': memberCode,
                'year': year,
            },
        });
    }
    /**
     * @param from
     * @param to
     * @param memberCode
     * @param pageNumber
     * @param pageSize
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiSponsorAdmin(
        from: string,
        to: string,
        memberCode: string,
        pageNumber: number,
        pageSize: number,
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Sponsor/admin/{from}/{to}/{memberCode}/{pageNumber}/{pageSize}',
            path: {
                'from': from,
                'to': to,
                'memberCode': memberCode,
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
            query: {
                'searchText': searchText,
            },
        });
    }
    /**
     * @param from
     * @param to
     * @param memberCode
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiSponsorAdminCount(
        from: string,
        to: string,
        memberCode: string,
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Sponsor/admin/count/{from}/{to}/{memberCode}',
            path: {
                'from': from,
                'to': to,
                'memberCode': memberCode,
            },
            query: {
                'searchText': searchText,
            },
        });
    }
    /**
     * @param id
     * @param fileName
     * @returns any OK
     * @throws ApiError
     */
    public static getApiSponsorDownload(
        id: number,
        fileName: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Sponsor/download/{id}/{fileName}',
            path: {
                'id': id,
                'fileName': fileName,
            },
        });
    }
}
