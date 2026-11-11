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

export const toast = {
  success: (message: string, titleOrDuration?: string | number, duration?: number) => {
    let title = "Thành công";
    let dur = 3000;
    if (typeof titleOrDuration === "number") {
      dur = titleOrDuration;
    } else if (typeof titleOrDuration === "string") {
      title = titleOrDuration;
      if (typeof duration === "number") dur = duration;
    }
    emit({
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title,
      message,
      type: "success",
      duration: dur,
    });
  },
  error: (message: string, titleOrDuration?: string | number, duration?: number) => {
    let title = "Thất bại";
    let dur = 3500;
    if (typeof titleOrDuration === "number") {
      dur = titleOrDuration;
    } else if (typeof titleOrDuration === "string") {
      title = titleOrDuration;
      if (typeof duration === "number") dur = duration;
    }
    emit({
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title,
      message,
      type: "error",
      duration: dur,
    });
  },
  warning: (message: string, titleOrDuration?: string | number, duration?: number) => {
    let title = "Cảnh báo";
    let dur = 3000;
    if (typeof titleOrDuration === "number") {
      dur = titleOrDuration;
    } else if (typeof titleOrDuration === "string") {
      title = titleOrDuration;
      if (typeof duration === "number") dur = duration;
    }
    emit({
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title,
      message,
      type: "warning",
      duration: dur,
    });
  },
  info: (message: string, titleOrDuration?: string | number, duration?: number) => {
    let title = "Thông tin";
    let dur = 3000;
    if (typeof titleOrDuration === "number") {
      dur = titleOrDuration;
    } else if (typeof titleOrDuration === "string") {
      title = titleOrDuration;
      if (typeof duration === "number") dur = duration;
    }
    emit({
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title,
      message,
      type: "info",
      duration: dur,
    });
  },
};

const emit = (item: ToastItem) => {
  listeners.forEach((listener) => listener(item));
};

export const subscribeToast = (listener: ToastListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
