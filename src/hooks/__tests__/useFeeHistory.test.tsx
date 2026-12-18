import { act, renderHook, waitFor } from "@testing-library/react";
import { useFeeHistory, type FeeHistoryVariant } from "../useFeeHistory";
import { getCommittee } from "../../services/apiCommittee";
import { getEnterpriseCustomer } from "../../services/apiEnterpriseCustomer";
import { getIndividualCustomer } from "../../services/apiIndividualCustomer";
import { getListPartner, getPartnerByCode } from "../../services/apiPartner";
import { getPaymentMobile, getPaymentStatus } from "../../services/apiPayment";
import { ApiStatusError } from "../../services/apiHelper";
import { mapApiToFormCommittee } from "../../utils/mapper/mapperCommittee";
import { mapApiToForm } from "../../utils/mapper/mapperEnterprise";
import { mapApiToFormIndividual } from "../../utils/mapper/mapperIndividual";
import type { PaymentDetail, PaymentYearStatus } from "../../types/typesMembershipFee";
import type { Partner } from "../../types/typesPartner";

jest.mock("../../services/apiCommittee", () => ({ getCommittee: jest.fn() }));
jest.mock("../../services/apiEnterpriseCustomer", () => ({ getEnterpriseCustomer: jest.fn() }));
jest.mock("../../services/apiIndividualCustomer", () => ({ getIndividualCustomer: jest.fn() }));
jest.mock("../../services/apiPartner", () => ({ getListPartner: jest.fn(), getPartnerByCode: jest.fn() }));
jest.mock("../../services/apiPayment", () => ({ getPaymentMobile: jest.fn(), getPaymentStatus: jest.fn() }));

const committeeApi = getCommittee as jest.MockedFunction<typeof getCommittee>;
const enterpriseApi = getEnterpriseCustomer as jest.MockedFunction<typeof getEnterpriseCustomer>;
const individualApi = getIndividualCustomer as jest.MockedFunction<typeof getIndividualCustomer>;
const partnerApi = getPartnerByCode as jest.MockedFunction<typeof getPartnerByCode>;
const partnerListApi = getListPartner as jest.MockedFunction<typeof getListPartner>;
const statusApi = getPaymentStatus as jest.MockedFunction<typeof getPaymentStatus>;
const detailApi = getPaymentMobile as jest.MockedFunction<typeof getPaymentMobile>;

// Fixture ở đúng biên service: các service khách hàng đã trả dữ liệu được mapper chuyển đổi.
const committee = mapApiToFormCommittee({ loginCode: "BCH01", fullName: "Nguyễn An", email: "an@example.com", operationStatus: true });
const enterprise = mapApiToForm({ loginCode: "DN01", nameVi: "Công ty Alta", email: "alta@example.com", headOffice: "TP. Hồ Chí Minh", phone: "02838220000", isActive: true });
const individual = mapApiToFormIndividual({ loginCode: "CN01", fullName: "Trần Bình", email: "binh@example.com", phone: "0901234567", isActive: true });
const partner: Partner = { loginCode: "DT01", cardCode: "THE01", name: "Đối tác Việt", partnerType: "company", category: "vn", isActive: true, leaderEmail: "partner@example.com" };
const lookups = { committee: committeeApi, enterprise: enterpriseApi, individual: individualApi, partner: partnerApi };
const variants = [
  { variant: "committee", id: "BCH01", name: "Nguyễn An", email: "an@example.com" },
  { variant: "enterprise", id: "DN01", name: "Công ty Alta", email: "alta@example.com" },
  { variant: "individual", id: "CN01", name: "Trần Bình", email: "binh@example.com" },
  { variant: "partner", id: "DT01", name: "Đối tác Việt", email: "partner@example.com" },
] as const;
const detail: PaymentDetail = { year: 2026, loginCode: "BCH01", paymentAmount: 500000, paymentDate: "2026-11-29T10:00:00+07:00", paymentNote: "  Đã thanh toán  ", billNumber: "  HD-01  " };

