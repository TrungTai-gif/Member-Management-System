import { WILDCARD } from "../types/api";
import type { ActivityRecord, ActivityValues } from "../types/typesActivity";
import {
  ActivityBackendDto,
  mapApiToActivity,
  mapFormToApiActivity,
} from "../utils/mapper/mapperActivity";
import { toast } from "../utils/toast";
import {
  ApiStatusError,
  extractReasonFromBody,
  handleApiError,
  isAbortError,
  notifyUnauthorized,
  withSignal,
} from "./apiHelper";
import { getErrorMessage } from "../utils/errorMessage";
import {
  ApiError,
  EventService,
  OpenAPI,
  type EventParticipantItem,
  type EventQrCheckInResult,
  type ExternalGuestCheckInRequest,
  type InvitationSendReport,
  type InvitationSendRequest,
} from "./generated";
import { getHeaders, request } from "./generated/core/request";

// Khoảng ngày rộng dùng khi không lọc theo thời gian.
export const ALL_FROM = "1900-01-01";
export const ALL_TO = "2999-12-31";

export interface ActivityPageResult {
  items: ActivityRecord[];
  total: number;
}

export interface GetListActivityProps {
  from: string;
  to: string;
  pageNumber?: number;
  pageSize?: number;
  searchText?: string;
  signal?: AbortSignal;
}

export interface GetCountActivityProps {
  from: string;
  to: string;
  searchText?: string;
  signal?: AbortSignal;
}

export const getListActivity = async ({
  from,
  to,
  pageNumber = 1,
  pageSize = 6,
  searchText,
  signal,
}: GetListActivityProps): Promise<ActivityRecord[]> => {
  // Lấy danh sách hoạt động sự kiện có phân trang qua EventService
  try {
    const promise = EventService.getApiEventEvents(
      from,
      to,
      pageNumber,
      pageSize,
      searchText?.trim() || WILDCARD,
    );
    const data: ActivityBackendDto[] = await withSignal(promise, signal);
    return Array.isArray(data) ? data.map(mapApiToActivity) : [];
  } catch (error) {
    return handleApiError(error, "Lấy danh sách hoạt động thất bại");
  }
};

export const getCountActivity = async ({
  from,
  to,
  searchText,
  signal,
}: GetCountActivityProps): Promise<number> => {
  // Lấy tổng số lượng hoạt động sự kiện qua EventService
  try {
    const promise = EventService.getApiEventCount(
      from,
      to,
      searchText?.trim() || WILDCARD,
    );
    const data = await withSignal(promise, signal);
    const count = typeof data === "number" ? data : data?.count;
    if (typeof count !== "number") throw new Error("Số lượng hoạt động không hợp lệ.");
    return count;
  } catch (error) {
    return handleApiError(error, "Lấy số lượng hoạt động thất bại");
  }
};

export const getActivityByMemberType = async (
  memberType: string,
): Promise<unknown> => {
  // Lấy hoạt động theo loại thành viên qua EventService
  try {
    return await EventService.getApiEventEventbymembertype(memberType);
  } catch (error) {
    return handleApiError(error, "Lấy hoạt động theo loại thành viên thất bại");
  }
};

export const joinActivity = async (
  payload: Record<string, unknown>,
): Promise<unknown> => {
  // Gửi yêu cầu đăng ký tham gia hoạt động qua EventService
  try {
    return await EventService.postApiEventJoinevent(payload as any);
  } catch (error) {
    return handleApiError(error, "Tham gia hoạt động thất bại");
  }
};

// Toast lỗi rồi ném lại để trang xử lý tiếp
const failWithToast = (error: unknown, fallbackMessage: string): never => {
  try {
    return handleApiError(error, fallbackMessage);
  } catch (normalized) {
    toast.error(getErrorMessage(normalized, fallbackMessage));
    throw normalized;
  }
};

interface GetActivitiesProps {
  from?: string; // yyyy-mm-dd, bỏ trống = không giới hạn
  to?: string;
  pageNumber?: number;
  pageSize?: number;
  searchText?: string;
  signal?: AbortSignal;
}

