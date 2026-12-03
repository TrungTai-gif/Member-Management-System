export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  title?: string;
  message: string;
  type: ToastType;
  duration?: number;
}

type ToastListener = (toast: ToastItem) => void;

// Danh sách listener đăng ký theo mô hình Pub-Sub
const listeners = new Set<ToastListener>();

const TOAST_DEFAULTS: Record<ToastType, { title: string; duration: number }> = {
  success: { title: "Thành công", duration: 3000 },
  error: { title: "Thất bại", duration: 3500 },
  warning: { title: "Cảnh báo", duration: 3000 },
  info: { title: "Thông tin", duration: 3000 },
};

let sequence = 0;

const createId = () =>
  `${Date.now()}_${Math.random().toString(36).substring(2, 7)}_${(sequence++).toString(36)}`;

const toMessage = (message: unknown): string => {
  if (typeof message === "string") return message;
  if (message === null || message === undefined) return "";
  if (message instanceof Error) return message.message;
  return String(message);
};

const isValidDuration = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const createToast =
  (type: ToastType) =>
  (message: string, titleOrDuration?: string | number, duration?: number) => {
    let title = TOAST_DEFAULTS[type].title;
    let dur = TOAST_DEFAULTS[type].duration;
    if (typeof titleOrDuration === "number") {
      if (isValidDuration(titleOrDuration)) dur = titleOrDuration;
    } else {
      if (typeof titleOrDuration === "string" && titleOrDuration.trim()) {
        title = titleOrDuration;
      }
      if (isValidDuration(duration)) dur = duration;
    }
    emit({
      id: createId(),
      title,
      message: toMessage(message),
      type,
      duration: dur,
    });
  };

export const toast = {
  success: createToast("success"),
  error: createToast("error"),
  warning: createToast("warning"),
  info: createToast("info"),
};

const emit = (item: ToastItem) => {
  Array.from(listeners).forEach((listener) => {
    try {
      listener(item);
    } catch (error) {
      console.error("Toast listener error:", error);
    }
  });
};

export const subscribeToast = (listener: ToastListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
