import { WILDCARD } from "../types/api";
import type { ActivityRecord, ActivityValues } from "../types/typesActivity";
import {
  ActivityBackendDto,
  mapApiToActivity,
  mapFormToApiActivity,
} from "../utils/mapper/mapperActivity";
import { toast } from "../utils/toast";
import { handleApiError, withSignal } from "./apiHelper";
import { getErrorMessage } from "../utils/errorMessage";
import { EventService } from "./generated";

// Khoảng ngày rộng dùng khi không lọc theo thời gian.
export const ALL_FROM = "1900-01-01";
export const ALL_TO = "2999-12-31";

// Kích thước mỗi trang khi tìm chi tiết theo ID (backend chưa có API lấy theo ID).
const LOOKUP_PAGE_SIZE = 1000;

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

/** Chi tiết 1 hoạt động (null nếu không có) */
export const getActivityById = async (
  id: string,
  signal?: AbortSignal,
): Promise<ActivityRecord | null> => {
  const seen = new Set<string>();
  for (let pageNumber = 1; ; pageNumber += 1) {
    const items = await getListActivity({
      from: ALL_FROM, to: ALL_TO, pageNumber, pageSize: LOOKUP_PAGE_SIZE, signal,
    });
    const found = items.find((item) => item.id === id);
    if (found) return found;
    if (items.length < LOOKUP_PAGE_SIZE) return null;
    const previousSize = seen.size;
    items.forEach((item) => seen.add(item.id));
    if (seen.size === previousSize) throw new Error("Không thể tải tiếp danh sách hoạt động.");
  }
};

/** Thêm hoạt động mới */
export const createActivity = async (
  values: ActivityValues,
  organizer: string,
): Promise<void> => {
  // Thêm hoạt động sự kiện mới qua EventService
  try {
    const result = await EventService.postApiEvent(
      mapFormToApiActivity(values, 0, organizer) as any,
    );
    if (result === false) throw new Error("Thêm hoạt động thất bại");
  } catch (error) {
    return failWithToast(error, "Thêm hoạt động thất bại");
  }
  toast.success(`Đã thêm ${values.name}`);
};

/** Cập nhật hoạt động (giữ người tổ chức cũ) */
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
    if (result === false) throw new Error("Cập nhật hoạt động thất bại");
  } catch (error) {
    return failWithToast(error, "Cập nhật hoạt động thất bại");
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
    if (result === false) throw new Error("Xóa hoạt động thất bại");
  } catch (error) {
    return failWithToast(error, "Xóa hoạt động thất bại");
  }
  toast.success(`Đã xóa ${activity.name}`);
};
