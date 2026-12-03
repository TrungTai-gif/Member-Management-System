/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CustomerPartner } from '../models/CustomerPartner';
import type { IndividualPartner } from '../models/IndividualPartner';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class PartnerService {
    /**
     * @param pageNumber
     * @param pageSize
     * @param isEnterprise
     * @param isInternational
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiPartnerPartners(
        pageNumber: number,
        pageSize: number,
        isEnterprise: number,
        isInternational: number,
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Partner/partners/{pageNumber}/{pageSize}/{isEnterprise}/{isInternational}',
            path: {
                'pageNumber': pageNumber,
                'pageSize': pageSize,
                'isEnterprise': isEnterprise,
                'isInternational': isInternational,
            },
            query: {
                'searchText': searchText,
            },
        });
    }
    /**
     * @param isEnterprise
     * @param isInternational
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiPartnerPartnersCount(
        isEnterprise: number,
        isInternational: number,
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Partner/partners/count/{isEnterprise}/{isInternational}',
            path: {
                'isEnterprise': isEnterprise,
                'isInternational': isInternational,
            },
            query: {
                'searchText': searchText,
            },
        });
    }
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiPartner(
        requestBody?: IndividualPartner,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Partner',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param loginCode
     * @returns any OK
     * @throws ApiError
     */
    public static getApiPartnerPartner(
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Partner/partner/{loginCode}',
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
    public static getApiPartnerCustomer(
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Partner/customer/{loginCode}',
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
    public static putApiPartner(
        loginCode: string,
        requestBody?: IndividualPartner,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Partner/{loginCode}',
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
    public static deleteApiPartner(
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Partner/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
        });
    }
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiPartnerCustomerPartner(
        requestBody?: CustomerPartner,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Partner/customer/partner',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param loginCode
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static putApiPartnerCustomerPartner(
        loginCode: string,
        requestBody?: CustomerPartner,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Partner/customer/partner/{loginCode}',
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
    public static deleteApiPartnerCustomerPartner(
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Partner/customer/partner/{loginCode}',
            path: {
                'loginCode': loginCode,
            },
        });
    }
}
