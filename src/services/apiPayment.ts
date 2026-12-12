import type {
  PaymentDetail,
  PaymentRequest,
  PaymentSummary,
  PaymentYearStatus,
  UnpaidFeeYear,
} from "../types/typesMembershipFee";
import { handleApiError, withSignal } from "./apiHelper";
import {
  MemberFeeService,
  PaymentService,
  type AdvancePaymentRequest,
  type CreateVietQrRequest,
  type DueMemberFeeSummary,
  type FeeDeleteCheckResult,
  type FeeReminderRunReport,
  type MembershipFeeReminderLog,
  type PaymentHistoryPagedResult,
  type PaymentStatusCountResult,
  type PaymentStatusPagedResult,
  type SingleFeeReminderResult,
  type UpdatePaymentRequest,
  type VietQrPaymentResponse,
  type VietQrStatusResponse,
} from "./generated";

export const getPayments = async (
  signal?: AbortSignal,
): Promise<PaymentSummary[]> => {
  // Lấy danh sách tình trạng đóng hội phí qua PaymentService
  try {
    const promise = PaymentService.getApiPayment();
    const list = await withSignal(promise, signal);
    return (list ?? []).map((item) => ({
      loginCode: item.loginCode ?? "",
      fullName: item.fullName ?? "",
      email: item.email ?? "",
      phoneNumber: item.phoneNumber ?? "",
      haveToPay: Number(item.haveToPay ?? 0),
      ...(item.memberType !== undefined ? { memberType: item.memberType } : {}),
      ...(item.memberTierName !== undefined ? { memberTierName: item.memberTierName } : {}),
      ...(item.advancePaidAmount !== undefined ? { advancePaidAmount: item.advancePaidAmount } : {}),
      ...(item.lastPaymentDate !== undefined ? { lastPaymentDate: item.lastPaymentDate } : {}),
      ...(item.isAffiliate !== undefined ? { isAffiliate: Boolean(item.isAffiliate) } : {}),
      ...(item.requiresRejoin !== undefined ? { requiresRejoin: Boolean(item.requiresRejoin) } : {}),
      ...(Array.isArray(item.unpaidYears) ? { unpaidYears: item.unpaidYears } : {}),
      ...(Array.isArray(item.advancePaidYears) ? { advancePaidYears: item.advancePaidYears } : {}),
    }));
  } catch (error) {
    return handleApiError(error, "Lấy danh sách hội phí thất bại.");
  }
};

