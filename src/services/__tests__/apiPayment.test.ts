import { createPayment, getPaymentMobile, getPaymentStatus, getPayments, getUnpaidFeeYears } from "../apiPayment";
import { createMockResponse } from "../../utils/testHelpers";

const payment = { year: 2026, loginCode: "BCH01", paymentAmount: 2000000, paymentDate: "2026-11-28", paymentNote: "Đóng hội phí" };
const originalFetch = global.fetch;
beforeEach(() => { global.fetch = jest.fn().mockRejectedValue(new Error("Unexpected fetch")); });
afterEach(() => { global.fetch = originalFetch; jest.restoreAllMocks(); });

const reads = [
  { name: "summary", call: (signal?: AbortSignal) => getPayments(signal), path: "/api/Payment", body: [{ loginCode: "BCH01", fullName: "Nguyễn An", email: "an@example.test", phoneNumber: "0903123456", haveToPay: 2000000 }] },
  { name: "unpaid years", call: (signal?: AbortSignal) => getUnpaidFeeYears("BCH/01", signal), path: "/api/Payment/yearnotpay/BCH%2F01?advanceYearsCount=3", body: [{ year: 2026, amountMoney: 2000000, userUpdate: "admin", updatedDate: "2026-01-01", payments: null }] },
  { name: "status", call: (signal?: AbortSignal) => getPaymentStatus("BCH/01", signal), path: "/api/Payment/paystatus/BCH%2F01", body: [{ year: 2026, amountOfMoney: 2000000, isPaid: false }] },
];

describe.each(reads)("Payment $name", ({ call, path, body }) => {
  test("giữ nguyên dữ liệu và gọi đúng endpoint", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body }));
    global.fetch = fetchMock;
    await expect(call()).resolves.toEqual(body);
    expect(fetchMock).toHaveBeenCalledWith(path, expect.objectContaining({ method: "GET" }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("không có dữ liệu trả []", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));
    await expect(call()).resolves.toEqual([]);
  });

  test("HTTP 500 không được chuyển thành thành công", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 500 }));
    await expect(call()).rejects.toMatchObject({ status: 500 });
  });

  test("lỗi network được trả về nơi gọi", async () => {
    const error = new TypeError("Failed to fetch");
    global.fetch = jest.fn().mockRejectedValue(error);
    await expect(call()).rejects.toBe(error);
  });

  test("signal hủy trước khi gọi không phát request", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(call(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

test("mobile gọi đúng mã/năm và giữ nguyên ngày, số tiền, ghi chú", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: [payment] }));
  global.fetch = fetchMock;
  await expect(getPaymentMobile("BCH/01", 2026)).resolves.toEqual([{ ...payment, billNumber: null }]);
  expect(fetchMock.mock.calls[0][0]).toBe("/api/Payment/mobile/BCH%2F01/2026");
});

test("mobile hỗ trợ response một object và alias amountMoney/note của dữ liệu cũ", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: { year: "2025", amountMoney: "1500000", note: "Phiếu thu", billNumber: "PT001" } }));
  await expect(getPaymentMobile("BCH01", 2026)).resolves.toEqual([{
    year: 2025, loginCode: "BCH01", paymentAmount: 1500000,
    paymentDate: null, paymentNote: "Phiếu thu", billNumber: "PT001",
  }]);
});

test("mobile không thay giá trị 0 và ghi chú trống bằng field dự phòng", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: { ...payment, paymentAmount: 0, amountMoney: 900000, paymentNote: "", note: "Cũ" } }));
  await expect(getPaymentMobile("BCH01", 2026)).resolves.toEqual([{ ...payment, paymentAmount: 0, paymentNote: "", billNumber: null }]);
});

test.each([null, []])("mobile không có lịch sử %j trả []", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getPaymentMobile("BCH01", 2026)).resolves.toEqual([]);
});

test("mobile bỏ phần tử sai dạng, không tạo giao dịch 0 đồng từ mảng lồng", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [null, "invalid", [], payment] }));
  await expect(getPaymentMobile("BCH01", 2026)).resolves.toEqual([{ ...payment, billNumber: null }]);
});

test("mobile 404 giữ nguyên lỗi để hook quyết định trạng thái không tìm thấy", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 404 }));
  await expect(getPaymentMobile("MISSING", 2026)).rejects.toMatchObject({ status: 404 });
});

test("mobile hủy request không trả dữ liệu lịch sử giả", async () => {
  const controller = new AbortController();
  controller.abort();
  await expect(getPaymentMobile("BCH01", 2026, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect(global.fetch).not.toHaveBeenCalled();
});

test("POST gửi các field Payment đúng contract, giữ nguyên ngày và số tiền", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
  global.fetch = fetchMock;
  await createPayment(payment);
  expect(fetchMock.mock.calls[0][0]).toBe("/api/Payment");
  expect(fetchMock.mock.calls[0][1].method).toBe("POST");
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(payment);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("mobile giữ nguyên receivedBy và receivedByUserName khi backend trả về", async () => {
  global.fetch = jest.fn().mockResolvedValue(
    createMockResponse({
      body: [{ ...payment, receivedBy: "Nguyễn Văn Tài", receivedByUserName: "HCA001" }],
    }),
  );
  await expect(getPaymentMobile("BCH01", 2026)).resolves.toEqual([
    {
      ...payment,
      billNumber: null,
      receivedBy: "Nguyễn Văn Tài",
      receivedByUserName: "HCA001",
    },
  ]);
});

test("POST lỗi validation giữ status/lý do để form báo lỗi", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 400, body: { detail: "Năm không hợp lệ" } }));
  await expect(createPayment(payment)).rejects.toMatchObject({ status: 400, message: expect.stringContaining("Năm không hợp lệ") });
});
