/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApproveRegistrationForPaymentRequest } from '../models/ApproveRegistrationForPaymentRequest';
import type { EnterpriseRegistrationRequest } from '../models/EnterpriseRegistrationRequest';
import type { Gender } from '../models/Gender';
import type { IndividualRegistrationRequest } from '../models/IndividualRegistrationRequest';
import type { MemberRegistration } from '../models/MemberRegistration';
import type { MemberRegistrationPagedResult } from '../models/MemberRegistrationPagedResult';
import type { PublicRegistrationInfoResponse } from '../models/PublicRegistrationInfoResponse';
import type { RegistrationActionResponse } from '../models/RegistrationActionResponse';
import type { RegistrationCountResponse } from '../models/RegistrationCountResponse';
import type { RegistrationDuplicateCheckResponse } from '../models/RegistrationDuplicateCheckResponse';
import type { RegistrationStatusResponse } from '../models/RegistrationStatusResponse';
import type { RegistrationSubmissionResponse } from '../models/RegistrationSubmissionResponse';
import type { RejectRegistrationRequest } from '../models/RejectRegistrationRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class RegistrationService {
    /**
     * @returns PublicRegistrationInfoResponse OK
     * @throws ApiError
     */
    public static getApiRegistrationTiers(): CancelablePromise<PublicRegistrationInfoResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Registration/tiers',
        });
    }
    /**
     * @param email
     * @param taxCode
     * @param memberType
     * @returns RegistrationDuplicateCheckResponse OK
     * @throws ApiError
     */
    public static getApiRegistrationCheckDuplicate(
        email?: string,
        taxCode?: string,
        memberType?: string,
    ): CancelablePromise<RegistrationDuplicateCheckResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Registration/check-duplicate',
            query: {
                'email': email,
                'taxCode': taxCode,
                'memberType': memberType,
            },
        });
    }
    /**
     * @param requestBody
     * @returns RegistrationSubmissionResponse OK
     * @throws ApiError
     */
    public static postApiRegistrationEnterprise(
        requestBody?: EnterpriseRegistrationRequest,
    ): CancelablePromise<RegistrationSubmissionResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Registration/enterprise',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param formData
     * @returns RegistrationSubmissionResponse OK
     * @throws ApiError
     */
    public static postApiRegistrationEnterpriseWithFile(
        formData?: {
            NameVi?: string;
            NameEn?: string;
            ShortName?: string;
            HeadOffice?: string;
            TransactionOffice?: string;
            TaxCode?: string;
            Phone?: string;
            Email?: string;
            Website?: string;
            Fanpage?: string;
            FoundedDate?: string;
            Industry?: string;
            Field?: string;
            Size?: string;
            Markets?: Array<string>;
            TargetCustomers?: Array<string>;
            MemberTierId?: number;
            IsAffiliate?: boolean;
            LeaderName?: string;
            LeaderPosition?: string;
            LeaderPhone?: string;
            LeaderEmail?: string;
            LeaderGender?: Gender;
            LeaderBirthday?: string;
            BusinessLicenseFile?: Blob;
        },
    ): CancelablePromise<RegistrationSubmissionResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Registration/enterprise-with-file',
            formData: formData,
            mediaType: 'multipart/form-data',
        });
    }
    /**
     * @param requestBody
     * @returns RegistrationSubmissionResponse OK
     * @throws ApiError
     */
    public static postApiRegistrationIndividual(
        requestBody?: IndividualRegistrationRequest,
    ): CancelablePromise<RegistrationSubmissionResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Registration/individual',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param registrationCode
     * @returns RegistrationStatusResponse OK
     * @throws ApiError
     */
    public static getApiRegistrationStatus(
        registrationCode: string,
    ): CancelablePromise<RegistrationStatusResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Registration/status/{registrationCode}',
            path: {
                'registrationCode': registrationCode,
            },
            errors: {
                404: `Not Found`,
            },
        });
    }
    /**
     * @param status
     * @param memberType
     * @param searchText
     * @param pageNumber
     * @param pageSize
     * @returns MemberRegistrationPagedResult OK
     * @throws ApiError
     */
    public static getApiRegistration(
        status: string = 'All',
        memberType: string = 'All',
        searchText?: string,
        pageNumber: number = 1,
        pageSize: number = 20,
    ): CancelablePromise<MemberRegistrationPagedResult> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Registration',
            query: {
                'status': status,
                'memberType': memberType,
                'searchText': searchText,
                'pageNumber': pageNumber,
                'pageSize': pageSize,
            },
        });
    }
    /**
     * @returns RegistrationCountResponse OK
     * @throws ApiError
     */
    public static getApiRegistrationCounts(): CancelablePromise<RegistrationCountResponse> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Registration/counts',
        });
    }
    /**
     * @param id
     * @returns MemberRegistration OK
     * @throws ApiError
     */
    public static getApiRegistration1(
        id: number,
    ): CancelablePromise<MemberRegistration> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Registration/{id}',
            path: {
                'id': id,
            },
            errors: {
                404: `Not Found`,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns RegistrationActionResponse OK
     * @throws ApiError
     */
    public static postApiRegistrationApprovePayment(
        id: number,
        requestBody?: ApproveRegistrationForPaymentRequest,
    ): CancelablePromise<RegistrationActionResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Registration/{id}/approve-payment',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns RegistrationActionResponse OK
     * @throws ApiError
     */
    public static postApiRegistrationConfirmCash(
        id: number,
        requestBody?: ApproveRegistrationForPaymentRequest,
    ): CancelablePromise<RegistrationActionResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Registration/{id}/confirm-cash',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns RegistrationActionResponse OK
     * @throws ApiError
     */
    public static postApiRegistrationReject(
        id: number,
        requestBody?: RejectRegistrationRequest,
    ): CancelablePromise<RegistrationActionResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Registration/{id}/reject',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
