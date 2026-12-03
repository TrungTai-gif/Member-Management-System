import { render, screen } from "@testing-library/react";
import Status, { type StatusType } from "../Status/Status";

// CRA's shared file stub cannot distinguish the three SVG assets.
jest.mock("../../assets/icons/status-success.svg", () => "status-success.svg");
jest.mock("../../assets/icons/status-warning.svg", () => "status-warning.svg");
jest.mock("../../assets/icons/status-error.svg", () => "status-error.svg");

const states: Array<[StatusType, string, string]> = [
  ["success", "Đang hoạt động", "status-success.svg"],
  ["warning", "Chưa hoàn thành", "status-warning.svg"],
  ["error", "Ngưng hoạt động", "status-error.svg"],
];

describe("Status", () => {
  test.each(states)("renders %s with readable text and the matching decorative icon", (status, text, icon) => {
    render(<Status status={status} text={text} />);

    expect(screen.getByText(text)).toBeVisible();
    expect(screen.getByRole("presentation")).toHaveAttribute("src", icon);
    expect(screen.getByRole("presentation")).toHaveAttribute("alt", "");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  test("updates both the text and icon when the supplied status changes", () => {
    const { rerender } = render(<Status status="success" text="Đang hoạt động" />);

    rerender(<Status status="error" text="Ngưng hoạt động" />);

    expect(screen.queryByText("Đang hoạt động")).not.toBeInTheDocument();
    expect(screen.getByText("Ngưng hoạt động")).toBeVisible();
    expect(screen.getByRole("presentation")).toHaveAttribute("src", "status-error.svg");
  });
});
