/** Cuộn mượt lên đầu trang khi chuyển bước hoặc nộp hồ sơ thành công. */
export const scrollToPageTop = (): void => {
  if (typeof window === "undefined") return;
  if (typeof window.scrollTo === "function") {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.documentElement.scrollTop = 0;
};

/** Cuộn tới trường đầu tiên bị lỗi validate hoặc thông báo lỗi đang hiển thị. */
export const scrollToFirstError = (): void => {
  if (typeof window === "undefined") return;
  window.setTimeout(() => {
    const scope = document.querySelector("main") ?? document;
    const invalidEl =
      scope.querySelector('[aria-invalid="true"]') ??
      scope.querySelector('[role="alert"]');
    if (invalidEl && typeof invalidEl.scrollIntoView === "function") {
      invalidEl.scrollIntoView({ behavior: "smooth", block: "center" });
      if (
        invalidEl instanceof HTMLElement &&
        typeof invalidEl.focus === "function"
      ) {
        invalidEl.focus({ preventScroll: true });
      }
      return;
    }
    scrollToPageTop();
  }, 0);
};
