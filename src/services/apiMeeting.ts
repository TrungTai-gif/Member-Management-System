import { toWildcard, WILDCARD } from "../types/api";
import { toast } from "../utils/toast";
import {
  ApiStatusError,
  extractApiErrorReason,
  handleApiError,
  withSignal,
} from "./apiHelper";
import {
  mapApiToMeeting,
  mapFormToMeetingDto,
  mapMemberToAttendee,
} from "../utils/mapper/mapperMeeting";
import type {
  Attendee,
  AttendeeConfirm,
  EventType,
  Meeting,
  MeetingFormValues,
} from "../types/typesMeeting";
import {
  ApiError,
  MeetingService,
  SearchService,
  type JoinMeeting as ApiJoinMeeting,
  type Meeting as ApiMeeting,
} from "./generated";

// Số member tối đa lấy về để chọn người tham dự (form lọc phía client).
const ATTENDEE_PAGE_SIZE = 1000;

// meeting: lịch họp, event: lịch sự kiện
export type MeetingType = "meeting" | "event";

// Dữ liệu cuộc họp / sự kiện theo Swagger OpenAPI
export type MeetingDto = ApiMeeting;

// Dữ liệu đăng ký tham gia cuộc họp theo Swagger OpenAPI
export type JoinMeetingDto = ApiJoinMeeting;

// Một member trả về từ API Search (dùng để chọn người tham dự).
export interface SearchMemberDto {
  loginCode: string;
  memberName: string;
  email: string;
  memberType: string;
  field: string;
  market: string;
  targetCustomers: string;
  size: string;
}

export interface getListMeetingProps {
  month: number;
  year: number;
  type: MeetingType;
  memberCode?: string;
  signal?: AbortSignal;
}

export const getListMeeting = async ({
  month,
  year,
  type,
  memberCode = "All",
  signal,
}: getListMeetingProps): Promise<MeetingDto[]> => {
  // Lấy danh sách lịch họp hoặc sự kiện trong tháng qua service tự sinh
  try {
    const promise = MeetingService.getApiMeeting1(
      month,
      year,
      memberCode,
      type,
    );
    const data = await withSignal(promise, signal);
    if (data == null) return [];
    if (!Array.isArray(data)) {
      throw new Error("Dữ liệu danh sách lịch không hợp lệ.");
    }
    return data;
  } catch (error) {
    return handleApiError(error, "Lấy danh sách lịch thất bại");
  }
};

/** Lịch trong tháng. Không truyền type = cả lịch họp và lịch sự kiện. */
export const getMeetings = async (
  month: number,
  year: number,
  type?: EventType,
  signal?: AbortSignal,
): Promise<Meeting[]> => {
  const types: EventType[] = type ? [type] : ["meeting", "event"];
  const lists = await Promise.all(
    types.map((t) => getListMeeting({ month, year, type: t, signal })),
  );
  return lists.flat().map(mapApiToMeeting);
};

const isNotFoundError = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 404;

/** Chi tiết 1 lịch họp / sự kiện qua GET /api/Meeting/{meetingId} */
export const getMeetingDetail = async (
  id: string,
  signal?: AbortSignal,
): Promise<Meeting | null> => {
  const meetingId = Number(id);
  if (!Number.isInteger(meetingId) || meetingId <= 0) return null;
  try {
    const data = await withSignal(
      MeetingService.getApiMeeting(meetingId),
      signal,
    );
    if (!data || data.meetingId == null) return null;
    return mapApiToMeeting(data);
  } catch (error) {
    if (isNotFoundError(error)) return null;
    return handleApiError(error, "Lấy chi tiết lịch thất bại");
  }
};

const toApiAttendanceStatus = (status: AttendeeConfirm): string => {
  if (status === "declined") return "Declined";
  if (status === "pending") return "Pending";
  return "Confirmed";
};

/** Cập nhật trạng thái xác nhận tham dự lịch họp của thành viên */
export const updateMeetingAttendance = async (
  meetingId: string,
  memberCode: string,
  status: AttendeeConfirm,
): Promise<void> => {
  try {
    await MeetingService.putApiMeetingAttendance(
      Number(meetingId),
      memberCode,
      toApiAttendanceStatus(status),
    );
  } catch (error) {
    return handleApiError(error, "Cập nhật trạng thái tham gia thất bại");
  }
};

/** Thêm lịch họp / lịch sự kiện (mã khách hàng được mời gửi kèm trong meetingOptions) */
export const createMeeting = async (
  values: MeetingFormValues,
  type: EventType,
): Promise<void> => {
  const meeting = mapFormToMeetingDto(values, type);
  // Thêm mới lịch họp hoặc sự kiện qua service tự sinh
  try {
    const result = await MeetingService.postApiMeeting({ ...meeting, meetingId: 0 });
    if (result === false) throw new Error("Thêm lịch thất bại");
    toast.success(`Đã thêm ${meeting.meetingTitle}`);
  } catch (error) {
    toast.error("Thêm lịch thất bại");
    return handleApiError(error, "Thêm lịch thất bại");
  }
};

