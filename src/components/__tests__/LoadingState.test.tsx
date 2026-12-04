import { render, screen } from "@testing-library/react";
import LoadingState from "../LoadingState/LoadingState";

describe("LoadingState", () => {
  test("renders centered spinner with default text and accessible busy state", () => {
    render(<LoadingState ariaLabel="Đang tải dữ liệu" />);
    const region = screen.getByLabelText("Đang tải dữ liệu");
    expect(region).toHaveClass("wrapper", "page");
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(region).toHaveTextContent("Đang tải dữ liệu...");
  });

  test.each(["page", "section", "modal", "inline", "fullScreen"] as const)(
    "applies %s variant class with custom text",
    (variant) => {
      render(
        <LoadingState
          variant={variant}
          size="lg"
          ariaLabel={`loading-${variant}`}
          text="Đang tải thông tin chi tiết..."
        />,
      );
      const region = screen.getByLabelText(`loading-${variant}`);
      expect(region).toHaveClass("wrapper", variant);
      expect(screen.getByText("Đang tải thông tin chi tiết...")).toBeVisible();
    },
  );
});
