import { toWildcard, WILDCARD } from "../types/api";
import type { SearchMemberDto } from "./apiMeeting";
import type { Attendee } from "../types/typesMeeting";
import { mapNotificationRecipient } from "../utils/notificationRecipients";
import { handleApiError, withSignal } from "./apiHelper";
import { SearchService } from "./generated";

export interface NotificationRecipientQuery {
  memberType: number;
  field: string;
  market: string;
  targetCustomer: string;
  size: string;
  searchText: string;
  pageNumber: number;
  pageSize: number;
}

export const getNotificationRecipientPage = async (
  query: NotificationRecipientQuery,
  signal?: AbortSignal,
): Promise<Attendee[]> => {
  // Lấy danh sách người nhận thông báo có phân trang qua SearchService
  try {
    const promise = SearchService.getApiSearch(
      query.memberType,
      toWildcard(query.field),
      toWildcard(query.market),
      toWildcard(query.targetCustomer),
      toWildcard(query.size),
      query.pageNumber,
      query.pageSize,
      toWildcard(query.searchText),
    );
    const data = await withSignal(promise, signal);
    if (!Array.isArray(data))
      throw new Error("Danh sách người nhận không hợp lệ.");
    return (data as SearchMemberDto[]).map((member) =>
      mapNotificationRecipient(member, query.memberType),
    );
  } catch (error) {
    return handleApiError(error, "Lấy danh sách người nhận thất bại.");
  }
};

export const getNotificationRecipientCount = async (
  query: NotificationRecipientQuery,
  signal?: AbortSignal,
): Promise<number> => {
  // Đếm tổng số lượng người nhận thông báo qua SearchService
  try {
    const promise = SearchService.getApiSearchCount(
      query.memberType,
      toWildcard(query.field),
      toWildcard(query.market),
      toWildcard(query.targetCustomer),
      toWildcard(query.size),
      String(query.pageNumber),
      String(query.pageSize),
      toWildcard(query.searchText),
    );
    const data = await withSignal(promise, signal);
    const count = typeof data === "number" ? data : data?.count;
    if (typeof count !== "number") throw new Error("Số lượng người nhận không hợp lệ.");
    return count;
  } catch (error) {
    return handleApiError(error, "Lấy danh sách người nhận thất bại.");
  }
};

export const getNotificationRecipients = async (
  signal?: AbortSignal,
): Promise<Attendee[]> => {
  // Lấy danh sách toàn bộ người nhận thông báo
  const recipients = new Map<string, Attendee>();
  const query: NotificationRecipientQuery = {
    memberType: 0,
    field: WILDCARD,
    market: WILDCARD,
    targetCustomer: WILDCARD,
    size: WILDCARD,
    searchText: WILDCARD,
    pageNumber: 1,
    pageSize: 100,
  };
  for (;;) {
    const batch = await getNotificationRecipientPage(query, signal);
    const previousSize = recipients.size;
    for (const member of batch)
      if (member.id) recipients.set(member.id, member);
    if (batch.length < query.pageSize) return Array.from(recipients.values());
    if (recipients.size === previousSize)
      throw new Error("Không thể tải tiếp danh sách người nhận.");
    query.pageNumber += 1;
  }
};
