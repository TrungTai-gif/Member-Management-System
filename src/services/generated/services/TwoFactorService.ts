/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { AdminResetTwoFactorResponse } from '../models/AdminResetTwoFactorResponse';
import type { ConfirmTwoFactorRequest } from '../models/ConfirmTwoFactorRequest';
import type { DisableTwoFactorRequest } from '../models/DisableTwoFactorRequest';
import type { VerifyTwoFactorLoginRequest } from '../models/VerifyTwoFactorLoginRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class TwoFactorService {
    /**
     * @returns any OK
     * @throws ApiError
     */
    public static getApi2FaStatus(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/2fa/status',
        });
    }
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApi2FaVerifyLogin(
        requestBody?: VerifyTwoFactorLoginRequest,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/2fa/verify-login',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApi2FaConfirm(
        requestBody?: ConfirmTwoFactorRequest,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/2fa/confirm',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @returns any OK
     * @throws ApiError
     */
    public static postApi2FaSetup(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/2fa/setup',
        });
    }
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApi2FaDisable(
        requestBody?: DisableTwoFactorRequest,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/2fa/disable',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param userName
     * @returns AdminResetTwoFactorResponse OK
     * @throws ApiError
     */
    public static postApi2FaAdminReset(
        userName: string,
    ): CancelablePromise<AdminResetTwoFactorResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/2fa/admin-reset/{userName}',
            path: {
                'userName': userName,
            },
        });
    }
}
