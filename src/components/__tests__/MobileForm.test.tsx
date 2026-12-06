import { useState } from "react";
import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MobileFormHero from "../MobileForm/MobileFormHero";
import MobileFormStepper, {
  type MobileFormStep,
} from "../MobileForm/MobileFormStepper";
import { useIsMobile } from "../../hooks/useIsMobile";
import { MEDIA_QUERIES } from "../../constants/breakpoints";
import { useMobileStepForm } from "../../hooks/useMobileStepForm";

const THREE_STEPS: MobileFormStep[] = [
  { key: "personal", shortLabel: "Cá nhân", label: "1. Thông tin cá nhân" },
  { key: "unit", shortLabel: "Đơn vị", label: "2. Thông tin đơn vị" },
  { key: "role", shortLabel: "Chức vụ", label: "3. Chức vụ hội" },
];

describe("MobileFormStepper", () => {
  test("khóa bước tương lai ở chế độ linear (tạo mới) và hiện dấu tick ở bước đã qua", async () => {
    const onStepChange = jest.fn();
    render(
      <MobileFormStepper
        steps={THREE_STEPS}
        activeStep={1}
        maxReachedStep={1}
        mode="linear"
        onStepChange={onStepChange}
      />,
    );

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).not.toBeDisabled();
    expect(tabs[0]).toHaveTextContent("✓");
    expect(tabs[1]).toHaveAttribute("aria-current", "step");
    expect(tabs[2]).toBeDisabled();
    expect(screen.getByText("Bước 2/3")).toBeInTheDocument();
    expect(screen.getByText("2. Thông tin đơn vị")).toBeInTheDocument();

    await userEvent.click(tabs[2]);
    expect(onStepChange).not.toHaveBeenCalled();

    await userEvent.click(tabs[0]);
    expect(onStepChange).toHaveBeenCalledWith(0);
  });

  test("cho phép nhảy tự do và hiển thị badge lỗi ở chế độ free (chỉnh sửa)", async () => {
    const onStepChange = jest.fn();
    render(
      <MobileFormStepper
        steps={[
          { ...THREE_STEPS[0], errorCount: 2 },
          { ...THREE_STEPS[1], errorCount: 0 },
          { ...THREE_STEPS[2], errorCount: 1 },
        ]}
        activeStep={1}
        mode="free"
        onStepChange={onStepChange}
      />,
    );

    const tabs = screen.getAllByRole("tab");
    tabs.forEach((tab) => expect(tab).not.toBeDisabled());
    expect(screen.getByLabelText("2 lỗi")).toHaveTextContent("2");
    expect(screen.getByLabelText("1 lỗi")).toHaveTextContent("1");

    await userEvent.click(tabs[2]);
    expect(onStepChange).toHaveBeenCalledWith(2);
  });

  test("tự động cuộn tab đang chọn vào chính giữa khi đổi bước ở chế độ free", () => {
    jest.useFakeTimers();
    try {
      const onStepChange = jest.fn();
      const { rerender } = render(
        <MobileFormStepper
          steps={THREE_STEPS}
          activeStep={1}
          mode="free"
          onStepChange={onStepChange}
        />,
      );

      const tablist = screen.getByRole("tablist");
      const scrollTo = jest.fn();
      Object.defineProperty(tablist, "scrollTo", {
        configurable: true,
        value: scrollTo,
      });
      Object.defineProperty(tablist, "offsetWidth", {
        configurable: true,
        value: 200,
      });

      const tabs = screen.getAllByRole("tab");
      Object.defineProperty(tabs[1], "offsetLeft", {
        configurable: true,
        value: 200,
      });
      Object.defineProperty(tabs[1], "offsetWidth", {
        configurable: true,
        value: 100,
      });

      act(() => {
        jest.advanceTimersByTime(50);
      });
      expect(scrollTo).toHaveBeenCalledWith({ left: 150, behavior: "smooth" });

      scrollTo.mockClear();
      Object.defineProperty(tabs[2], "offsetLeft", {
        configurable: true,
        value: 320,
      });
      Object.defineProperty(tabs[2], "offsetWidth", {
        configurable: true,
        value: 80,
      });

      rerender(
        <MobileFormStepper
          steps={THREE_STEPS}
          activeStep={2}
          mode="free"
          onStepChange={onStepChange}
        />,
      );

      act(() => {
        jest.advanceTimersByTime(50);
      });
      expect(scrollTo).toHaveBeenCalledWith({ left: 260, behavior: "smooth" });
    } finally {
      jest.clearAllTimers();
      jest.useRealTimers();
    }
  });
});

