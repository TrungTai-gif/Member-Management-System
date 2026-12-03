import { act, renderHook, waitFor } from "@testing-library/react";
import { useAttendeeSearch, type UseAttendeeSearchOptions } from "../useAttendeeSearch";
import * as apiMeeting from "../../services/apiMeeting";
import { emptyFilters } from "../../constants/meeting";
import { toast } from "../../utils/toast";
import type { SearchMemberDto } from "../../services/apiMeeting";

jest.mock("../../services/apiMeeting", () => ({
  getListMember: jest.fn(),
  getCountMember: jest.fn(),
}));
jest.mock("../../utils/toast", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

const api = apiMeeting as jest.Mocked<typeof apiMeeting>;
const base = { filters: emptyFilters, search: "", page: 1, pageSize: 6 };
const member: SearchMemberDto = {
  loginCode: "DN001", memberName: "Công ty Alta", email: "alta@example.com",
  memberType: "Enterprise", field: "LV001", market: "VN", targetCustomers: "SME", size: "50-100",
};

// Điều khiển phản hồi API để tái hiện đổi bộ lọc khi request cũ chưa xong.
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function renderSearch(overrides: Partial<UseAttendeeSearchOptions> = {}) {
  return renderHook((props: UseAttendeeSearchOptions) => useAttendeeSearch(props), { initialProps: { ...base, ...overrides } });
}

describe("useAttendeeSearch", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    api.getListMember.mockResolvedValue([member]);
    api.getCountMember.mockResolvedValue(13);
  });

  test("tải trang đầu + tổng số qua API Search", async () => {
    const { result } = renderHook(() => useAttendeeSearch(base));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items).toEqual([{
      id: "DN001", code: "DN001", name: "Công ty Alta", email: "alta@example.com",
      memberType: "Enterprise", field: "LV001", market: "VN", targetCustomer: "SME", scale: "50-100",
    }]);
    expect(result.current.total).toBe(13);
    expect(api.getListMember).toHaveBeenCalledWith(
      expect.objectContaining({ memberType: 0, pageNumber: 1, pageSize: 6 }),
    );
  });

  test("lọc lĩnh vực: tự chuyển sang khách hàng doanh nghiệp (memberType 2) và gửi mã lọc", async () => {
    const { result } = renderHook(() =>
      useAttendeeSearch({
        ...base,
        filters: { ...emptyFilters, field: "LV001" },
      }),
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(api.getListMember).toHaveBeenCalledWith(
      expect.objectContaining({ memberType: 2, field: "LV001" }),
    );
    expect(api.getCountMember).toHaveBeenCalledWith(
      expect.objectContaining({ memberType: 2, field: "LV001" }),
    );
  });

  test("tổ hợp lọc không thể có kết quả: không gọi API, trả danh sách rỗng", async () => {
    const { result } = renderHook(() =>
      useAttendeeSearch({
        ...base,
        filters: { ...emptyFilters, memberType: "3", field: "LV001" },
      }),
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items).toEqual([]);
    expect(api.getListMember).not.toHaveBeenCalled();
  });

  test("đổi trang không đếm lại khi điều kiện lọc không đổi", async () => {
    const { result, rerender } = renderHook(
      ({ page }) => useAttendeeSearch({ ...base, page }),
      { initialProps: { page: 1 } },
    );
    await waitFor(() => expect(result.current.loading).toBe(false));

    rerender({ page: 2 });
    await waitFor(() => expect(api.getListMember).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(api.getCountMember).toHaveBeenCalledTimes(1);
  });

  test("trang vượt tổng số trang: báo về trang cuối", async () => {
    const onPageOutOfRange = jest.fn();
    renderHook(() => useAttendeeSearch({ ...base, page: 9, onPageOutOfRange }));

    await waitFor(() => expect(onPageOutOfRange).toHaveBeenCalledWith(3));
  });
});

