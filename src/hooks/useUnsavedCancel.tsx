import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import ConfirmModal from "../components/ConfirmModal/ConfirmModal";

export const UNSAVED_CANCEL_MESSAGE =
  "Thông tin bạn vừa nhập chưa được lưu. Bạn có chắc chắn muốn hủy bỏ không?";

type UseUnsavedCancelOptions = {
  isDirty: boolean;
  onConfirmCancel: () => void;
  message?: string;
  portal?: boolean;
};

// Tuần tự hóa giá trị form (kể cả File) để so sánh thay đổi.
export const toFormSnapshot = (value: unknown): string =>
  JSON.stringify(value, (_key, currentValue) =>
    typeof File !== "undefined" && currentValue instanceof File
      ? `__file__:${currentValue.name}:${currentValue.size}:${currentValue.lastModified}`
      : currentValue,
  );

/**
 * Hiển thị ConfirmModal cảnh báo mất dữ liệu nếu người dùng bấm Hủy khi form đã có thay đổi.
 * Khi form chưa thay đổi gì, thoát ngay mà không làm phiền người dùng.
 */
export const useUnsavedCancel = ({
  isDirty,
  onConfirmCancel,
  message = UNSAVED_CANCEL_MESSAGE,
  portal = true,
}: UseUnsavedCancelOptions) => {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const requestCancel = useCallback(() => {
    if (!isDirty) {
      onConfirmCancel();
      return;
    }
    setConfirmOpen(true);
  }, [isDirty, onConfirmCancel]);

  const modalNode = (
    <ConfirmModal
      open={confirmOpen}
      message={message}
      type="warning"
      onCancel={() => setConfirmOpen(false)}
      onConfirm={() => {
        setConfirmOpen(false);
        onConfirmCancel();
      }}
    />
  );

  const cancelModal =
    confirmOpen && portal && typeof document !== "undefined"
      ? createPortal(modalNode, document.body)
      : modalNode;

  return { requestCancel, cancelModal };
};

