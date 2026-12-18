import {
  buildNotificationPayload,
  validateNotificationForm,
} from "../utils/notification";
import type {
  NotificationDto,
  NotificationFormValues,
  NotificationItem,
} from "../types/typesNotification";
import { handleApiError, withSignal } from "./apiHelper";
import {
  ApiError,
  NotificationService,
  type NotificationRecipientLog,
  type NotificationRetryResult,
  type SendExternalEmailRequest,
} from "./generated";

const PAGE_SIZE = 100;

const fromDto = (item: NotificationDto): NotificationItem => {
  const normalizedStatus = (item.status ?? "").trim().toLowerCase();
  const hasExtraRawStatus =
    item.statusText !== undefined ||
    (normalizedStatus !== "" &&
      normalizedStatus !== "pending" &&
      normalizedStatus !== "sent");

  return {
    id: String(item.id),
    title: item.title,
    programCode: item.programCode ?? undefined,
    channel: item.channel,
    sendAt: item.sendAt,
    content: item.content,
    recipientIds: item.recipientIds ?? [],
    ...(Array.isArray(item.recipientDetails)
      ? { recipientDetails: item.recipientDetails }
      : {}),
    extraEmails: item.externalEmails ?? [],
    creator: item.creator,
    createdAt: item.createdAt,
    status: normalizedStatus === "sent" ? "sent" : "unsent",
    ...(hasExtraRawStatus ? { rawStatus: item.status } : {}),
    ...(item.badgeColor !== undefined ? { badgeColor: item.badgeColor } : {}),
    ...(item.statusText !== undefined ? { statusText: item.statusText } : {}),
    ...(item.totalRecipients !== undefined
      ? { totalRecipients: item.totalRecipients }
      : {}),
    ...(item.sentCount !== undefined ? { sentCount: item.sentCount } : {}),
    ...(item.failedCount !== undefined
      ? { failedCount: item.failedCount }
      : {}),
    ...(item.pendingCount !== undefined
      ? { pendingCount: item.pendingCount }
      : {}),
  };
};

export const getNotifications = async (
  signal?: AbortSignal,
): Promise<NotificationItem[]> => {
  // Lấy danh sách toàn bộ thông báo qua NotificationService
  try {
    const items = new Map<string, NotificationItem>();
    for (let page = 1; ; page += 1) {
      const promise = NotificationService.getApiNotification(
        page,
        PAGE_SIZE,
        "0001-01-01T00:00:00Z",
        "9999-12-31T23:59:59Z",
        "__@_@__",
      );
      const data = await withSignal(promise, signal);
      if (!Array.isArray(data))
        throw new Error("Danh sách thông báo không hợp lệ.");
      const size = items.size;
      for (const item of data as NotificationDto[])
        items.set(String(item.id), fromDto(item));
      if (data.length < PAGE_SIZE) return Array.from(items.values());
      if (items.size === size)
        throw new Error("Không thể tải tiếp trang thông báo.");
    }
  } catch (error) {
    return handleApiError(error, "Lấy danh sách thông báo thất bại.");
  }
};

const isNotFoundError = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 404;

export const getNotificationById = async (
  id: string,
  signal?: AbortSignal,
): Promise<NotificationItem | null> => {
  // Lấy chi tiết thông báo theo ID trực tiếp qua GET /api/Notification/{id}
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) return null;
  try {
    const data = await withSignal(
      NotificationService.getApiNotification1(numericId),
      signal,
    );
    if (!data || !Number.isSafeInteger((data as NotificationDto).id)) {
      return null;
    }
    return fromDto(data as NotificationDto);
  } catch (error) {
    if (isNotFoundError(error)) return null;
    return handleApiError(error, "Lấy chi tiết thông báo thất bại.");
  }
};

export const createNotification = async (
  values: NotificationFormValues,
  creator: string,
): Promise<NotificationItem> => {
  // Tạo mới thông báo qua NotificationService
  const errors = validateNotificationForm(values, "create");
  const message = Object.values(errors)[0];
  if (message) throw new Error(message);
  if (!creator.trim())
    throw new Error("Vui lòng đăng nhập lại trước khi tạo thông báo.");
  try {
    const payload = buildNotificationPayload(values, creator);
    const data = (await NotificationService.postApiNotification(
      payload as any,
    )) as NotificationDto;
    if (!data || !Number.isSafeInteger(data.id) || data.id <= 0) {
      throw new Error("Không thể xác nhận thông báo đã được lưu.");
    }
    return fromDto(data);
  } catch (error) {
    return handleApiError(error, "Thêm thông báo thất bại.");
  }
};

export const updateNotification = async (
  id: string,
  values: NotificationFormValues,
  creator: string,
): Promise<NotificationItem> => {
  // Cập nhật thông báo theo ID qua NotificationService (PUT /api/Notification/{id})
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) {
    throw new Error("Mã thông báo không hợp lệ.");
  }
  const errors = validateNotificationForm(values, "edit");
  const message = Object.values(errors)[0];
  if (message) throw new Error(message);
  if (!creator.trim()) {
    throw new Error("Vui lòng đăng nhập lại trước khi cập nhật thông báo.");
  }
  try {
    const payload = buildNotificationPayload(values, creator, numericId);
    const data = (await NotificationService.putApiNotification(
      numericId,
      payload as any,
    )) as NotificationDto | boolean | null | undefined;
    if (data === false) throw new Error("Không thể cập nhật thông báo.");
    if (
      data &&
      typeof data === "object" &&
      Number.isSafeInteger(data.id) &&
      data.id > 0
    ) {
      return fromDto(data);
    }
    return fromDto(payload);
  } catch (error) {
    return handleApiError(error, "Cập nhật thông báo thất bại.");
  }
};

export const deleteNotification = async (id: string): Promise<boolean> => {
  // Xóa thông báo theo ID qua NotificationService
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) {
    throw new Error("Mã thông báo không hợp lệ.");
  }
  try {
    const deleted = await NotificationService.deleteApiNotification(numericId);
    if (deleted === false) throw new Error("Không thể xóa thông báo.");
    return true;
  } catch (error) {
    return handleApiError(error, "Xóa thông báo thất bại.");
  }
};

export const getNotificationRecipients = async (
  id: string | number,
  status?: string,
  signal?: AbortSignal,
): Promise<NotificationRecipientLog[]> => {
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) return [];
  try {
    const data = await withSignal(
      NotificationService.getApiNotificationRecipients(numericId, status),
      signal,
    );
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return handleApiError(error, "Không thể tải chi tiết người nhận.");
  }
};

export const retryFailedNotification = async (
  id: string | number,
): Promise<NotificationRetryResult> => {
  const numericId = Number(id);
  try {
    return await NotificationService.postApiNotificationRetryFailed(numericId);
  } catch (error) {
    return handleApiError(error, "Gửi lại email thất bại.");
  }
};

export const sendExternalEmail = async (
  payload: SendExternalEmailRequest,
) => {
  try {
    return await NotificationService.postApiNotificationSendExternal(payload);
  } catch (error) {
    return handleApiError(error, "Gửi email ngoài hệ thống thất bại.");
  }
};
