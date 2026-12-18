/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class SearchService {
    /**
     * @param memberType
     * @param field
     * @param market
     * @param targetCustomer
     * @param size
     * @param pageNumber
     * @param pageSize
     * @param searchText
     * @param onlyActive
     * @returns any OK
     * @throws ApiError
     */
    public static getApiSearch(
        memberType: number,
        field: string,
        market: string,
        targetCustomer: string,
        size: string,
        pageNumber: number,
        pageSize: number,
        searchText?: string,
        onlyActive: boolean = true,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Search/{memberType}/{field}/{market}/{targetCustomer}/{size}/{pageNumber}/{pageSize}',
            path: {
                'memberType': memberType,
                'field': field,
                'market': market,
                'targetCustomer': targetCustomer,
                'size': size,
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
            query: {
                'searchText': searchText,
                'onlyActive': onlyActive,
            },
        });
    }
    /**
     * @param memberType
     * @param field
     * @param market
     * @param targetCustomer
     * @param size
     * @param pageNumber
     * @param pageSize
     * @param searchText
     * @param onlyActive
     * @returns any OK
     * @throws ApiError
     */
    public static getApiSearchCount(
        memberType: number,
        field: string,
        market: string,
        targetCustomer: string,
        size: string,
        pageNumber: string,
        pageSize: string,
        searchText?: string,
        onlyActive: boolean = true,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Search/count/{memberType}/{field}/{market}/{targetCustomer}/{size}/{pageNumber}/{pageSize}',
            path: {
                'memberType': memberType,
                'field': field,
                'market': market,
                'targetCustomer': targetCustomer,
                'size': size,
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
            query: {
                'searchText': searchText,
                'onlyActive': onlyActive,
            },
        });
    }
}
