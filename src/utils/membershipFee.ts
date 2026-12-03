import type { MembershipFeeStatus } from "../types/typesMembershipFee";

export const membershipFeeStatusLabels: Record<MembershipFeeStatus, string> = {
  pending: "Chưa hoàn thành",
  completed: "Đã hoàn thành",
};

// Dữ liệu thiếu hoặc không phải số hữu hạn được hiển thị là 0; -0 cũng về 0.
export const formatMembershipFeeAmount = (amount: number): string => {
  const value = Number(amount);
  return (Number.isFinite(value) ? value || 0 : 0).toLocaleString("vi-VN");
};
