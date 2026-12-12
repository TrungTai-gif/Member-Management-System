/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ExecutiveCsvImportResult } from '../models/ExecutiveCsvImportResult';
import type { ExecutiveSourceLookupItem } from '../models/ExecutiveSourceLookupItem';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class MemberService {
    /**
     * @param formData
     * @returns string OK
     * @throws ApiError
     */
    public static postApiMember(
        formData?: {
            OperationStatus?: boolean;
            CanCheckIn?: boolean;
            LeaderGender?: boolean;
            AvatarImage?: Blob;
            CardCode?: string;
            DateOfBirth?: string;
            Email?: string;
            FullName?: string;
            Gender?: boolean;
            LoginCode?: string;
            SourceMemberLoginCode?: string;
            MemberType?: number;
            OrganisationName?: string;
            OrganisationRole?: string;
            Phone?: string;
            LeaderPosition?: string;
            Incumbency?: string;
            AvatarUrl?: string;
            Password?: string;
        },
    ): CancelablePromise<string> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Member',
            formData: formData,
            mediaType: 'multipart/form-data',
        });
    }
    /**
     * @param keyword
     * @param limit
     * @returns ExecutiveSourceLookupItem OK
     * @throws ApiError
     */
    public static getApiMemberLookupSource(
        keyword?: string,
        limit: number = 20,
    ): CancelablePromise<Array<ExecutiveSourceLookupItem>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Member/lookup-source',
            query: {
                'keyword': keyword,
                'limit': limit,
            },
        });
    }
    /**
     * @param formData
     * @returns ExecutiveCsvImportResult OK
     * @throws ApiError
     */
    public static postApiMemberImportCsv(
        formData?: {
            File?: Blob;
        },
    ): CancelablePromise<ExecutiveCsvImportResult> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Member/import-csv',
            formData: formData,
            mediaType: 'multipart/form-data',
        });
    }
    /**
     * @param memberType
     * @param operationStatus
     * @param searchText
     * @returns any OK
     * @throws ApiError
     */
    public static getApiMemberCountBch(
        memberType: number,
        operationStatus: number,
        searchText?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Member/count/bch/{memberType}/{operationStatus}',
            path: {
                'memberType': memberType,
                'operationStatus': operationStatus,
            },
            query: {
                'searchText': searchText,
            },
        });
    }
    /**
     * @param memberType
     * @param operationStatus
     * @param searchText
     * @param pageNumber
     * @param pageSize
     * @returns any OK
     * @throws ApiError
     */
    public static getApiMemberMembers(
        memberType: number,
        operationStatus: number,
        searchText?: string,
        pageNumber?: number,
        pageSize?: number,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Member/members/{memberType}/{operationStatus}',
            path: {
                'memberType': memberType,
                'operationStatus': operationStatus,
            },
            query: {
                'searchText': searchText,
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
        });
    }
    /**
     * @param memberCode
     * @returns any OK
     * @throws ApiError
     */
    public static getApiMemberMember(
        memberCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Member/member/{memberCode}',
            path: {
                'memberCode': memberCode,
            },
        });
    }
    /**
     * @param code
     * @param formData
     * @returns any OK
     * @throws ApiError
     */
    public static putApiMember(
        code: string,
        formData?: {
            OperationStatus?: boolean;
            CanCheckIn?: boolean;
            LeaderGender?: boolean;
            AvatarImage?: Blob;
            CardCode?: string;
            DateOfBirth?: string;
            Email?: string;
            FullName?: string;
            Gender?: boolean;
            LoginCode?: string;
            SourceMemberLoginCode?: string;
            MemberType?: number;
            OrganisationName?: string;
            OrganisationRole?: string;
            Phone?: string;
            LeaderPosition?: string;
            Incumbency?: string;
            AvatarUrl?: string;
            Password?: string;
        },
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Member/{code}',
            path: {
                'code': code,
            },
            formData: formData,
            mediaType: 'multipart/form-data',
        });
    }
}
