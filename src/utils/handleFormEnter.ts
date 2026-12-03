import type { KeyboardEvent } from "react";

type FormKeyDownOptions = {
  /** Trả về false nếu trường không hợp lệ (và tự hiện lỗi). */
  validateField?: (name: string, input: HTMLInputElement) => boolean;
};

const NON_TEXT_TYPES = [
  "hidden",
  "submit",
  "button",
  "reset",
  "checkbox",
  "radio",
  "file",
  "image",
];

// Ô có phím ↑/↓ dùng để tăng giảm giá trị nên không dùng để chuyển trường
const NATIVE_ARROW_TYPES = [
  "number",
  "date",
  "time",
  "datetime-local",
  "month",
  "week",
  "range",
];

// Các phần tử được coi là "trường" khi chuyển bằng ↑/↓/Enter
const FIELD_SELECTOR = [
  'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"])',
  "button[data-select-trigger]",
].join(",");

const isTextInput = (el: EventTarget): el is HTMLInputElement =>
  el instanceof HTMLInputElement && !NON_TEXT_TYPES.includes(el.type);

const isNavigable = (el: HTMLElement) => {
  if (el.tabIndex < 0 || el.matches(":disabled")) return false;
  // Option bên trong dropdown do Select tự xử lý
  if (el.closest("[data-select-dropdown]")) return false;
  // Select / Radio ở chế độ readOnly
  if (el.closest('[aria-disabled="true"], [aria-readonly="true"]'))
    return false;
  if (isTextInput(el) && el.readOnly) return false;
  return el.getClientRects().length > 0; // bỏ phần tử đang ẩn
};

/** Gom radio/checkbox cùng name thành 1 "điểm dừng". */
const getFieldStops = (form: HTMLFormElement) => {
  const stops: HTMLElement[][] = [];
  const groupIndex = new Map<string, number>();
  form.querySelectorAll<HTMLElement>(FIELD_SELECTOR).forEach((el) => {
    if (!isNavigable(el)) return;
    const groupKey =
      el instanceof HTMLInputElement &&
      (el.type === "radio" || el.type === "checkbox") &&
      el.name
        ? `${el.type}:${el.name}`
        : null;
    if (groupKey) {
      const existing = groupIndex.get(groupKey);
      if (existing !== undefined) {
        stops[existing].push(el);
        return;
      }
      groupIndex.set(groupKey, stops.length);
    }
    stops.push([el]);
  });
  return stops;
};

const findStop = (form: HTMLFormElement, target: HTMLElement) => {
  const stops = getFieldStops(form);
  const index = stops.findIndex((stop) => stop.includes(target));
  return { stops, index };
};

// Với nhóm radio: focus vào lựa chọn đang chọn, nếu chưa có thì lựa chọn đầu
const focusStop = (stop: HTMLElement[]) => {
  const checked = stop.find(
    (el) => el instanceof HTMLInputElement && el.checked,
  );
  (checked ?? stop[0]).focus();
};

const getCheckboxGroup = (input: HTMLInputElement) => {
  const container = input.closest('[role="group"], fieldset');
  if (container) {
    return Array.from(
      container.querySelectorAll<HTMLInputElement>(
        'input[type="checkbox"]:not(:disabled)',
      ),
    );
  }
  if (input.name && input.form) {
    return Array.from(
      input.form.querySelectorAll<HTMLInputElement>(
        'input[type="checkbox"]:not(:disabled)',
      ),
    ).filter((el) => el.name === input.name);
  }
  return [input];
};

export const createFormKeyDown =
  ({ validateField }: FormKeyDownOptions = {}) =>
  (e: KeyboardEvent<HTMLFormElement>) => {
    // Component con (vd: Select) đã xử lý, đang gõ IME, hoặc có phím bổ trợ
    if (
      e.defaultPrevented ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.nativeEvent.isComposing
    ) {
      return;
    }
    const form = e.currentTarget;
    const target = e.target as HTMLElement;
    // Checkbox ←/→: chỉ di chuyển focus, KHÔNG bật/tắt
    if (
      (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
      target instanceof HTMLInputElement &&
      target.type === "checkbox"
    ) {
      e.preventDefault();
      const group = getCheckboxGroup(target);
      const step = e.key === "ArrowRight" ? 1 : -1;
      const i = group.indexOf(target);
      group[(i + step + group.length) % group.length]?.focus();
      return;
    }
    // Radio ←/→: giữ hành vi mặc định của trình duyệt
    // ↑/↓ trên Input / Radio / Checkbox / Select đóng: trường trước / tiếp theo
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (
        target instanceof HTMLInputElement &&
        NATIVE_ARROW_TYPES.includes(target.type)
      ) {
        return;
      }
      const { stops, index } = findStop(form, target);
      if (index === -1) return;
      e.preventDefault();
      const next = stops[index + (e.key === "ArrowDown" ? 1 : -1)];
      if (next) focusStop(next);
      return;
    }
    // Enter trên Input: kiểm tra bắt buộc, hợp lệ thì sang trường tiếp theo
    if (e.key === "Enter" && isTextInput(target)) {
      if (target.disabled) return;
      if (target.readOnly) {
        e.preventDefault(); // không để Enter trên ô chỉ đọc gửi form
        return;
      }
      const isValid = validateField ? validateField(target.name, target) : true;
      if (!isValid) {
        e.preventDefault(); // giữ focus tại trường
        target.focus();
        return;
      }

      const { stops, index } = findStop(form, target);
      const next = index === -1 ? undefined : stops[index + 1];

      if (next) {
        // Chặn mặc định để Enter không "click" luôn vào Select kế tiếp
        e.preventDefault();
        focusStop(next);
      }
      // Trường cuối: không chặn để form tự submit (LoginScreen dựa vào điều này)
    }
  };

//Login
export const handleFormEnter = (e: KeyboardEvent<HTMLFormElement>) => {
  if (e.key !== "Enter") return;
  // Đang gõ bằng bộ gõ hoặc component con đã xử lý
  if (e.defaultPrevented || e.nativeEvent.isComposing) return;
  const target = e.target;
  if (!(target instanceof HTMLInputElement)) return;
  // Bỏ qua các input không cần chuyển focus
  if (
    target.disabled ||
    target.readOnly ||
    target.type === "hidden" ||
    target.type === "submit" ||
    target.type === "button" ||
    target.type === "checkbox"
  ) {
    return;
  }
  const form = e.currentTarget;
  const fields = Array.from(
    form.querySelectorAll<HTMLInputElement>(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="checkbox"]):not([disabled]):not([readonly])',
    ),
  ).filter(
    (field) => field.tabIndex !== -1 && field.getClientRects().length > 0,
  );
  const index = fields.indexOf(target);
  if (index === -1) return;
  // Còn ô tiếp theo thì chuyển focus
  if (index < fields.length - 1) {
    e.preventDefault();
    fields[index + 1].focus();
  }
  // Nếu là ô cuối cùng thì không chặn Enter.
  // Trình duyệt sẽ tự gửi form.
};
