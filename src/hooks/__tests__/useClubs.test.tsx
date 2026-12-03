import { act, renderHook, waitFor } from "@testing-library/react";
import { useClubs } from "../useClubs";
import { getClubs, getClubByCode } from "../../services/apiClub";
import { ApiStatusError } from "../../services/apiHelper";
import { toast } from "../../utils/toast";
import type { ClubDto } from "../../types/typesClub";

jest.mock("../../services/apiClub", () => ({ getClubs: jest.fn(), getClubByCode: jest.fn() }));
jest.mock("../../utils/toast", () => ({ toast: { error: jest.fn() } }));
const listApi = getClubs as jest.MockedFunction<typeof getClubs>;
const detailApi = getClubByCode as jest.MockedFunction<typeof getClubByCode>;
const club: ClubDto = { code: "CLB01", nameVi: "Câu lạc bộ Công nghệ", foundedDate: "2026-01-15T00:00:00", isActive: true, members: ["DN01"], contacts: [] };
type Props = { enabled: boolean; code?: string };

function renderClubs(initialProps: Props = { enabled: true }) {
  return renderHook(({ enabled, code }: Props) => useClubs(enabled, code), { initialProps });
}

// API giả lập không tự hủy promise, buộc hook phải chặn phản hồi cũ bằng signal thật.
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => { resolve = resolvePromise; reject = rejectPromise; });
  return { promise, resolve, reject };
}