describe("MobileFormHero", () => {
  test("ẩn vòng tròn chữ cái khi không có avatar và hiển thị mã cùng trạng thái", () => {
    render(
      <MobileFormHero
        name="Nguyễn Hải Yến"
        code="BCH13"
        subtitle="Trưởng phòng kinh doanh"
        status={{ type: "success", text: "Đang hoạt động" }}
      />,
    );

    expect(screen.queryByText("NY")).not.toBeInTheDocument();
    const icons = screen.queryAllByRole("presentation", { hidden: true });
    expect(icons).toHaveLength(1);
    expect(icons[0]).toHaveAttribute("src", expect.stringContaining("status"));
    expect(screen.getByText("Nguyễn Hải Yến")).toBeInTheDocument();
    expect(screen.getByText("Trưởng phòng kinh doanh")).toBeInTheDocument();
    expect(screen.getByText("Mã: BCH13")).toBeInTheDocument();
    expect(screen.getByText("Đang hoạt động")).toBeInTheDocument();
  });

  test("hiển thị ảnh đại diện khi có avatarUrl", () => {
    render(
      <MobileFormHero
        name="Nguyễn Hải Yến"
        code="BCH13"
        avatarUrl="https://example.com/avatar.jpg"
      />,
    );

    const img = screen.getByRole("presentation", { hidden: true });
    expect(img).toHaveAttribute("src", "https://example.com/avatar.jpg");
  });
});

describe("useIsMobile", () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  test("trả về false mặc định khi matchMedia chưa được định nghĩa", () => {
    // @ts-expect-error kiểm tra môi trường không có matchMedia
    delete window.matchMedia;
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);
  });

  test("cập nhật phản hồi khi media query (max-width: 767.98px) khớp", () => {
    let listener: (() => void) | null = null;
    const mql = {
      matches: true,
      media: MEDIA_QUERIES.mobile,
      addEventListener: (_: string, cb: () => void) => {
        listener = cb;
      },
      removeEventListener: jest.fn(),
    };
    window.matchMedia = jest.fn().mockReturnValue(mql);

    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);

    act(() => {
      mql.matches = false;
      listener?.();
    });
    expect(result.current).toBe(false);
  });
});

describe("useMobileStepForm", () => {
  function StepHarness({ mode }: { mode: "create" | "edit" }) {
    const [errors, setErrors] = useState<Record<string, string | undefined>>({
      fullName: "Vui lòng nhập họ tên",
    });

    const stepper = useMobileStepForm({
      mode,
      steps: THREE_STEPS,
      errors,
      getStepForField: (field) => (field === "position" ? 2 : 0),
      validateStep: (stepIndex) =>
        stepIndex === 0 ? !errors.fullName : true,
    });

    return (
      <div>
        <span data-testid="step">{stepper.activeStep}</span>
        <span data-testid="err-0">{stepper.stepErrorCounts[0]}</span>
        <button type="button" onClick={() => stepper.goNext()}>
          Next
        </button>
        <button
          type="button"
          onClick={() => {
            setErrors({});
          }}
        >
          Fix
        </button>
        <button
          type="button"
          onClick={() => stepper.selectStep(1)}
        >
          Jump1
        </button>
        <button
          type="button"
          onClick={() =>
            stepper.focusFirstErrorStep({ position: "Thiếu chức danh" })
          }
        >
          FocusError
        </button>
      </div>
    );
  }

  test("chặn qua bước khi validateStep thất bại và cho phép chuyển sau khi sửa", async () => {
    render(<StepHarness mode="create" />);

    expect(screen.getByTestId("step")).toHaveTextContent("0");
    await userEvent.click(screen.getByText("Next"));
    expect(screen.getByTestId("step")).toHaveTextContent("0");

    await userEvent.click(screen.getByText("Fix"));
    await userEvent.click(screen.getByText("Next"));
    expect(screen.getByTestId("step")).toHaveTextContent("1");
  });

  test("ở chế độ edit cho phép nhảy tự do và focusFirstErrorStep chuyển đến tab có lỗi", async () => {
    render(<StepHarness mode="edit" />);

    expect(screen.getByTestId("err-0")).toHaveTextContent("1");
    await userEvent.click(screen.getByText("Jump1"));
    expect(screen.getByTestId("step")).toHaveTextContent("1");

    await userEvent.click(screen.getByText("FocusError"));
    expect(screen.getByTestId("step")).toHaveTextContent("2");
  });
});