/** Một trang hoạt động và tổng số bản ghi (cho phân trang) */
export const getActivities = async ({
  from,
  to,
  pageNumber = 1,
  pageSize = 6,
  searchText,
  signal,
}: GetActivitiesProps = {}): Promise<ActivityPageResult> => {
  const range = {
    from: from || ALL_FROM,
    to: to || ALL_TO,
    searchText,
    signal,
  };
  const [items, total] = await Promise.all([
    getListActivity({ ...range, pageNumber, pageSize }),
    getCountActivity(range),
  ]);
  return { items, total };
};

/** Chi tiết 1 hoạt động qua GET /api/Event/{eventId} (null nếu không tồn tại / 404). */
export const getActivityById = async (
  id: string,
  signal?: AbortSignal,
): Promise<ActivityRecord | null> => {
  const eventId = Number(id);
  if (!Number.isFinite(eventId) || eventId <= 0) return null;
  try {
    const data = await withSignal(EventService.getApiEvent(eventId), signal);
    return data ? mapApiToActivity(data) : null;
  } catch (error) {
    if ((error as { status?: number })?.status === 404) {
      return null;
    }
    return handleApiError(error, "Lấy chi tiết hoạt động thất bại");
  }
};

/** Tải tệp đính kèm cho hoạt động qua POST /api/Event/{eventId}/files. */
export const uploadEventFile = async (
  eventId: number,
  file: File,
): Promise<string[]> => {
  try {
    const formData = new FormData();
    formData.append("Files", file);
    const res = await request<string[]>(OpenAPI, {
      method: "POST",
      url: "/api/Event/{eventId}/files",
      path: { eventId },
      body: formData,
      errors: {
        404: "Not Found",
      },
    });
    return Array.isArray(res) ? res : [];
  } catch (error) {
    return failWithToast(error, "Tải tệp đính kèm thất bại");
  }
};

/** Xóa tệp đính kèm hoạt động qua DELETE /api/Event/{eventId}/files/{fileName}. */
export const deleteEventFile = async (
  eventId: number,
  fileName: string,
): Promise<void> => {
  try {
    await EventService.deleteApiEventFiles(eventId, fileName);
  } catch (error) {
    if ((error as { status?: number })?.status === 404) return;
    return failWithToast(error, "Xóa tệp đính kèm thất bại");
  }
};

/** Tải xuống tệp đính kèm hoạt động qua GET /api/Event/download/{eventId}/{fileName}. */
export const downloadEventFile = async (
  eventId: string | number,
  fileName: string,
): Promise<Blob> => {
  const url = `/api/Event/download/${encodeURIComponent(String(eventId))}/${encodeURIComponent(fileName)}`;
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
    throw new Error(`Tải tệp đính kèm thất bại (${res.status}).`);
  }
  return res.blob();
};

/** Điểm danh / cập nhật trạng thái tham gia hoạt động qua POST /api/Event/{eventId}/check-in/{memberCode}. */
export const checkInActivityParticipant = async (
  eventId: number,
  memberCode: string,
  status?: string,
) => {
  try {
    return await EventService.postApiEventCheckIn(eventId, memberCode, status);
  } catch (error) {
    return failWithToast(error, "Cập nhật trạng thái tham gia thất bại");
  }
};

/** Trích xuất message từ lỗi check-in (ưu tiên error.response.data.message / ApiError.body.message). */
export const extractQrCheckInErrorMessage = (
  error: unknown,
  fallback = "Điểm danh QR thất bại.",
): string => {
  const axiosMessage = (
    error as { response?: { data?: { message?: unknown } } } | null
  )?.response?.data?.message;
  if (typeof axiosMessage === "string" && axiosMessage.trim()) {
    return axiosMessage.trim();
  }
  if (error instanceof ApiError) {
    const bodyMessage =
      error.body && typeof error.body === "object"
        ? (error.body as { message?: unknown }).message
        : undefined;
    if (typeof bodyMessage === "string" && bodyMessage.trim()) {
      return bodyMessage.trim();
    }
    const reason = extractReasonFromBody(error.body);
    if (reason) return reason;
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }
  return fallback;
};

/** Gửi thư mời sự kiện tới khách ngoài / hội viên qua POST /api/Event/{eventId}/send-invitations. */
export const sendEventInvitations = async (
  eventId: number,
  payload: InvitationSendRequest,
): Promise<InvitationSendReport> => {
  try {
    return await EventService.postApiEventSendInvitations(eventId, payload);
  } catch (error) {
    return failWithToast(error, "Gửi thư mời thất bại");
  }
};

