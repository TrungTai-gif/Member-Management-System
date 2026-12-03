import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useAttendeeFilterOptions } from "../useAttendeeFilterOptions";
import * as apiCategory from "../../services/apiCategory";
import { clearCategoryCache, fetchCategoryWithCache } from "../../services/categoryCache";

jest.mock("../../services/apiCategory", () => ({
  getFields: jest.fn(), getMarkets: jest.fn(), getTargetCustomers: jest.fn(),
  getIndustries: jest.fn(), getCertificates: jest.fn(),
}));
const api = apiCategory as jest.Mocked<typeof apiCategory>;

describe("useAttendeeFilterOptions — danh mục API và bộ lọc cố định", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    clearCategoryCache();
    api.getFields.mockResolvedValue([{ code: "LV001", name: "Phần mềm", industryCode: "CN001" }]);
    api.getMarkets.mockResolvedValue([{ code: "VN", name: "Việt Nam" }]);
    api.getTargetCustomers.mockResolvedValue([{ code: "SME", name: "Doanh nghiệp nhỏ" }]);
  });
  afterEach(() => {
    cleanup();
    clearCategoryCache();
  });

  test("mã/tên danh mục dùng dữ liệu API, mỗi bộ lọc có một lựa chọn Tất cả", async () => {
    const { result } = renderHook(() => useAttendeeFilterOptions());
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.options.field).toEqual([
      { label: "Tất cả", value: "" },
      { label: "Phần mềm", value: "LV001", industryCode: "CN001" },
    ]);
    expect(result.current.options.market).toEqual([{ label: "Tất cả", value: "" }, { label: "Việt Nam", value: "VN" }]);
    expect(result.current.options.targetCustomer).toEqual([{ label: "Tất cả", value: "" }, { label: "Doanh nghiệp nhỏ", value: "SME" }]);
    expect(api.getIndustries).not.toHaveBeenCalled();
    expect(api.getCertificates).not.toHaveBeenCalled();
  });

  test("loại thành viên và quy mô dùng đúng giá trị gửi Search, không thay bằng label", async () => {
    const { result } = renderHook(() => useAttendeeFilterOptions());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.options.memberType).toEqual([
      { label: "Tất cả", value: "" },
      { label: "Ban chấp hành", value: "1" },
      { label: "Khách hàng doanh nghiệp", value: "2" },
      { label: "Khách hàng cá nhân", value: "3" },
      { label: "Đối tác doanh nghiệp", value: "4" },
      { label: "Đối tác cá nhân", value: "5" },
    ]);
    expect(result.current.options.scale.map((option) => option.value)).toEqual(["", "50-100", "100-200", "200-500", "500+"]);
  });

  test("API rỗng vẫn có lựa chọn reset Tất cả ở mọi bộ lọc", async () => {
    api.getFields.mockResolvedValue([]);
    api.getMarkets.mockResolvedValue([]);
    api.getTargetCustomers.mockResolvedValue([]);
    const { result } = renderHook(() => useAttendeeFilterOptions());
    await waitFor(() => expect(result.current.loading).toBe(false));
    for (const key of ["field", "market", "targetCustomer"] as const) {
      expect(result.current.options[key]).toEqual([{ label: "Tất cả", value: "" }]);
    }
  });

  test("một danh mục lỗi không xóa lựa chọn của danh mục tải thành công", async () => {
    api.getMarkets.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const { result } = renderHook(() => useAttendeeFilterOptions());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.options.market).toEqual([{ label: "Tất cả", value: "" }]);
    expect(result.current.options.field[1]).toMatchObject({ value: "LV001", label: "Phần mềm" });
    expect(result.current.options.targetCustomer[1]).toEqual({ value: "SME", label: "Doanh nghiệp nhỏ" });
  });

  test("chờ tất cả danh mục bắt buộc thay vì tắt loading khi mới tải một phần", async () => {
    let resolve!: (value: apiCategory.CategoryItem[]) => void;
    api.getMarkets.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    const { result } = renderHook(() => useAttendeeFilterOptions());
    await act(async () => { await Promise.resolve(); });
    expect(result.current.loading).toBe(true);
    await act(async () => resolve([{ code: "VN", name: "Việt Nam" }]));
    expect(result.current.loading).toBe(false);
    expect(result.current.options.market[1]).toEqual({ value: "VN", label: "Việt Nam" });
  });

  test("dùng cache có sẵn và không chèn Tất cả vào mảng cache", async () => {
    await fetchCategoryWithCache("fields", () => Promise.resolve([{ code: "NEW", name: "Từ cache" }]));
    await fetchCategoryWithCache("markets", () => Promise.resolve([]));
    await fetchCategoryWithCache("targetCustomers", () => Promise.resolve([]));
    const { result } = renderHook(() => useAttendeeFilterOptions());
    expect(result.current.loading).toBe(false);
    expect(result.current.options.field).toEqual([{ value: "", label: "Tất cả" }, { value: "NEW", label: "Từ cache", industryCode: undefined }]);
    expect(api.getFields).not.toHaveBeenCalled();
    expect(api.getMarkets).not.toHaveBeenCalled();
    expect(api.getTargetCustomers).not.toHaveBeenCalled();
  });

  test("rerender giữ options ổn định và không gọi API dư", async () => {
    const { result, rerender } = renderHook(() => useAttendeeFilterOptions());
    await waitFor(() => expect(result.current.loading).toBe(false));
    const options = result.current.options;
    rerender();
    expect(result.current.options).toBe(options);
    expect(api.getFields).toHaveBeenCalledTimes(1);
    expect(api.getMarkets).toHaveBeenCalledTimes(1);
    expect(api.getTargetCustomers).toHaveBeenCalledTimes(1);
  });
});
