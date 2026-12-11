import { toast } from "../utils/toast";
import { handleApiError, withSignal } from "./apiHelper";
import { MemberFeeService, PaymentService } from "./generated";

export const getMemberFee = async (
  memberCode?: string,
  pageNumber = 1,
  pageSize = 6,
  signal?: AbortSignal,
) => {
  // Lấy lịch sử hội phí của hội viên qua PaymentService tự sinh
  try {
    const promise = PaymentService.getApiPayment();
    const data = await withSignal(promise, signal);
    const list = Array.isArray(data) ? data : [];
    const code = memberCode?.trim().toLowerCase();
    const filtered = (
      code && code !== "all"
        ? list.filter((p: any) => p.loginCode?.toLowerCase() === code)
        : list
    ).filter((p: any) => p.year != null && !isNaN(Number(p.year)));
    const start = (pageNumber - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  } catch (error) {
    return handleApiError(error, "Lấy thông tin hội phí thất bại");
  }
};

export const postMemberFee = async (
  memberCode: string,
  amountMoney: number,
  payingFeeDate: string,
  payingContent: string | null,
) => {
  // Thêm mới hội phí qua MemberFeeService
  try {
    const data = await MemberFeeService.postApiMemberFee({
      memberCode,
      amountMoney,
      payingFeeDate,
      payingContent: payingContent ?? undefined,
    } as any);
    return data;
  } catch (error) {
    toast.error("Thêm hội phí thất bại");
    return handleApiError(error, "Thêm hội phí thất bại");
  }
};

export const putMemberFee = async (
  id: number,
  memberCode: string,
  amountMoney: number,
  payingFeeDate: string,
  payingContent: string | null,
) => {
  // Chỉnh sửa phí theo ID qua MemberFeeService
  try {
    const data = await MemberFeeService.putApiMemberFee(id, {
      memberCode,
      amountMoney,
      payingFeeDate,
      payingContent: payingContent ?? undefined,
    } as any);
    return data;
  } catch (error) {
    toast.error("Chỉnh sửa phí thất bại");
    return handleApiError(error, "Chỉnh sửa phí thất bại");
  }
};

export const deleteMemberFee = async (id: number) => {
  // Xóa bản ghi phí theo ID qua MemberFeeService
  try {
    const result = await MemberFeeService.deleteApiMemberFee(id);
    if ((result as unknown) === false || String(result) === "false") {
      throw new Error(`Xóa hội phí ${id} thất bại`);
    }
    return result;
  } catch (error) {
    toast.error("Xóa phí thất bại");
    return handleApiError(error, "Xóa phí thất bại");
  }
};