/** Điểm danh bằng mã QR qua POST /api/Event/{eventId}/check-in-qr (không tự toast để UI hiện popup màu). */
export const checkInEventQr = async (
  eventId: number,
  qrToken: string,
): Promise<EventQrCheckInResult> => {
  try {
    return await EventService.postApiEventCheckInQr(eventId, {
      qrToken: qrToken.trim(),
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    if (error instanceof ApiError) {
      if (error.status === 401) notifyUnauthorized();
      throw new ApiStatusError(
        extractQrCheckInErrorMessage(error, "Điểm danh QR thất bại."),
        error.status,
      );
    }
    if (error instanceof TypeError) throw error;
    throw new Error(extractQrCheckInErrorMessage(error, "Điểm danh QR thất bại."));
  }
};

/** Điểm danh khách ngoài thủ công qua POST /api/Event/{eventId}/external-guests/check-in. */
export const checkInExternalGuest = async (
  eventId: number,
  payload: ExternalGuestCheckInRequest,
): Promise<EventParticipantItem> => {
  try {
    return await EventService.postApiEventExternalGuestsCheckIn(eventId, payload);
  } catch (error) {
    if (isAbortError(error)) throw error;
    if (error instanceof ApiError) {
      if (error.status === 401) notifyUnauthorized();
      throw new ApiStatusError(
        extractQrCheckInErrorMessage(error, "Điểm danh khách ngoài thất bại."),
        error.status,
      );
    }
    if (error instanceof TypeError) throw error;
    throw new Error(
      extractQrCheckInErrorMessage(error, "Điểm danh khách ngoài thất bại."),
    );
  }
};

/** Thêm hoạt động mới (và tải tệp đính kèm nếu có) */
export const createActivity = async (
  values: ActivityValues,
  organizer: string,
): Promise<void> => {
  // Thêm hoạt động sự kiện mới qua EventService
  let createdEventId = 0;
  try {
    const result = await EventService.postApiEvent(
      mapFormToApiActivity(values, 0, organizer) as any,
    );
    if (result === false) throw new Error("Thêm hoạt động thất bại");
    if (result && typeof result === "object" && "eventId" in result) {
      createdEventId = Number((result as { eventId?: number }).eventId ?? 0);
    } else if (typeof result === "number") {
      createdEventId = result;
    }
  } catch (error) {
    return failWithToast(error, "Thêm hoạt động thất bại");
  }
  if (values.attachment?.file && createdEventId > 0) {
    await uploadEventFile(createdEventId, values.attachment.file);
  }
  toast.success(`Đã thêm ${values.name}`);
};

/** Cập nhật hoạt động (giữ người tổ chức cũ và đồng bộ tệp đính kèm nếu thay đổi) */
export const editActivity = async (
  prev: ActivityRecord,
  values: ActivityValues,
): Promise<void> => {
  const eventId = Number(prev.id);
  // Cập nhật thông tin hoạt động sự kiện qua EventService
  try {
    const result = await EventService.putApiEvent(
      eventId,
      mapFormToApiActivity(values, eventId, prev.organizer ?? "") as any,
    );
    if ((result as unknown) === false) throw new Error("Cập nhật hoạt động thất bại");
  } catch (error) {
    return failWithToast(error, "Cập nhật hoạt động thất bại");
  }
  const previousFileName = prev.attachment?.name?.trim() || "";
  if (values.attachment?.file) {
    if (previousFileName && previousFileName !== values.attachment.name) {
      await deleteEventFile(eventId, previousFileName);
    }
    await uploadEventFile(eventId, values.attachment.file);
  } else if (!values.attachment && previousFileName) {
    await deleteEventFile(eventId, previousFileName);
  }
  toast.success(values.name, "Đã cập nhật");
};

/** Xóa hoạt động */
export const removeActivity = async (
  activity: ActivityRecord,
): Promise<void> => {
  // Xóa hoạt động sự kiện theo mã ID qua EventService
  try {
    const result = await EventService.deleteApiEvent(Number(activity.id));
    if ((result as unknown) === false) throw new Error("Xóa hoạt động thất bại");
  } catch (error) {
    return failWithToast(error, "Xóa hoạt động thất bại");
  }
  toast.success(`Đã xóa ${activity.name}`);
};
