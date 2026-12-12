import { useCallback, useRef, useState } from "react";
import { checkPaymentBeforeDelete } from "../services/apiPayment";

/** Kiểm tra công nợ / lịch sử hội phí trước khi mở ConfirmModal xóa thành viên hoặc đối tác. */
export const useMemberDeleteConfirm = () => {
  const [deleteCode, setDeleteCode] = useState<string | null>(null);
  const [deleteWarning, setDeleteWarning] = useState<string | null>(null);
  const [checkingDelete, setCheckingDelete] = useState(false);
  const requestSeqRef = useRef(0);

  const openDeleteConfirm = useCallback(async (loginCode: string) => {
    const reqId = ++requestSeqRef.current;
    setCheckingDelete(true);
    let warning: string | null = null;
    try {
      const check = await checkPaymentBeforeDelete(loginCode);
      if (check?.hasDebtOrHistory && check.warningMessage) {
        warning = check.warningMessage;
      }
    } catch {
      // Vẫn cho phép mở hộp thoại xác nhận nếu endpoint kiểm tra tạm thời lỗi.
    } finally {
      if (requestSeqRef.current === reqId) {
        setDeleteWarning(warning);
        setDeleteCode(loginCode);
        setCheckingDelete(false);
      }
    }
  }, []);

  const closeDeleteConfirm = useCallback(() => {
    requestSeqRef.current += 1;
    setDeleteCode(null);
    setDeleteWarning(null);
    setCheckingDelete(false);
  }, []);

  return {
    deleteCode,
    deleteWarning,
    checkingDelete,
    openDeleteConfirm,
    closeDeleteConfirm,
  };
};

