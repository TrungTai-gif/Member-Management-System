import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DateRangePicker, { type DateRangePickerProps, type DateRangeValue } from "../DateRangePicker/DateRangePicker";

const emptyRange = { startDate: "", endDate: "" };
const startInput = () => screen.getByRole("textbox", { name: "Từ ngày" });
const endInput = () => screen.getByRole("textbox", { name: "Đến ngày" });
const openStart = () => userEvent.click(screen.getByRole("button", { name: "Mở lịch từ ngày" }));

function renderRange(initial: DateRangeValue = emptyRange,
  props: Omit<DateRangePickerProps, "value" | "onChange"> = {}) {
  const onChange = jest.fn();
  function Controlled() {
    const [value, setValue] = useState(initial);
    return <DateRangePicker {...props} value={value} onChange={(next) => {
      onChange(next);
      setValue(next);
    }} />;
  }
  return { ...render(<Controlled />), onChange };
}

describe("DateRangePicker", () => {
  test("labels the group and both fields and formats controlled ISO dates", () => {
    const { onChange } = renderRange({ startDate: "2024-02-01", endDate: "2024-02-29" }, { label: "Period" });
    expect(screen.getByRole("group", { name: "Period" })).toBeInTheDocument();
    expect(startInput()).toHaveValue("01/02/2024");
    expect(endInput()).toHaveValue("29/02/2024");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("typing digits accepts leap day as an ISO value and preserves the other endpoint", () => {
    const { onChange } = renderRange({ startDate: "", endDate: "2024-03-01" });
    userEvent.type(startInput(), "29022024");
    expect(startInput()).toHaveValue("29/02/2024");
    expect(startInput()).toHaveAttribute("aria-invalid", "false");
    expect(endInput()).toHaveValue("01/03/2024");
    expect(onChange).toHaveBeenLastCalledWith({ startDate: "2024-02-29", endDate: "2024-03-01" });
  });

  test.each([
    ["29021900", "29/02/1900"],
    ["31042024", "31/04/2024"],
    ["01010000", "01/01/0000"],
  ])("rejects impossible calendar date %s without persisting it", (digits, formatted) => {
    const { onChange } = renderRange();
    userEvent.type(startInput(), digits);
    expect(startInput()).toHaveValue(formatted);
    expect(startInput()).toHaveAttribute("aria-invalid", "true");
    expect(startInput()).toHaveAccessibleDescription("Ngày không hợp lệ (DD/MM/YYYY)");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(emptyRange);
  });

  test("the divisible-by-400 century is a valid leap year", () => {
    const { onChange } = renderRange();
    userEvent.type(startInput(), "29022000");
    expect(onChange).toHaveBeenLastCalledWith({ startDate: "2000-02-29", endDate: "" });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("partial input becomes an associated error on blur, then recovers on correction", () => {
    renderRange();
    userEvent.type(startInput(), "12");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    userEvent.tab();
    expect(startInput()).toHaveAttribute("aria-invalid", "true");
    expect(startInput()).toHaveAccessibleDescription("Ngày không hợp lệ (DD/MM/YYYY)");
    userEvent.clear(startInput());
    userEvent.type(startInput(), "12032024");
    expect(startInput()).toHaveValue("12/03/2024");
    expect(startInput()).toHaveAttribute("aria-invalid", "false");
    expect(startInput()).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test.each(["start", "end"])("rejects a reversed range when typing the %s endpoint", (field) => {
    const initial = field === "start"
      ? { startDate: "", endDate: "2024-03-10" }
      : { startDate: "2024-03-10", endDate: "" };
    const { onChange } = renderRange(initial);
    const input = field === "start" ? startInput() : endInput();
    userEvent.type(input, field === "start" ? "11032024" : "09032024");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc");
    expect(onChange).toHaveBeenLastCalledWith(initial);
  });

  test("accepts equal endpoints as a one-day range", () => {
    const { onChange } = renderRange({ startDate: "2024-03-10", endDate: "" });
    userEvent.type(endInput(), "10032024");
    expect(onChange).toHaveBeenLastCalledWith({ startDate: "2024-03-10", endDate: "2024-03-10" });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("clearing an endpoint preserves the other date and removes its validation error", () => {
    const { onChange } = renderRange({ startDate: "2024-03-10", endDate: "2024-03-20" });
    userEvent.clear(endInput());
    expect(onChange.mock.calls).toEqual([[{ startDate: "2024-03-10", endDate: "" }]]);
    expect(startInput()).toHaveValue("10/03/2024");
    expect(endInput()).toHaveValue("");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("external controlled updates replace a draft and clear its old error without extra callbacks", () => {
    const onChange = jest.fn();
    const { rerender } = render(<DateRangePicker value={emptyRange} onChange={onChange} />);
    userEvent.type(startInput(), "31042024");
    expect(startInput()).toHaveAttribute("aria-invalid", "true");
    onChange.mockClear();
    rerender(<DateRangePicker value={{ startDate: "2025-12-30", endDate: "2026-01-02" }} onChange={onChange} />);
    expect(startInput()).toHaveValue("30/12/2025");
    expect(endInput()).toHaveValue("02/01/2026");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    rerender(<DateRangePicker value={emptyRange} onChange={onChange} />);
    expect(startInput()).toHaveValue("");
    expect(endInput()).toHaveValue("");
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each<[string, DateRangeValue]>([
    ["15/03/2024", { startDate: "2024-03-10", endDate: "2024-03-15" }],
    ["05/03/2024", { startDate: "2024-03-05", endDate: "2024-03-10" }],
    ["10/03/2024", { startDate: "2024-03-10", endDate: "2024-03-10" }],
  ])("calendar range ending on %s is ordered and inclusive", (endLabel, expected) => {
    const { onChange } = renderRange({ startDate: "2024-03-01", endDate: "2024-03-20" });
    openStart();
    userEvent.click(screen.getByRole("button", { name: "10/03/2024" }));
    expect(onChange).toHaveBeenLastCalledWith({ startDate: "2024-03-10", endDate: "" });
    expect(screen.getByRole("dialog", { name: "Thời gian: chọn ngày kết thúc" })).toBeInTheDocument();
    userEvent.click(screen.getByRole("button", { name: endLabel }));
    expect(onChange).toHaveBeenLastCalledWith(expected);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(endInput()).toHaveFocus();
  });

  test("opening the end calendar edits only the end and marks the inclusive selected range", () => {
    const { onChange } = renderRange({ startDate: "2024-03-10", endDate: "2024-03-15" });
    userEvent.click(screen.getByRole("button", { name: "Mở lịch đến ngày" }));
    ["10/03/2024", "12/03/2024", "15/03/2024"].forEach((name) => {
      expect(screen.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
    });
    expect(screen.getByRole("button", { name: "16/03/2024" })).toHaveAttribute("aria-pressed", "false");
    userEvent.click(screen.getByRole("button", { name: "20/03/2024" }));
    expect(onChange.mock.calls).toEqual([[{ startDate: "2024-03-10", endDate: "2024-03-20" }]]);
  });

  test("keyboard month movement clamps month-end and arrows cross month boundaries without selecting", () => {
    const { onChange } = renderRange({ startDate: "2024-01-31", endDate: "" });
    userEvent.tab();
    expect(startInput()).toHaveFocus();
    userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(screen.getByRole("button", { name: "31/01/2024" })).toHaveFocus();
    userEvent.keyboard("{PageDown}");
    expect(screen.getByRole("button", { name: "29/02/2024" })).toHaveFocus();
    userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "01/03/2024" })).toHaveFocus();
    userEvent.keyboard("{Home}");
    expect(screen.getByRole("button", { name: "26/02/2024" })).toHaveFocus();
    userEvent.keyboard("{End}");
    expect(screen.getByRole("button", { name: "03/03/2024" })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
    userEvent.keyboard("{Enter}");
    expect(onChange.mock.calls).toEqual([[{ startDate: "2024-03-03", endDate: "" }]]);
  });

  test.each([
    ["0001-01-01", "01/01/0001", "Tháng trước", "{ArrowLeft}"],
    ["9999-12-31", "31/12/9999", "Tháng sau", "{ArrowRight}"],
  ])("calendar cannot navigate beyond supported boundary %s", (date, label, monthButton, key) => {
    const { onChange } = renderRange({ startDate: date, endDate: "" });
    openStart();
    const day = screen.getByRole("button", { name: label });
    expect(day).toHaveFocus();
    expect(screen.getByRole("button", { name: monthButton })).toBeDisabled();
    userEvent.keyboard(key);
    expect(day).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("Escape closes the connected calendar and restores input focus without changing dates", () => {
    const { onChange } = renderRange({ startDate: "2024-03-10", endDate: "" });
    const trigger = screen.getByRole("button", { name: "Mở lịch từ ngày" });
    userEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-controls", screen.getByRole("dialog").id);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    userEvent.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(startInput()).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("outside pointer click dismisses without changing the range", () => {
    const onChange = jest.fn();
    render(<><DateRangePicker value={emptyRange} onChange={onChange} /><button>Outside</button></>);
    openStart();
    userEvent.click(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("Clear removes an invalid draft even when its controlled ISO value is already empty", () => {
    const { onChange } = renderRange(emptyRange);
    userEvent.type(startInput(), "31042024");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    openStart();
    onChange.mockClear();
    userEvent.click(screen.getByRole("button", { name: "Xóa khoảng ngày" }));
    expect(onChange.mock.calls).toEqual([[emptyRange]]);
    expect(startInput()).toHaveValue("");
    expect(endInput()).toHaveValue("");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("Clear is available by default and empties both selected endpoints", () => {
    const onChange = jest.fn();
    const value = { startDate: "2024-03-10", endDate: "2024-03-20" };
    const { rerender } = render(<DateRangePicker value={value} onChange={onChange} />);
    openStart();
    const clear = within(screen.getByRole("dialog")).getByRole("button", { name: "Xóa khoảng ngày" });
    expect(clear).toHaveTextContent("Clear");
    userEvent.click(clear);
    expect(onChange.mock.calls).toEqual([[emptyRange]]);
    rerender(<DateRangePicker value={emptyRange} onChange={onChange} />);
    expect(startInput()).toHaveValue("");
    expect(endInput()).toHaveValue("");
  });

  test("Clear from the end-date calendar resets the controlled range and restores focus", () => {
    const { onChange } = renderRange({ startDate: "2024-03-10", endDate: "2024-03-20" });
    userEvent.click(screen.getByRole("button", { name: "Mở lịch đến ngày" }));
    userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Xóa khoảng ngày" }));
    expect(onChange.mock.calls).toEqual([[emptyRange]]);
    expect(startInput()).toHaveValue("");
    expect(endInput()).toHaveValue("");
    expect(endInput()).toHaveFocus();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("disabled blocks editing and opening, and closes an already open calendar", () => {
    const onChange = jest.fn();
    const { rerender } = render(<DateRangePicker value={emptyRange} onChange={onChange} />);
    openStart();
    rerender(<DateRangePicker value={emptyRange} onChange={onChange} disabled />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(startInput()).toBeDisabled();
    expect(endInput()).toBeDisabled();
    const trigger = screen.getByRole("button", { name: "Mở lịch từ ngày" });
    expect(trigger).toBeDisabled();
    userEvent.click(trigger);
    userEvent.type(startInput(), "01012024");
    expect(startInput()).toHaveValue("");
    expect(onChange).not.toHaveBeenCalled();
  });
});
