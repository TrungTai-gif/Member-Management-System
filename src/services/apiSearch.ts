import { toWildcard, WILDCARD } from "../types/api";
import { handleApiError, withSignal } from "./apiHelper";
import { SearchService } from "./generated";

interface SearchProps {
  pageNumber?: number;
  pageSize?: number;
  memberType?: number;
  field?: string;
  market?: string;
  targetCustomer?: string;
  size?: string;
  searchText?: string;
  signal?: AbortSignal;
}

// Tìm kiếm thành viên theo bộ lọc và phân trang.
export const search = async ({
  pageNumber = 1,
  pageSize = 6,
  memberType = 0,
  field,
  market,
  targetCustomer,
  size,
  searchText,
  signal,
}: SearchProps = {}) => {
  try {
    const promise = SearchService.getApiSearch(
      memberType,
      toWildcard(field),
      toWildcard(market),
      toWildcard(targetCustomer),
      toWildcard(size),
      pageNumber,
      pageSize,
      searchText?.trim() || WILDCARD
    );
    const data = await withSignal(promise, signal);
    if (!Array.isArray(data)) {
      throw new Error("Phản hồi tìm kiếm không hợp lệ.");
    }
    return data;
  } catch (error) {
    return handleApiError(error, "Tìm kiếm thất bại");
  }
};

// Lấy tổng bản ghi; không xem response thiếu hoặc sai count là tổng 0.
export const searchCount = async ({
  pageNumber = 1,
  pageSize = 6,
  memberType = 0,
  field,
  market,
  targetCustomer,
  size,
  searchText,
  signal,
}: SearchProps = {}) => {
  try {
    const promise = SearchService.getApiSearchCount(
      memberType,
      toWildcard(field),
      toWildcard(market),
      toWildcard(targetCustomer),
      toWildcard(size),
      String(pageNumber),
      String(pageSize),
      searchText?.trim() || WILDCARD
    );
    const data = await withSignal(promise, signal);
    const count = typeof data === "number" ? data : data?.count;
    if (typeof count !== "number") {
      throw new Error("Phản hồi số lượng tìm kiếm không hợp lệ.");
    }
    return count;
  } catch (error) {
    return handleApiError(error, "Tìm kiếm thất bại");
  }
};
