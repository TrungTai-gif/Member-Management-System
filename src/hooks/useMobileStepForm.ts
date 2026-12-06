import { useCallback, useEffect, useMemo, useState } from "react";
import type { MobileFormStep } from "../components/MobileForm/MobileFormStepper";

export interface UseMobileStepFormOptions<
  E extends Record<string, string | undefined>,
> {
  mode: "create" | "edit" | "view";
  steps: MobileFormStep[];
  errors: E;
  /** Trả về index bước (0-based) chứa field bị lỗi; trả về -1 nếu không thuộc bước cụ thể. */
  getStepForField: (field: string) => number;
  /** Kiểm tra dữ liệu các trường của bước hiện tại trước khi qua bước tiếp (chế độ create). */
  validateStep?: (stepIndex: number) => boolean;
}

const scrollToFormTop = () => {
  if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
};

/**
 * Hook điều phối Stepper trên mobile:
 * - Tạo mới (linear): kiểm tra từng bước trước khi cho chuyển tiếp.
 * - Chỉnh sửa (free): chuyển tự do giữa các bước + đếm badge lỗi trên từng tab.
 */
export function useMobileStepForm<
  E extends Record<string, string | undefined>,
>({
  mode,
  steps,
  errors,
  getStepForField,
  validateStep,
}: UseMobileStepFormOptions<E>) {
  const [activeStep, setActiveStep] = useState(0);
  const [maxReachedStep, setMaxReachedStep] = useState(0);

  useEffect(() => {
    setActiveStep(0);
    setMaxReachedStep(0);
  }, [mode]);

  useEffect(() => {
    if (activeStep >= steps.length && steps.length > 0) {
      setActiveStep(steps.length - 1);
    }
  }, [activeStep, steps.length]);

  const stepErrorCounts = useMemo(() => {
    const counts = steps.map(() => 0);
    Object.entries(errors).forEach(([field, message]) => {
      if (!message) return;
      const stepIdx = getStepForField(field);
      if (stepIdx >= 0 && stepIdx < counts.length) {
        counts[stepIdx] += 1;
      }
    });
    return counts;
  }, [errors, getStepForField, steps]);

  const enrichedSteps = useMemo<MobileFormStep[]>(
    () =>
      steps.map((step, index) => ({
        ...step,
        errorCount: stepErrorCounts[index] ?? 0,
      })),
    [steps, stepErrorCounts],
  );

  const selectStep = useCallback(
    (index: number) => {
      if (index < 0 || index >= steps.length) return;
      if (mode === "create" && index > maxReachedStep) return;
      setActiveStep(index);
      scrollToFormTop();
    },
    [maxReachedStep, mode, steps.length],
  );

  const goNext = useCallback((): boolean => {
    if (validateStep && !validateStep(activeStep)) {
      if (typeof window !== "undefined") {
        window.setTimeout(() => {
          const invalidEl = document.querySelector(
            '[aria-invalid="true"], [role="alert"]',
          );
          if (invalidEl && typeof invalidEl.scrollIntoView === "function") {
            invalidEl.scrollIntoView({ behavior: "smooth", block: "center" });
          } else {
            scrollToFormTop();
          }
        }, 0);
      }
      return false;
    }
    if (activeStep < steps.length - 1) {
      const next = activeStep + 1;
      setActiveStep(next);
      setMaxReachedStep((prev) => Math.max(prev, next));
      scrollToFormTop();
    }
    return true;
  }, [activeStep, steps.length, validateStep]);

  const goPrev = useCallback(() => {
    if (activeStep > 0) {
      setActiveStep(activeStep - 1);
      scrollToFormTop();
    }
  }, [activeStep]);

  /** Khi nhấn Lưu trên edit mà bước hiện tại hợp lệ nhưng bước khác có lỗi, nhảy đến bước lỗi đầu tiên. */
  const focusFirstErrorStep = useCallback(
    (nextErrors: Record<string, string | undefined>) => {
      const errorSteps = Object.entries(nextErrors)
        .filter(([, message]) => Boolean(message))
        .map(([field]) => getStepForField(field))
        .filter((idx) => idx >= 0 && idx < steps.length);

      if (errorSteps.length === 0) return;
      if (!errorSteps.includes(activeStep)) {
        setActiveStep(Math.min(...errorSteps));
        scrollToFormTop();
      }
    },
    [activeStep, getStepForField, steps.length],
  );

  const isFirstStep = activeStep === 0;
  const isLastStep = activeStep >= steps.length - 1;

  return {
    activeStep,
    maxReachedStep,
    enrichedSteps,
    stepErrorCounts,
    isFirstStep,
    isLastStep,
    selectStep,
    goNext,
    goPrev,
    focusFirstErrorStep,
  };
}

