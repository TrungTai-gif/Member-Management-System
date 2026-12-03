import { handleApiError, notifyUnauthorized, withSignal } from "./apiHelper";
import { DocumentService, OpenAPI } from "./generated";
import { getHeaders } from "./generated/core/request";

export type DocumentResponse = {
  fileName: string;
  fileUpload: null;
  fileExtension: string;
};

export type CreateDocumentPayload = {
  fileName: string;
  fileUpload: File;
  fileExtension: string;
};

export interface GetListDocumentProps {
  signal?: AbortSignal;
}

export const getListDocument = async ({
  signal,
}: GetListDocumentProps = {}): Promise<DocumentResponse[]> => {
  // Lấy danh sách tài liệu qua DocumentService
  try {
    const promise = DocumentService.getApiDocument();
    const data = await withSignal(promise, signal);
    if (data != null && !Array.isArray(data)) throw new Error("Danh sách tài liệu không hợp lệ.");
    return data ?? [];
  } catch (error) {
    return handleApiError(error, "Lấy danh sách tài liệu thất bại.");
  }
};

export const addDocument = async (
  document: CreateDocumentPayload,
): Promise<string> => {
  // Thêm mới tài liệu kèm tệp tải lên qua DocumentService
  try {
    const payload = {
      FileName: document.fileName,
      FileUpload: document.fileUpload,
      FileExtension: document.fileExtension,
    };
    return await DocumentService.postApiDocument(payload);
  } catch (error) {
    return handleApiError(error, "Thêm tài liệu thất bại.");
  }
};

export const deleteDocument = async (fileName: string): Promise<void> => {
  // Xóa tài liệu theo tên tệp qua DocumentService
  try {
    await DocumentService.deleteApiDocument(fileName);
  } catch (error) {
    return handleApiError(error, "Xóa tài liệu thất bại.");
  }
};

export const downloadDocument = async (fileName: string): Promise<Blob> => {
  // Tải tệp tài liệu theo tên tệp
  const query = new URLSearchParams({ fileName });
  const url = `/api/Document/download?${query}`;
  const headers = await getHeaders(OpenAPI, { method: "GET", url });
  const res = await fetch(`${OpenAPI.BASE}${url}`, {
    method: "GET",
    headers,
    ...(OpenAPI.WITH_CREDENTIALS ? { credentials: OpenAPI.CREDENTIALS } : {}),
  });
  if (!res.ok) {
    if (res.status === 401) {
      notifyUnauthorized();
    }
    throw new Error(`Tải tài liệu thất bại (${res.status}).`);
  }
  return res.blob();
};
