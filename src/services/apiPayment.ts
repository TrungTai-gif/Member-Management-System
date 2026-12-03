import type {
  PaymentDetail,
  PaymentRequest,
  PaymentSummary,
  PaymentYearStatus,
  UnpaidFeeYear,
} from "../types/typesMembershipFee";
import { handleApiError, withSignal } from "./apiHelper";
import { PaymentService } from "./generated";

export const getPayments = async (
  signal?: AbortSignal,
): Promise<PaymentSummary[]> => {
  // Lấy danh sách tình trạng đóng hội phí qua PaymentService
  try {
    const promise = PaymentService.getApiPayment();
    return await withSignal(promise, signal);
  } catch (error) {
    return handleApiError(error, "Lấy danh sách hội phí thất bại.");
  }
};

export const getUnpaidFeeYears = async (
  loginCode: string,
  signal?: AbortSignal,
): Promise<UnpaidFeeYear[]> => {
  // Lấy danh sách năm chưa đóng phí của thành viên qua PaymentService
  try {
    const promise = PaymentService.getApiPaymentYearnotpay(loginCode);
    return await withSignal(promise, signal);
  } catch (error) {
    return handleApiError(error, "Lấy danh sách năm chưa đóng phí thất bại.");
  }
};

export const getPaymentStatus = async (
  loginCode: string,
  signal?: AbortSignal,
): Promise<PaymentYearStatus[]> => {
  // Lấy trạng thái đóng hội phí theo từng năm của thành viên qua PaymentService
  try {
    const promise = PaymentService.getApiPaymentPaystatus(loginCode);
    return await withSignal(promise, signal);
  } catch (error) {
    return handleApiError(error, "Lấy trạng thái đóng hội phí thất bại.");
  }
};

type RawPaymentDetail = {
  year?: number | string;
  loginCode?: string | null;
  paymentAmount?: number | string | null;
  amountMoney?: number | string | null;
  paymentDate?: string | null;
  paymentNote?: string | null;
  note?: string | null;
  billNumber?: string | null;
};

const normalizePaymentDetail = (
  item: RawPaymentDetail,
  fallbackLoginCode: string,
  fallbackYear: number,
): PaymentDetail => ({
  year: Number(item.year) || fallbackYear,
  loginCode: item.loginCode ?? fallbackLoginCode,
  paymentAmount: Number(item.paymentAmount ?? item.amountMoney) || 0,
  paymentDate: item.paymentDate ?? null,
  paymentNote: item.paymentNote ?? item.note ?? null,
  billNumber: item.billNumber ?? null,
});

export const getPaymentMobile = async (
  loginCode: string,
  year: number,
  signal?: AbortSignal,
): Promise<PaymentDetail[]> => {
  // Tra cứu chi tiết thanh toán theo mã hội viên và năm qua PaymentService
  try {
    const promise = PaymentService.getApiPaymentMobile(loginCode, year);
    const data = await withSignal(promise, signal);
    if (!data) return [];
    const items = Array.isArray(data) ? data : [data];
    return items
      .filter((item): item is RawPaymentDetail => Boolean(item && typeof item === "object" && !Array.isArray(item)))
      .map((item) => normalizePaymentDetail(item, loginCode, year));
  } catch (error) {
    return handleApiError(error, "Lấy thông tin thanh toán thất bại.");
  }
};

export const createPayment = async (payment: PaymentRequest): Promise<void> => {
  // Gửi thông tin thanh toán hội phí qua PaymentService
  try {
    await PaymentService.postApiPayment(payment as any);
  } catch (error) {
    return handleApiError(error, "Thêm thanh toán hội phí thất bại.");
  }
};