export const getUnpaidFeeYears = async (
  loginCode: string,
  signal?: AbortSignal,
  advanceYearsCount = 3,
): Promise<UnpaidFeeYear[]> => {
  // Lấy danh sách năm chưa đóng phí của thành viên qua PaymentService
  try {
    const promise = PaymentService.getApiPaymentYearnotpay(
      loginCode,
      advanceYearsCount,
    );
    const list = await withSignal(promise, signal);
    return (list ?? []).map((item: any) => ({
      ...item,
      year: Number(item.year ?? 0),
      amountMoney: Number(item.amountMoney ?? 0),
      userUpdate: item.userUpdate ?? "",
      updatedDate: item.updatedDate ?? "",
      payments: item.payments ?? null,
    }));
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
    const list = await withSignal(promise, signal);
    return (list ?? []).map((item) => ({
      year: Number(item.year ?? 0),
      amountOfMoney: Number(item.amountOfMoney ?? 0),
      isPaid: Boolean(item.isPaid),
      ...(item.paidAmount !== undefined ? { paidAmount: Number(item.paidAmount) } : {}),
      ...(item.remainingAmount !== undefined ? { remainingAmount: Number(item.remainingAmount) } : {}),
      ...(item.isAdvance !== undefined ? { isAdvance: Boolean(item.isAdvance) } : {}),
      ...(item.isFirstYear !== undefined ? { isFirstYear: Boolean(item.isFirstYear) } : {}),
      ...(item.includesJoiningFee !== undefined
        ? { includesJoiningFee: Boolean(item.includesJoiningFee) }
        : {}),
    }));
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
  receivedBy?: string | null;
  receivedByUserName?: string | null;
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
  ...(item.receivedBy !== undefined ? { receivedBy: item.receivedBy } : {}),
  ...(item.receivedByUserName !== undefined
    ? { receivedByUserName: item.receivedByUserName }
    : {}),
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
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object" && !Array.isArray(item)))
      .map((item) => normalizePaymentDetail(item as RawPaymentDetail, loginCode, year));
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

export const createAdvancePayments = async (
  payload: AdvancePaymentRequest,
): Promise<void> => {
  try {
    await PaymentService.postApiPaymentAdvance(payload);
  } catch (error) {
    return handleApiError(error, "Ghi nhận đóng trước hội phí thất bại.");
  }
};

export const createVietQrPayment = async (
  payload: CreateVietQrRequest,
  signal?: AbortSignal,
): Promise<VietQrPaymentResponse> => {
  try {
    return await withSignal(
      PaymentService.postApiPaymentVietqr(payload),
      signal,
    );
  } catch (error) {
    return handleApiError(error, "Không thể tạo mã QR thanh toán.");
  }
};

export const getVietQrStatus = async (
  orderCode: string,
  signal?: AbortSignal,
): Promise<VietQrStatusResponse> => {
  try {
    return await withSignal(
      PaymentService.getApiPaymentVietqrStatus(orderCode),
      signal,
    );
  } catch (error) {
    return handleApiError(error, "Không thể kiểm tra trạng thái thanh toán VietQR.");
  }
};

export const getPaymentsPaged = async (
  params: {
    memberType?: string;
    memberTierId?: number;
    year?: number;
    status?: string;
    fromDate?: string;
    toDate?: string;
    searchText?: string;
    pageNumber?: number;
    pageSize?: number;
    activeStatus?: string;
  } = {},
  signal?: AbortSignal,
): Promise<PaymentStatusPagedResult> => {
  try {
    return await withSignal(
      PaymentService.getApiPaymentPaged(
        params.memberType || "All",
        params.memberTierId,
        params.year,
        params.status || "all",
        params.fromDate,
        params.toDate,
        params.searchText?.trim() || undefined,
        params.pageNumber ?? 1,
        params.pageSize ?? 20,
        params.activeStatus || "Active",
      ),
      signal,
    );
  } catch (error) {
    return handleApiError(error, "Lấy danh sách hội phí phân trang thất bại.");
  }
};

export const getPaymentsPagedCount = async (
  params: {
    memberType?: string;
    memberTierId?: number;
    year?: number;
    status?: string;
    fromDate?: string;
    toDate?: string;
    searchText?: string;
    activeStatus?: string;
  } = {},
  signal?: AbortSignal,
): Promise<PaymentStatusCountResult> => {
  try {
    return await withSignal(
      PaymentService.getApiPaymentPagedCount(
        params.memberType || "All",
        params.memberTierId,
        params.year,
        params.status || "all",
        params.fromDate,
        params.toDate,
        params.searchText?.trim() || undefined,
        params.activeStatus || "Active",
      ),
      signal,
    );
  } catch (error) {
    return handleApiError(error, "Lấy tổng số hội phí phân trang thất bại.");
  }
};

export const getPaymentHistory = async (
  params: {
    loginCode?: string;
    year?: number;
    fromDate?: string;
    toDate?: string;
    memberType?: string;
    searchText?: string;
    pageNumber?: number;
    pageSize?: number;
  } = {},
  signal?: AbortSignal,
): Promise<PaymentHistoryPagedResult> => {
  try {
    return await withSignal(
      PaymentService.getApiPaymentHistory(
        params.loginCode,
        params.memberType,
        params.year,
        params.fromDate,
        params.toDate,
        params.searchText?.trim() || undefined,
        params.pageNumber ?? 1,
        params.pageSize ?? 20,
      ),
      signal,
    );
  } catch (error) {
    return handleApiError(error, "Không thể tải lịch sử đóng hội phí.");
  }
};

export const checkPaymentBeforeDelete = async (
  loginCode: string,
  signal?: AbortSignal,
): Promise<FeeDeleteCheckResult> => {
  try {
    return await withSignal(
      PaymentService.getApiPaymentDeleteCheck(loginCode),
      signal,
    );
  } catch (error) {
    return handleApiError(error, "Không thể kiểm tra công nợ trước khi xóa.");
  }
};

export const updatePayment = async (
  id: number,
  payload: UpdatePaymentRequest,
): Promise<void> => {
  try {
    await PaymentService.putApiPayment(id, payload);
  } catch (error) {
    return handleApiError(error, "Cập nhật giao dịch hội phí thất bại.");
  }
};

export const getDueMembers = async (
  signal?: AbortSignal,
): Promise<DueMemberFeeSummary[]> => {
  try {
    const data = await withSignal(MemberFeeService.getApiMemberFeeDueMembers(), signal);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return handleApiError(error, "Không thể tải danh sách hội viên tới hạn.");
  }
};

export const sendFeeReminders = async (
  ignoreCooldown = false,
): Promise<FeeReminderRunReport> => {
  try {
    return await MemberFeeService.postApiMemberFeeSendReminders(ignoreCooldown);
  } catch (error) {
    return handleApiError(error, "Gửi email nhắc hội phí thất bại.");
  }
};

export const sendSingleFeeReminder = async (
  loginCode: string,
): Promise<SingleFeeReminderResult> => {
  try {
    return await MemberFeeService.postApiMemberFeeSendReminder(loginCode);
  } catch (error) {
    return handleApiError(error, "Gửi email nhắc hội phí thất bại.");
  }
};

export const getFeeReminderLogs = async (
  pageNumber = 1,
  pageSize = 50,
  signal?: AbortSignal,
): Promise<MembershipFeeReminderLog[]> => {
  try {
    const data = await withSignal(
      MemberFeeService.getApiMemberFeeReminderLogs(pageNumber, pageSize),
      signal,
    );
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return handleApiError(error, "Không thể tải lịch sử gửi nhắc hội phí.");
  }
};