describe("useClubs — quyền truy cập, reload và phản hồi cũ", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    listApi.mockResolvedValue([club]);
    detailApi.mockResolvedValue(club);
  });

  test("không truyền code tải danh sách, dùng mapper thật và giữ members", async () => {
    const { result } = renderHook(() => useClubs());
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.clubs).toHaveLength(1);
    expect(result.current.clubs[0]).toMatchObject({ id: "CLB01", code: "CLB01", nameVi: "Câu lạc bộ Công nghệ", foundedDate: "2026-01-15", members: ["DN01"], contacts: [], isActive: true });
    expect(result.current.error).toBe("");
    expect(result.current.notFound).toBe(false);
    expect(listApi).toHaveBeenCalledWith(expect.any(AbortSignal));
    expect(detailApi).not.toHaveBeenCalled();
  });

  test("truyền code chỉ lấy đúng chi tiết, không gọi thêm danh sách", async () => {
    const { result } = renderClubs({ enabled: true, code: "CLB01" });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.clubs[0].code).toBe("CLB01");
    expect(detailApi).toHaveBeenCalledWith("CLB01", expect.any(AbortSignal));
    expect(listApi).not.toHaveBeenCalled();
  });

  test("enabled=false không gọi API kể cả reload", () => {
    const { result } = renderClubs({ enabled: false });
    act(() => result.current.reload());
    expect(result.current.clubs).toEqual([]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe("");
    expect(result.current.notFound).toBe(false);
    expect(listApi).not.toHaveBeenCalled();
    expect(detailApi).not.toHaveBeenCalled();
  });

  test("danh sách rỗng hợp lệ không phải lỗi hoặc notFound", async () => {
    listApi.mockResolvedValueOnce([]);
    const { result } = renderClubs();
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.clubs).toEqual([]);
    expect(result.current.error).toBe("");
    expect(result.current.notFound).toBe(false);
    expect(toast.error).not.toHaveBeenCalled();
  });

  test.each([
    { error: new ApiStatusError("Không có Club", 404), notFound: true, expected: "Không có Club" },
    { error: new ApiStatusError("Lỗi máy chủ", 500), notFound: false, expected: "Lỗi máy chủ" },
    { error: new TypeError("Failed to fetch"), notFound: false, expected: "Không thể tải câu lạc bộ." },
    { error: new DOMException("Timeout", "TimeoutError"), notFound: false, expected: "Timeout" },
  ])("lỗi $error chỉ toast một lần, notFound=$notFound", async ({ error, notFound, expected }) => {
    detailApi.mockRejectedValueOnce(error);
    const { result } = renderClubs({ enabled: true, code: "CLB01" });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe(expected);
    expect(result.current.notFound).toBe(notFound);
    expect(result.current.clubs).toEqual([]);
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(expected);
  });

  test.each([null, undefined, {}, new Error(""), new Error("   ")])("lỗi không có thông báo %p vẫn có fallback và không bị hiểu là tải thành công", async (error) => {
    listApi.mockRejectedValueOnce(error);
    const { result } = renderClubs();
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Không thể tải câu lạc bộ.");
    expect(toast.error).toHaveBeenCalledWith("Không thể tải câu lạc bộ.");
  });

  test("reload sau lỗi xóa trạng thái cũ và lấy lại dữ liệu", async () => {
    listApi.mockRejectedValueOnce(new ApiStatusError("Không thấy", 404));
    const { result } = renderClubs();
    await waitFor(() => expect(result.current.notFound).toBe(true));
    const oldSignal = listApi.mock.calls[0][0];
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.clubs).toHaveLength(1));
    expect(result.current.error).toBe("");
    expect(result.current.notFound).toBe(false);
    expect(oldSignal?.aborted).toBe(true);
    expect(listApi).toHaveBeenCalledTimes(2);
  });

  test("rerender cùng tham số không tải lại API", async () => {
    const { result, rerender } = renderClubs();
    await waitFor(() => expect(result.current.loading).toBe(false));
    rerender({ enabled: true });
    expect(listApi).toHaveBeenCalledTimes(1);
  });

  test.each(["success", "error"])("chuyển code chặn phản hồi %s cũ, không toast nhầm", async (outcome) => {
    const oldClub = deferred<ClubDto>();
    detailApi.mockReturnValueOnce(oldClub.promise);
    const { result, rerender } = renderClubs({ enabled: true, code: "OLD" });
    const signal = detailApi.mock.calls[0][1];
    detailApi.mockResolvedValueOnce({ ...club, code: "NEW", nameVi: "Câu lạc bộ mới" });
    rerender({ enabled: true, code: "NEW" });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      if (outcome === "success") oldClub.resolve({ ...club, code: "OLD" });
      else oldClub.reject(new Error("Lỗi cũ"));
    });
    expect(signal?.aborted).toBe(true);
    expect(result.current.clubs[0].id).toBe("NEW");
    expect(result.current.error).toBe("");
    expect(toast.error).not.toHaveBeenCalled();
  });

  test("tắt quyền truy cập xóa dữ liệu và bỏ qua phản hồi muộn", async () => {
    const request = deferred<ClubDto[]>();
    listApi.mockReturnValueOnce(request.promise);
    const { result, rerender } = renderClubs();
    const signal = listApi.mock.calls[0][0];
    rerender({ enabled: false });
    await act(async () => request.resolve([club]));
    expect(signal?.aborted).toBe(true);
    expect(result.current.clubs).toEqual([]);
    expect(result.current.loading).toBe(false);
    rerender({ enabled: true });
    await waitFor(() => expect(result.current.clubs).toHaveLength(1));
    expect(listApi).toHaveBeenCalledTimes(2);
  });

  test.each(["success", "error"])("unmount bỏ qua phản hồi %s và hủy signal", async (outcome) => {
    const request = deferred<ClubDto[]>();
    listApi.mockReturnValueOnce(request.promise);
    const { unmount } = renderClubs();
    const signal = listApi.mock.calls[0][0];
    unmount();
    await act(async () => {
      if (outcome === "success") request.resolve([club]);
      else request.reject(new Error("Lỗi sau unmount"));
    });
    expect(signal?.aborted).toBe(true);
    expect(toast.error).not.toHaveBeenCalled();
  });

  test("StrictMode vẫn nhận dữ liệu, request lượt đã cleanup bị hủy", async () => {
    const { result } = renderHook(() => useClubs(), { reactStrictMode: true });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(listApi.mock.calls[0][0]?.aborted).toBe(true);
    expect(result.current.clubs[0].code).toBe("CLB01");
    expect(toast.error).not.toHaveBeenCalled();
  });
});
