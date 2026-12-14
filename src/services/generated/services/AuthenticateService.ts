/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { AdminForgotPasswordRequest } from '../models/AdminForgotPasswordRequest';
import type { AdminForgotPasswordResponse } from '../models/AdminForgotPasswordResponse';
import type { AdminResetPasswordRequest } from '../models/AdminResetPasswordRequest';
import type { AdminResetPasswordResponse } from '../models/AdminResetPasswordResponse';
import type { AdminVerifyResetOtpRequest } from '../models/AdminVerifyResetOtpRequest';
import type { AdminVerifyResetOtpResponse } from '../models/AdminVerifyResetOtpResponse';
import type { AdminVerifyResetTwoFactorRequest } from '../models/AdminVerifyResetTwoFactorRequest';
import type { AdminVerifyResetTwoFactorResponse } from '../models/AdminVerifyResetTwoFactorResponse';
import type { ChangePassRequest } from '../models/ChangePassRequest';
import type { LoginRequest } from '../models/LoginRequest';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class AuthenticateService {
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiAuthenticate(
        requestBody?: LoginRequest,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Authenticate',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns any OK
     * @throws ApiError
     */
    public static postApiAuthenticateMobile(
        requestBody?: LoginRequest,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Authenticate/mobile',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @returns any OK
     * @throws ApiError
     */
    public static postApiAuthenticateLogout(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Authenticate/logout',
        });
    }
    /**
     * @param loginCode
     * @returns any OK
     * @throws ApiError
     */
    public static getApiAuthenticateProfile(
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Authenticate/profile/{loginCode}',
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
    public static getApiAuthenticateMemberQrImage(
        loginCode: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Authenticate/member-qr-image/{loginCode}',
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
    public static putApiAuthenticateChangepassMobile(
        requestBody?: ChangePassRequest,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/Authenticate/changepass/mobile',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @returns any OK
     * @throws ApiError
     */
    public static getApiAuthenticateVerify(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Authenticate/verify',
        });
    }
    /**
     * @param requestBody
     * @returns AdminForgotPasswordResponse OK
     * @throws ApiError
     */
    public static postApiAuthenticateAdminForgotPassword(
        requestBody?: AdminForgotPasswordRequest,
    ): CancelablePromise<AdminForgotPasswordResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Authenticate/admin/forgot-password',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns AdminVerifyResetOtpResponse OK
     * @throws ApiError
     */
    public static postApiAuthenticateAdminVerifyOtp(
        requestBody?: AdminVerifyResetOtpRequest,
    ): CancelablePromise<AdminVerifyResetOtpResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Authenticate/admin/verify-otp',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns AdminVerifyResetTwoFactorResponse OK
     * @throws ApiError
     */
    public static postApiAuthenticateAdminVerify2Fa(
        requestBody?: AdminVerifyResetTwoFactorRequest,
    ): CancelablePromise<AdminVerifyResetTwoFactorResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Authenticate/admin/verify-2fa',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns AdminResetPasswordResponse OK
     * @throws ApiError
     */
    public static postApiAuthenticateAdminResetPassword(
        requestBody?: AdminResetPasswordRequest,
    ): CancelablePromise<AdminResetPasswordResponse> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Authenticate/admin/reset-password',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