type HistoryProps = { id: string | undefined; variant: FeeHistoryVariant };
function renderHistory(overrides: Partial<HistoryProps> = {}) {
  return renderHook(({ id, variant }: HistoryProps) => useFeeHistory(id, variant), { initialProps: { id: "BCH01", variant: "committee", ...overrides } as HistoryProps });
}

// Điều khiển thứ tự hoàn tất để phát hiện dữ liệu của thành viên trước ghi đè trang mới.
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => { resolve = resolvePromise; reject = rejectPromise; });
  return { promise, resolve, reject };
}

describe("useFeeHistory — danh tính, dữ liệu và lỗi API", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    committeeApi.mockResolvedValue(committee);
    enterpriseApi.mockResolvedValue(enterprise);
    individualApi.mockResolvedValue(individual);
    partnerApi.mockResolvedValue(partner);
    partnerListApi.mockResolvedValue([]);
    statusApi.mockResolvedValue([]);
    detailApi.mockResolvedValue([]);
  });

  test.each([undefined, ""])("thiếu mã %p không gọi API và trả notFound", async (id) => {
    const { result } = renderHistory({ id });
    await waitFor(() => expect(result.current.memberRequest.status).toBe("notFound"));
    expect(result.current.feeRecords).toEqual([]);
    Object.values(lookups).forEach((lookup) => expect(lookup).not.toHaveBeenCalled());
    expect(statusApi).not.toHaveBeenCalled();
  });

  test.each(variants)("$variant: hiển thị đúng người, email và lịch sử rỗng", async ({ variant, id, name, email }) => {
    const { result } = renderHistory({ id, variant });
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    expect(result.current.memberRequest).toEqual({ id, status: "ready", member: { name, email, activityStatus: { label: "Đang hoạt động", type: "success" } } });
    expect(result.current.feeRecords).toEqual([]);
    expect(lookups[variant]).toHaveBeenCalledWith(id, expect.any(AbortSignal));
    Object.entries(lookups).filter(([key]) => key !== variant).forEach(([, lookup]) => expect(lookup).not.toHaveBeenCalled());
    expect(statusApi).toHaveBeenCalledWith(id, expect.any(AbortSignal));
    expect(detailApi).not.toHaveBeenCalled();
  });

  test.each(variants)("$variant trả 404 không được gọi tiếp API hội phí", async ({ variant, id }) => {
    lookups[variant].mockRejectedValueOnce(new ApiStatusError("Không có thành viên", 404));
    const { result } = renderHistory({ id, variant });
    await waitFor(() => expect(result.current.memberRequest.status).toBe("notFound"));
    expect(statusApi).not.toHaveBeenCalled();
    expect(result.current.feeRecords).toEqual([]);
  });

  test.each([new TypeError("Failed to fetch"), new DOMException("Timeout", "TimeoutError"), new ApiStatusError("Lỗi hệ thống", 500)])("lỗi tải thông tin %p phải là error, không giả thành notFound", async (error) => {
    committeeApi.mockRejectedValueOnce(error);
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.memberRequest.status).toBe("error"));
    expect(statusApi).not.toHaveBeenCalled();
  });

  test("response không có loginCode không được coi là một hội viên hợp lệ", async () => {
    committeeApi.mockResolvedValueOnce({ ...committee, loginCode: "" });
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.memberRequest.status).toBe("notFound"));
    expect(statusApi).not.toHaveBeenCalled();
  });

  test("trạng thái ngưng hoạt động được giữ đúng ở cả bốn nhóm", async () => {
    committeeApi.mockResolvedValue({ ...committee, activityStatus: "inactive" });
    enterpriseApi.mockResolvedValue({ ...enterprise, isActive: false });
    individualApi.mockResolvedValue({ ...individual, isActive: false });
    partnerApi.mockResolvedValue({ ...partner, isActive: false });
    const { result, rerender } = renderHistory();
    for (const { variant, id } of variants) {
      rerender({ id, variant });
      await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
      expect(result.current.memberRequest.member?.activityStatus).toEqual({ label: "Ngưng hoạt động", type: "error" });
    }
  });

  test("kết hợp trạng thái/chi tiết, chỉ tải năm đã đóng và không gọi trùng năm", async () => {
    statusApi.mockResolvedValue([
      { year: 2024, amountOfMoney: 100000, isPaid: true },
      { year: 2026, amountOfMoney: 600000, isPaid: false },
      { year: 2025, amountOfMoney: 500000, isPaid: true },
      { year: 2024, amountOfMoney: 100000, isPaid: true },
    ]);
    detailApi.mockImplementation(async (_id, year) => year === 2025 ? [
      { ...detail, year: 2025, paymentAmount: 300000 },
      { ...detail, year: 2025, paymentAmount: 200000, paymentNote: null, billNumber: null, paymentDate: null },
    ] : []);
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    expect(result.current.feeRecords.map((record) => [record.year, record.amount, record.status.type])).toEqual([
      ["2026", 600000, "warning"], ["2025", 300000, "success"], ["2025", 200000, "success"], ["2024", 100000, "success"],
    ]);
    expect(result.current.feeRecords[1]).toMatchObject({ paidDate: "29/11/2026", content: "Đã thanh toán", note: "HD-01" });
    expect(result.current.feeRecords[2]).toMatchObject({ paidDate: null, content: "Nộp hội phí năm 2025", note: null });
    expect(detailApi).toHaveBeenCalledTimes(2);
    const signal = committeeApi.mock.calls[0][1];
    expect(statusApi).toHaveBeenCalledWith("BCH01", signal);
    expect(detailApi).toHaveBeenCalledWith("BCH01", 2024, signal);
    expect(detailApi).toHaveBeenCalledWith("BCH01", 2025, signal);
    expect(detailApi).not.toHaveBeenCalledWith("BCH01", 2026, expect.anything());
    expect(new Set(result.current.feeRecords.map((record) => record.id)).size).toBe(4);
  });

  test("chi tiết 404 giữ trạng thái đã đóng mà không bịa ngày/số hóa đơn", async () => {
    statusApi.mockResolvedValueOnce([{ year: 2026, amountOfMoney: 500000, isPaid: true }]);
    detailApi.mockRejectedValueOnce(new ApiStatusError("Không có chi tiết", 404));
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    expect(result.current.feeRecords[0]).toMatchObject({ year: "2026", amount: 500000, paidDate: null, note: null, status: { type: "success", label: "Hoàn thành" } });
  });

  test("năm rỗng/không phải số không phát sinh request chi tiết sai năm", async () => {
    statusApi.mockResolvedValueOnce([{ year: 0, amountOfMoney: 100, isPaid: true }, { year: Number.NaN, amountOfMoney: 100, isPaid: true }]);
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    expect(detailApi).not.toHaveBeenCalled();
    expect(result.current.feeRecords).toEqual([]);
  });

  test.each(["status", "detail"])("API %s lỗi 500 không được báo ready với lịch sử giả rỗng", async (step) => {
    if (step === "status") statusApi.mockRejectedValueOnce(new ApiStatusError("Lỗi trạng thái", 500));
    else {
      statusApi.mockResolvedValueOnce([{ year: 2026, amountOfMoney: 500000, isPaid: true }]);
      detailApi.mockRejectedValueOnce(new ApiStatusError("Lỗi chi tiết", 500));
    }
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.memberRequest.status).toBe("error"));
    expect(result.current.feeRecords).toEqual([]);
  });

  test.each([null, undefined])("status nullish %p là không có lịch sử, không làm crash", async (body) => {
    statusApi.mockResolvedValueOnce(body as unknown as PaymentYearStatus[]);
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    expect(result.current.feeRecords).toEqual([]);
  });

  test.each([{}, "<html>error</html>"])("status sai contract %p phải báo error thay vì giả là lịch sử rỗng", async (body) => {
    statusApi.mockResolvedValueOnce(body as unknown as PaymentYearStatus[]);
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.memberRequest.status).toBe("error"));
    expect(detailApi).not.toHaveBeenCalled();
  });

  test("đối tác tìm bằng mã thẻ phải dùng loginCode thật để lấy hội phí và chi tiết", async () => {
    partnerApi.mockRejectedValueOnce(new ApiStatusError("Không thấy mã", 404));
    partnerListApi.mockResolvedValueOnce([partner]);
    statusApi.mockImplementation(async (loginCode) => {
      if (loginCode !== "DT01") throw new ApiStatusError("Sai mã thành viên", 404);
      return [{ year: 2026, amountOfMoney: 500000, isPaid: true }];
    });
    const { result } = renderHistory({ variant: "partner", id: "the01" });
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    expect(result.current.memberRequest.id).toBe("the01");
    expect(statusApi).toHaveBeenCalledWith("DT01", expect.any(AbortSignal));
    expect(detailApi).toHaveBeenCalledWith("DT01", 2026, expect.any(AbortSignal));
    expect(partnerListApi).toHaveBeenCalledWith({ searchText: "the01", pageSize: 50, signal: expect.any(AbortSignal) });
  });

  test("đối tác lỗi 500 không được gọi danh sách để che giấu lỗi", async () => {
    partnerApi.mockRejectedValueOnce(new ApiStatusError("Lỗi hệ thống", 500));
    const { result } = renderHistory({ id: "DT01", variant: "partner" });
    await waitFor(() => expect(result.current.memberRequest.status).toBe("error"));
    expect(partnerListApi).not.toHaveBeenCalled();
  });

  test("retry sau lỗi tải mới đầy đủ và không giữ thông tin lỗi trước", async () => {
    statusApi.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.memberRequest.status).toBe("error"));
    const oldSignal = committeeApi.mock.calls[0][1];
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    expect(oldSignal?.aborted).toBe(true);
    expect(statusApi).toHaveBeenCalledTimes(2);
  });

  test.each(["success", "error"])("đổi ID khi đang tải thành viên: phản hồi %s cũ không đổi trang mới", async (outcome) => {
    const oldMember = deferred<typeof committee>();
    committeeApi.mockReturnValueOnce(oldMember.promise);
    const { result, rerender } = renderHistory();
    const signal = committeeApi.mock.calls[0][1];
    rerender({ id: "DN01", variant: "enterprise" });
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    await act(async () => {
      if (outcome === "success") oldMember.resolve(committee);
      else oldMember.reject(new Error("lỗi cũ"));
    });
    expect(signal?.aborted).toBe(true);
    expect(result.current.memberRequest).toMatchObject({ id: "DN01", status: "ready", member: { name: "Công ty Alta" } });
    expect(statusApi).toHaveBeenCalledTimes(1);
    expect(statusApi).toHaveBeenCalledWith("DN01", expect.any(AbortSignal));
  });

  test.each(["success", "error"])("đổi ID khi đang tải chi tiết: phản hồi %s cũ không thêm dòng sai người", async (outcome) => {
    const oldDetails = deferred<PaymentDetail[]>();
    statusApi.mockResolvedValueOnce([{ year: 2026, amountOfMoney: 500000, isPaid: true }]);
    detailApi.mockReturnValueOnce(oldDetails.promise);
    const { result, rerender } = renderHistory();
    await waitFor(() => expect(detailApi).toHaveBeenCalledTimes(1));
    rerender({ id: "DN01", variant: "enterprise" });
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    await act(async () => {
      if (outcome === "success") oldDetails.resolve([detail]);
      else oldDetails.reject(new Error("lỗi cũ"));
    });
    expect(result.current.memberRequest.id).toBe("DN01");
    expect(result.current.memberRequest.status).toBe("ready");
    expect(result.current.feeRecords).toEqual([]);
  });

  test("unmount trong lúc tải thông tin không được gọi tiếp API hội phí", async () => {
    const member = deferred<typeof committee>();
    committeeApi.mockReturnValueOnce(member.promise);
    const { unmount } = renderHistory();
    const signal = committeeApi.mock.calls[0][1];
    unmount();
    await act(async () => member.resolve(committee));
    expect(signal?.aborted).toBe(true);
    expect(statusApi).not.toHaveBeenCalled();
  });

  test("StrictMode hủy lượt cũ và vẫn tải được người đúng ở lượt đang hoạt động", async () => {
    const { result } = renderHook(() => useFeeHistory("BCH01", "committee"), { reactStrictMode: true });
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    expect(committeeApi.mock.calls[0][1]?.aborted).toBe(true);
    expect(result.current.memberRequest.member?.name).toBe("Nguyễn An");
  });

  test("đổi variant khi giữ nguyên ID vẫn tải đúng nhóm mới", async () => {
    committeeApi.mockResolvedValue({ ...committee, loginCode: "SAME" });
    enterpriseApi.mockResolvedValue({ ...enterprise, loginCode: "SAME" });
    const { result, rerender } = renderHistory({ id: "SAME" });
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    rerender({ id: "SAME", variant: "enterprise" });
    await waitFor(() => expect(result.current.memberRequest.member?.name).toBe("Công ty Alta"));
    expect(enterpriseApi).toHaveBeenCalledWith("SAME", expect.any(AbortSignal));
    expect(statusApi).toHaveBeenCalledTimes(2);
  });

  test("đổi ID khi trạng thái còn chờ không được tải chi tiết cho người cũ", async () => {
    const statuses = deferred<PaymentYearStatus[]>();
    statusApi.mockReturnValueOnce(statuses.promise);
    const { result, rerender } = renderHistory();
    await waitFor(() => expect(statusApi).toHaveBeenCalledTimes(1));
    rerender({ id: "DN01", variant: "enterprise" });
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    await act(async () => statuses.resolve([{ year: 2026, amountOfMoney: 500000, isPaid: true }]));
    expect(detailApi).not.toHaveBeenCalled();
    expect(result.current.memberRequest.id).toBe("DN01");
    expect(result.current.feeRecords).toEqual([]);
  });

  test.each(["success", "error"])("retry cùng ID khi đang chờ bỏ qua phản hồi %s của lượt cũ", async (outcome) => {
    const member = deferred<typeof committee>();
    committeeApi.mockReturnValueOnce(member.promise);
    const { result } = renderHistory();
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    await act(async () => {
      if (outcome === "success") member.resolve({ ...committee, fullName: "Dữ liệu cũ" });
      else member.reject(new Error("Lỗi của lượt trước"));
    });
    expect(result.current.memberRequest.status).toBe("ready");
    expect(result.current.memberRequest.member?.name).toBe("Nguyễn An");
    expect(statusApi).toHaveBeenCalledTimes(1);
  });

  test("các năm trả chi tiết sai thứ tự vẫn gắn đúng năm và chờ đủ dữ liệu", async () => {
    const olderYear = deferred<PaymentDetail[]>();
    const newerYear = deferred<PaymentDetail[]>();
    statusApi.mockResolvedValueOnce([
      { year: 2024, amountOfMoney: 100000, isPaid: true },
      { year: 2025, amountOfMoney: 200000, isPaid: true },
    ]);
    detailApi.mockImplementation((_id, year) => year === 2024 ? olderYear.promise : newerYear.promise);
    const { result } = renderHistory();
    await waitFor(() => expect(detailApi).toHaveBeenCalledTimes(2));
    await act(async () => newerYear.resolve([{ ...detail, year: 2025, paymentAmount: 200000 }]));
    expect(result.current.memberRequest.status).toBe("loading");
    await act(async () => olderYear.resolve([{ ...detail, year: 2024, paymentAmount: 100000 }]));
    expect(result.current.memberRequest.status).toBe("ready");
    expect(result.current.feeRecords.map((record) => [record.year, record.amount])).toEqual([["2025", 200000], ["2024", 100000]]);
  });

  test("hiển thị tên người nhận từ API chi tiết và fallback mặc định khi thiếu", async () => {
    statusApi.mockResolvedValueOnce([{ year: 2026, amountOfMoney: 500000, isPaid: true }]);
    detailApi.mockResolvedValueOnce([
      { ...detail, receivedBy: "Nguyễn Văn Tài", receivedByUserName: "HCA001" },
      { ...detail, receivedBy: null },
    ]);
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.memberRequest.status).toBe("ready"));
    expect(result.current.feeRecords[0].recipient).toBe("Nguyễn Văn Tài");
    expect(result.current.feeRecords[1].recipient).toBe("Hội tin học Tp.HCM");
  });
});
