/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class DocumentService {
    /**
     * @param formData
     * @returns any OK
     * @throws ApiError
     */
    public static postApiDocument(
        formData?: {
            FileName?: string;
            FileUpload?: Blob;
            FileExtension?: string;
        },
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/api/Document',
            formData: formData,
            mediaType: 'multipart/form-data',
        });
    }
    /**
     * @param fileName
     * @returns any OK
     * @throws ApiError
     */
    public static deleteApiDocument(
        fileName?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/api/Document',
            query: {
                'fileName': fileName,
            },
        });
    }
    /**
     * @returns any OK
     * @throws ApiError
     */
    public static getApiDocument(): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Document',
        });
    }
    /**
     * @param fileName
     * @returns any OK
     * @throws ApiError
     */
    public static getApiDocumentDownload(
        fileName?: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/api/Document/download',
            query: {
                'fileName': fileName,
            },
        });
    }
}