const extractVerbatimClientError = (error: unknown): string => {
  if (!(error instanceof ApiError)) return "";
  if (error.status !== 400 && error.status !== 404) return "";
  if (error.body && typeof error.body === "object") {
    const body = error.body as Record<string, unknown>;
    const rawMsg = body.message ?? body.Message;
    if (typeof rawMsg === "string" && rawMsg.trim()) return rawMsg.trim();
  }
  if (typeof error.body === "string" && error.body.trim()) {
    try {
      const parsed = JSON.parse(error.body) as Record<string, unknown>;
      const rawMsg = parsed?.message ?? parsed?.Message;
      if (typeof rawMsg === "string" && rawMsg.trim()) return rawMsg.trim();
    } catch {
      if (!error.body.trim().startsWith("<")) return error.body.trim();
    }
  }
  return extractApiErrorReason(error);
};

/** Cập nhật lịch (danh sách người tham dự gửi lại đầy đủ trong meetingOptions) */
export const updateMeeting = async (
  id: string,
  values: MeetingFormValues,
  prev: Meeting,
): Promise<void> => {
  const meetingId = Number(id);
  const meeting = mapFormToMeetingDto(values, prev.type, meetingId);
  // Cập nhật thông tin lịch họp qua service tự sinh
  try {
    const result = await MeetingService.putApiMeeting(meetingId, { ...meeting, meetingId });
    if ((result as unknown) === false) throw new Error("Cập nhật thất bại");
    toast.success(meeting.meetingTitle ?? "", "Đã cập nhật");
  } catch (error) {
    const exactMessage = extractVerbatimClientError(error);
    if (exactMessage && error instanceof ApiError) {
      toast.error(exactMessage);
      throw new ApiStatusError(exactMessage, error.status);
    }
    toast.error("Cập nhật thất bại");
    return handleApiError(error, "Cập nhật thất bại");
  }
};

/** Hủy (xóa) lịch */
export const cancelMeeting = async (
  id: string,
  title?: string,
): Promise<void> => {
  // Xóa hoặc hủy lịch họp qua service tự sinh
  try {
    const result = await MeetingService.deleteApiMeeting(Number(id));
    if ((result as unknown) === false) throw new Error("Hủy lịch thất bại");
    toast.success(title ? `Đã hủy ${title}` : "Đã hủy lịch");
  } catch (error) {
    const exactMessage = extractVerbatimClientError(error);
    if (exactMessage && error instanceof ApiError) {
      toast.error(exactMessage);
      throw new ApiStatusError(exactMessage, error.status);
    }
    toast.error("Hủy lịch thất bại");
    return handleApiError(error, "Hủy lịch thất bại");
  }
};

export const joinMeeting = async (join: JoinMeetingDto) => {
  // Đăng ký thành viên tham gia cuộc họp qua service tự sinh
  try {
    return await MeetingService.postApiMeetingJoinmeeting(join);
  } catch (error) {
    return handleApiError(error, "Đăng ký tham gia thất bại");
  }
};

export interface getListMemberProps {
  memberType?: number;
  field?: string;
  market?: string;
  targetCustomer?: string;
  size?: string;
  pageNumber?: number;
  pageSize?: number;
  searchText?: string;
  signal?: AbortSignal;
}

export const getListMember = async ({
  memberType = 0,
  field,
  market,
  targetCustomer,
  size,
  pageNumber = 1,
  pageSize = 6,
  searchText,
  signal,
}: getListMemberProps = {}): Promise<SearchMemberDto[]> => {
  // Tìm kiếm danh sách thành viên phục vụ mời họp qua SearchService
  try {
    const promise = SearchService.getApiSearch(
      memberType,
      toWildcard(field),
      toWildcard(market),
      toWildcard(targetCustomer),
      toWildcard(size),
      pageNumber,
      pageSize,
      searchText?.trim() || WILDCARD,
    );
    const data = await withSignal(promise, signal);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return handleApiError(error, "Lấy danh sách member thất bại");
  }
};

/** Danh sách khách hàng để chọn người tham dự */
export const getAttendees = async (
  signal?: AbortSignal,
): Promise<Attendee[]> => {
  const list = await getListMember({ pageSize: ATTENDEE_PAGE_SIZE, signal });
  return list.map(mapMemberToAttendee);
};

export const getCountMember = async ({
  memberType = 0,
  field,
  market,
  targetCustomer,
  size,
  pageNumber = 1,
  pageSize = 6,
  searchText,
  signal,
}: getListMemberProps = {}): Promise<number> => {
  // Đếm tổng số lượng thành viên phù hợp tiêu chí tìm kiếm qua SearchService
  try {
    const promise = SearchService.getApiSearchCount(
      memberType,
      toWildcard(field),
      toWildcard(market),
      toWildcard(targetCustomer),
      toWildcard(size),
      String(pageNumber),
      String(pageSize),
      searchText?.trim() || WILDCARD,
    );
    const data = await withSignal(promise, signal);
    const count = typeof data === "number" ? data : data?.count;
    if (typeof count !== "number") {
      throw new Error("Số lượng thành viên trả về không hợp lệ.");
    }
    return count;
  } catch (error) {
    return handleApiError(error, "Lấy số lượng member thất bại");
  }
};
