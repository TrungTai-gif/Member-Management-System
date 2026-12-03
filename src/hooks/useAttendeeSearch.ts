import { useEffect, useMemo, useRef, useState } from "react";
import { getCountMember, getListMember } from "../services/apiMeeting";
import { getErrorMessage } from "../utils/errorMessage";
import type { NotificationRecipientQuery } from "../services/apiNotificationRecipient";
import type { Attendee, AttendeeFilters } from "../types/typesMeeting";
import { mapMemberToAttendee } from "../utils/mapper/mapperMeeting";
import { notificationRecipientQuery } from "../utils/notificationRecipients";
import { toast } from "../utils/toast";

export interface UseAttendeeSearchOptions {
  filters: AttendeeFilters; // mã loại thành viên, lĩnh vực, thị trường, ...
  search: string; // mã / tên / email
  page: number;
  pageSize: number;
  onPageOutOfRange?: (lastPage: number) => void; // gọi khi page lớn hơn tổng số trang
}

// Tìm người tham dự qua API Search, lọc và phân trang ở server.
export const useAttendeeSearch = ({
  filters,
  search,
  page,
  pageSize,
  onPageOutOfRange,
}: UseAttendeeSearchOptions) => {
  const [items, setItems] = useState<Attendee[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // lưu tổng số theo điều kiện lọc, đổi trang không đếm lại
  const countCache = useRef(new Map<string, number>());
  const outOfRangeRef = useRef(onPageOutOfRange);
  outOfRangeRef.current = onPageOutOfRange;

  // null: tổ hợp lọc không có kết quả (BE chỉ lọc field/market/... cho KH doanh nghiệp)
  const queryKey = JSON.stringify(
    notificationRecipientQuery(filters, search, page, pageSize),
  );
  const query = useMemo(
    () => JSON.parse(queryKey) as NotificationRecipientQuery | null,
    [queryKey],
  );

  useEffect(() => {
    // gọi lại khi đổi lọc, từ khóa hoặc trang
    if (!query) {
      setItems([]);
      setTotal(0);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const { memberType, field, market, targetCustomer, size, searchText } =
      query;
    const base = {
      memberType,
      field,
      market,
      targetCustomer,
      size,
      searchText,
      pageSize: query.pageSize,
      signal: controller.signal,
    };
    const { pageNumber: _page, ...criteria } = query;
    const criteriaKey = JSON.stringify(criteria);
    const cachedTotal = countCache.current.get(criteriaKey);

    setLoading(true);
    Promise.all([
      getListMember({ ...base, pageNumber: query.pageNumber }),
      cachedTotal === undefined
        ? getCountMember({ ...base, pageNumber: 1 })
        : Promise.resolve(cachedTotal),
    ])
      .then(([list, count]) => {
        if (controller.signal.aborted) return;
        countCache.current.set(criteriaKey, count);
        setTotal(count);
        const lastPage = Math.max(1, Math.ceil(count / query.pageSize));
        if (query.pageNumber > lastPage && outOfRangeRef.current) {
          setItems([]);
          outOfRangeRef.current(lastPage); // đổi trang xong effect tự chạy lại
          return;
        }
        setItems(list.map(mapMemberToAttendee));
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === "AbortError") return;
        setItems([]);
        setTotal(0);
        setLoading(false);
        toast.error(
          getErrorMessage(
            err,
            "Không thể tải danh sách người tham dự. Vui lòng thử lại!",
          ),
        );
      });

    return () => controller.abort();
  }, [query]);

  return { items, total, loading };
};

export default useAttendeeSearch;