describe("useAttendeeSearch — lỗi API, cache count và race condition", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    api.getListMember.mockResolvedValue([member]);
    api.getCountMember.mockResolvedValue(13);
  });

  test("list và count dùng cùng bộ lọc/từ khóa và cùng signal", async () => {
    const { result } = renderSearch({ search: "  Alta  ", page: 2, filters: { memberType: "2", field: "LV001", market: "VN", targetCustomer: "SME", scale: "50-100" } });
    await waitFor(() => expect(result.current.loading).toBe(false));
    const expected = { memberType: 2, field: "LV001", market: "VN", targetCustomer: "SME", size: "50-100", searchText: "Alta", pageSize: 6, signal: expect.any(AbortSignal) };
    expect(api.getListMember).toHaveBeenCalledWith({ ...expected, pageNumber: 2 });
    expect(api.getCountMember).toHaveBeenCalledWith({ ...expected, pageNumber: 1 });
    expect(api.getListMember.mock.calls[0][0]?.signal).toBe(api.getCountMember.mock.calls[0][0]?.signal);
  });

  test("đổi từ khóa đếm lại; quay về từ khóa cũ tái sử dụng count", async () => {
    const { result, rerender } = renderSearch();
    await waitFor(() => expect(result.current.loading).toBe(false));
    api.getCountMember.mockResolvedValueOnce(2);
    rerender({ ...base, search: "Alta" });
    await waitFor(() => expect(result.current.total).toBe(2));
    rerender(base);
    await waitFor(() => expect(result.current.total).toBe(13));
    expect(api.getListMember).toHaveBeenCalledTimes(3);
    expect(api.getCountMember).toHaveBeenCalledTimes(2);
  });

  test("chuỗi toàn khoảng trắng dùng wildcard và không tạo request mới", async () => {
    const { result, rerender } = renderSearch();
    await waitFor(() => expect(result.current.loading).toBe(false));
    rerender({ ...base, search: "   " });
    expect(api.getListMember).toHaveBeenCalledTimes(1);
    expect(api.getCountMember).toHaveBeenCalledTimes(1);
    expect(api.getListMember).toHaveBeenCalledWith(expect.objectContaining({ searchText: "___@_@___" }));
  });

  test("thay object filter bằng giá trị tương đương không gọi API dư", async () => {
    const { result, rerender } = renderSearch();
    await waitFor(() => expect(result.current.loading).toBe(false));
    rerender({ ...base, filters: { ...emptyFilters } });
    expect(api.getListMember).toHaveBeenCalledTimes(1);
  });

  test("kết quả rỗng/count 0 được cache đúng, không đếm lại chỉ vì bằng 0", async () => {
    api.getListMember.mockResolvedValue([]);
    api.getCountMember.mockResolvedValue(0);
    const { result, rerender } = renderSearch();
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items).toEqual([]);
    expect(result.current.total).toBe(0);
    rerender({ ...base, page: 2 });
    await waitFor(() => expect(api.getListMember).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(api.getCountMember).toHaveBeenCalledTimes(1);
    expect(toast.error).not.toHaveBeenCalled();
  });

  test.each(["list", "count"])("%s thất bại xóa dữ liệu cũ, dừng loading và hiện một toast", async (failedRequest) => {
    const { result, rerender } = renderSearch();
    await waitFor(() => expect(result.current.loading).toBe(false));
    const error = new TypeError("Mất kết nối mạng");
    if (failedRequest === "list") api.getListMember.mockRejectedValueOnce(error);
    else api.getCountMember.mockRejectedValueOnce(error);
    rerender({ ...base, search: "new" });
    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
    expect(result.current).toEqual({ items: [], total: 0, loading: false });
  });

  test("request lỗi không cache count thành 0 và có thể tải lại khi đổi về điều kiện đó", async () => {
    api.getCountMember.mockRejectedValueOnce(new Error("503"));
    const { result, rerender } = renderSearch();
    await waitFor(() => expect(result.current.loading).toBe(false));
    rerender({ ...base, search: "other" });
    await waitFor(() => expect(result.current.total).toBe(13));
    rerender(base);
    await waitFor(() => expect(api.getCountMember).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(result.current.loading).toBe(false));
  });

  test("loading chờ cả count khi list đã trả xong", async () => {
    const count = deferred<number>();
    api.getCountMember.mockReturnValueOnce(count.promise);
    const { result } = renderSearch();
    await act(async () => { await Promise.resolve(); });
    expect(result.current.loading).toBe(true);
    await act(async () => count.resolve(13));
    expect(result.current.loading).toBe(false);
    expect(result.current.items[0].name).toBe("Công ty Alta");
  });

  test.each(["success", "error"])("đổi từ khóa: phản hồi %s cũ không ghi đè dữ liệu hoặc hiện toast", async (outcome) => {
    const oldList = deferred<SearchMemberDto[]>();
    api.getListMember.mockReturnValueOnce(oldList.promise);
    const { result, rerender } = renderSearch();
    const oldSignal = api.getListMember.mock.calls[0][0]?.signal;
    api.getListMember.mockResolvedValueOnce([{ ...member, loginCode: "NEW", memberName: "Mới" }]);
    api.getCountMember.mockResolvedValueOnce(1);
    rerender({ ...base, search: "new" });
    await waitFor(() => expect(result.current.total).toBe(1));
    expect(oldSignal?.aborted).toBe(true);
    await act(async () => {
      if (outcome === "success") oldList.resolve([member]);
      else oldList.reject(new Error("lỗi cũ"));
    });
    expect(result.current.items[0].id).toBe("NEW");
    expect(result.current.total).toBe(1);
    expect(result.current.loading).toBe(false);
    expect(toast.error).not.toHaveBeenCalled();
  });

  test("chuyển sang tổ hợp lọc vô nghiệm hủy request đang chạy", async () => {
    const list = deferred<SearchMemberDto[]>();
    api.getListMember.mockReturnValueOnce(list.promise);
    const { result, rerender } = renderSearch();
    const signal = api.getListMember.mock.calls[0][0]?.signal;
    rerender({ ...base, filters: { ...emptyFilters, memberType: "3", field: "LV001" } });
    expect(signal?.aborted).toBe(true);
    expect(result.current).toEqual({ items: [], total: 0, loading: false });
    await act(async () => list.resolve([member]));
    expect(result.current.items).toEqual([]);
    expect(api.getListMember).toHaveBeenCalledTimes(1);
  });

  test("unmount hủy cả list/count, bỏ qua lỗi muộn", async () => {
    const list = deferred<SearchMemberDto[]>();
    api.getListMember.mockReturnValueOnce(list.promise);
    const { unmount } = renderSearch();
    const signal = api.getListMember.mock.calls[0][0]?.signal;
    unmount();
    expect(signal?.aborted).toBe(true);
    await act(async () => list.reject(new Error("lỗi muộn")));
    expect(toast.error).not.toHaveBeenCalled();
  });

  test("khi chờ chuyển trang về giới hạn vẫn phải cập nhật total theo count mới", async () => {
    api.getCountMember.mockResolvedValueOnce(7);
    const onPageOutOfRange = jest.fn();
    const { result } = renderSearch({ page: 9, onPageOutOfRange });
    await waitFor(() => expect(onPageOutOfRange).toHaveBeenCalledWith(2));
    expect(result.current.total).toBe(7);
    expect(result.current.items).toEqual([]);
  });

  test("dùng callback giới hạn trang mới nhất mà không tải lại API", async () => {
    const list = deferred<SearchMemberDto[]>();
    api.getListMember.mockReturnValueOnce(list.promise);
    const firstCallback = jest.fn();
    const nextCallback = jest.fn();
    const { rerender } = renderSearch({ page: 9, onPageOutOfRange: firstCallback });
    rerender({ ...base, page: 9, onPageOutOfRange: nextCallback });
    await act(async () => list.resolve([member]));
    expect(firstCallback).not.toHaveBeenCalled();
    expect(nextCallback).toHaveBeenCalledWith(3);
    expect(api.getListMember).toHaveBeenCalledTimes(1);
  });

  test("count mới xác nhận trang vượt giới hạn thì không giữ các dòng của điều kiện cũ", async () => {
    const onPageOutOfRange = jest.fn();
    const { result, rerender } = renderSearch({ onPageOutOfRange });
    await waitFor(() => expect(result.current.total).toBe(13));
    api.getCountMember.mockResolvedValueOnce(1);
    api.getListMember.mockResolvedValueOnce([]);
    rerender({ ...base, search: "new", page: 9, onPageOutOfRange });
    await waitFor(() => expect(onPageOutOfRange).toHaveBeenCalledWith(1));
    expect(result.current.items).toEqual([]);
    expect(result.current.total).toBe(1);
  });
});
