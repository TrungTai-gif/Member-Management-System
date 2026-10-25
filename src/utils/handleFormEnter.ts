import type { KeyboardEvent } from "react";

export const handleFormEnter = (e: KeyboardEvent<HTMLFormElement>) => {
  if (e.key !== "Enter") return;

  const target = e.target;

  // Chỉ tự xử lý input.
  // Button, select, ul, li và component custom giữ hành vi riêng.
  if (!(target instanceof HTMLInputElement)) return;

  if (
    target.disabled ||
    target.readOnly ||
    ["hidden", "submit", "button", "checkbox", "radio", "reset"].includes(
      target.type
    )
  ) {
    return;
  }

  const form = e.currentTarget;

  const fields = Array.from(
    form.querySelectorAll<HTMLInputElement>(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="checkbox"]):not([type="radio"]):not([type="reset"]):not(:disabled):not([readonly])'
    )
  ).filter((field) => field.tabIndex >= 0);

  const index = fields.indexOf(target);

  if (index === -1) return;

  if (index < fields.length - 1) {
    e.preventDefault();
    fields[index + 1].focus();
  }

  // Nếu là input cuối cùng, không chặn Enter.
};
