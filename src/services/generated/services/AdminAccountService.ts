/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { AdminAccount } from '../models/AdminAccount';
import type { AdminEmailCheckResult } from '../models/AdminEmailCheckResult';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class AdminAccountService {
    /**
     * @param formData
     * @returns AdminAccount OK
     * @throws ApiError
     */
    public static postApiAdminAccount(
        formData?: {
            UserName?: string;
            Password?: string;
            FullName?: string;
            Email?: string;
            Phone?: string;
            RoleId?: number;
            IsActive?: boolean;
            LastAccess?: string;
            Avatar?: string;
            AvatarImage?: Blob;
            AvatarUrl?: string;
            TwoFactorEnabled?: boolean;
            TwoFactorSecretEncrypted?: string;
            PendingTwoFactorSecretEncrypted?: string;
            PendingTwoFactorExpiresAt?: string;
        },
    ): CancelablePromise<AdminAccount> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/AdminAccount',
            formData: formData,
            mediaType: 'multipart/form-data',
        });
    }
    /**
     * @returns AdminAccount OK
     * @throws ApiError
     */
    public static getApiAdminAccount(): CancelablePromise<Array<AdminAccount>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/AdminAccount',
        });
    }
    /**
     * @param userName
     * @param formData
     * @returns AdminAccount OK
     * @throws ApiError
     */
    public static putApiAdminAccount(
        userName: string,
        formData?: {
            UserName?: string;
            Password?: string;
            FullName?: string;
            Email?: string;
            Phone?: string;
            RoleId?: number;
            IsActive?: boolean;
            LastAccess?: string;
            Avatar?: string;
            AvatarImage?: Blob;
            AvatarUrl?: string;
            TwoFactorEnabled?: boolean;
            TwoFactorSecretEncrypted?: string;
            PendingTwoFactorSecretEncrypted?: string;
            PendingTwoFactorExpiresAt?: string;
        },
    ): CancelablePromise<AdminAccount> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/api/AdminAccount/{userName}',
            path: {
                'userName': userName,
            },
            formData: formData,
            mediaType: 'multipart/form-data',
        });
    }
    /**
     * @param userName
     * @returns string OK
     * @throws ApiError
     */
    public static deleteApiAdminAccount(
        userName: string,
    ): CancelablePromise<string> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/AdminAccount/{userName}',
            path: {
                'userName': userName,
            },
        });
    }
    /**
     * @param email
     * @param excludeUserName
     * @returns AdminEmailCheckResult OK
     * @throws ApiError
     */
    public static getApiAdminAccountCheckEmail(
        email?: string,
        excludeUserName?: string,
    ): CancelablePromise<AdminEmailCheckResult> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/AdminAccount/check-email',
            query: {
                'email': email,
                'excludeUserName': excludeUserName,
            },
        });
    }
    /**
     * @param userName
     * @returns AdminAccount OK
     * @throws ApiError
     */
    public static getApiAdminAccountByusername(
        userName: string,
    ): CancelablePromise<AdminAccount> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/AdminAccount/byusername/{userName}',
            path: {
                'userName': userName,
            },
        });
    }
}
