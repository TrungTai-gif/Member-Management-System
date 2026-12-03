import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Pagination from "../Pagination/Pagination";

beforeEach(() => jest.useFakeTimers());
afterEach(() => { cleanup(); jest.clearAllTimers(); jest.useRealTimers(); });

function Controlled({ initialPage = 1, total = 40, holdToRepeat = true }: { initialPage?: number; total?: number; holdToRepeat?: boolean }) {
  const [page, setPage] = useState(initialPage);
  return <Pagination total={total} currentPage={page} pageSize={10} onChange={setPage} holdToRepeat={holdToRepeat} />;
}

// JSDOM lacks PointerEvent. Supply the actual primary-button fields read by the hook.
function pointerDown(button: HTMLElement) {
  fireEvent(button, Object.assign(new Event("pointerdown", { bubbles: true }), { button: 0, isPrimary: true }));
}

test.each([0, 1, 10])("hides a single page or empty result by default: total=%i", (total) => {
  const { container } = render(<Pagination total={total} currentPage={1} onChange={jest.fn()} />);
  expect(container).toBeEmptyDOMElement();
});

test.each([0, 1, 10])("explicit single-page navigation disables both arrows: total=%i", (total) => {
  const onChange = jest.fn();
  render(<Pagination total={total} currentPage={1} onChange={onChange} hideOnSinglePage={false} className="members" />);
  expect(screen.getByRole("navigation", { name: "Phân trang" })).toHaveClass("members");
  const previous = screen.getByRole("button", { name: "Trang trước" });
  const next = screen.getByRole("button", { name: "Trang sau" });
  expect(previous).toBeDisabled();
  expect(next).toBeDisabled();
  userEvent.click(previous);
  userEvent.click(next);
  expect(onChange).not.toHaveBeenCalled();
});

test("uses the default page size and rounds partial final pages up", () => {
  render(<Pagination total={21} currentPage={1} onChange={jest.fn()} />);
  expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["", "1", "2", "3", ""]);
  expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
});

test.each([
  [1, ["1", "2", "3", "4", "5", "10"], 1],
  [4, ["1", "2", "3", "4", "5", "10"], 1],
  [5, ["1", "4", "5", "6", "10"], 2],
  [7, ["1", "6", "7", "8", "9", "10"], 1],
  [10, ["1", "6", "7", "8", "9", "10"], 1],
])("renders the page window at page %i", (currentPage, expected, ellipses) => {
  render(<Pagination total={100} currentPage={currentPage} pageSize={10} onChange={jest.fn()} />);
  expect(screen.getAllByRole("button").filter((button) => button.textContent).map((button) => button.textContent)).toEqual(expected);
  expect(screen.getAllByText("...")).toHaveLength(ellipses);
  expect(screen.getByRole("button", { name: String(currentPage) })).toHaveAttribute("aria-current", "page");
});

test("controlled page buttons emit once, ignore the active page, and reflect parent updates", () => {
  const onChange = jest.fn();
  const { rerender } = render(<Pagination total={30} currentPage={1} onChange={onChange} />);
  userEvent.click(screen.getByRole("button", { name: "1" }));
  expect(onChange).not.toHaveBeenCalled();
  userEvent.click(screen.getByRole("button", { name: "3" }));
  expect(onChange.mock.calls).toEqual([[3]]);
  expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
  rerender(<Pagination total={30} currentPage={3} onChange={onChange} />);
  expect(screen.getByRole("button", { name: "3" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("button", { name: "Trang sau" })).toBeDisabled();
});

test("arrows traverse pages without crossing either boundary", () => {
  render(<Controlled />);
  const previous = screen.getByRole("button", { name: "Trang trước" });
  const next = screen.getByRole("button", { name: "Trang sau" });
  expect(previous).toBeDisabled();
  for (let index = 0; index < 5; index += 1) userEvent.click(next);
  expect(screen.getByRole("button", { name: "4" })).toHaveAttribute("aria-current", "page");
  expect(next).toBeDisabled();
  for (let index = 0; index < 5; index += 1) userEvent.click(previous);
  expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
  expect(previous).toBeDisabled();
});

test("keyboard Enter and Space activate the real arrow buttons", () => {
  render(<Controlled />);
  screen.getByRole("button", { name: "Trang sau" }).focus();
  userEvent.keyboard("{Enter}");
  expect(screen.getByRole("button", { name: "2" })).toHaveAttribute("aria-current", "page");
  userEvent.keyboard(" ");
  expect(screen.getByRole("button", { name: "3" })).toHaveAttribute("aria-current", "page");
});

test("a normal data shrink clamps the displayed page without emitting an unsolicited change", () => {
  const onChange = jest.fn();
  const { rerender } = render(<Pagination total={100} currentPage={9} onChange={onChange} />);
  rerender(<Pagination total={21} currentPage={9} onChange={onChange} />);
  expect(screen.getByRole("button", { name: "3" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("button", { name: "Trang sau" })).toBeDisabled();
  expect(onChange).not.toHaveBeenCalled();
  userEvent.click(screen.getByRole("button", { name: "Trang trước" }));
  expect(onChange).toHaveBeenCalledWith(2);
});

test("hold starts at 500ms, repeats with parent updates, stops at the end, and suppresses the release click", () => {
  render(<Controlled />);
  const next = screen.getByRole("button", { name: "Trang sau" });
  pointerDown(next);
  act(() => jest.advanceTimersByTime(499));
  expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
  act(() => jest.advanceTimersByTime(1));
  expect(screen.getByRole("button", { name: "2" })).toHaveAttribute("aria-current", "page");
  act(() => jest.advanceTimersByTime(200));
  expect(screen.getByRole("button", { name: "3" })).toHaveAttribute("aria-current", "page");
  fireEvent.pointerUp(next);
  fireEvent.click(next, { detail: 1 });
  expect(screen.getByRole("button", { name: "3" })).toHaveAttribute("aria-current", "page");
  pointerDown(next);
  act(() => jest.advanceTimersByTime(500));
  expect(screen.getByRole("button", { name: "4" })).toHaveAttribute("aria-current", "page");
  expect(next).toBeDisabled();
  act(() => jest.advanceTimersByTime(1000));
  expect(jest.getTimerCount()).toBe(0);
});

// React derives onPointerLeave from bubbling pointerout, rather than native pointerleave.
test.each(["pointerout", "pointercancel", "lostpointercapture"])("%s cancels a pending hold", (type) => {
  render(<Controlled />);
  const next = screen.getByRole("button", { name: "Trang sau" });
  pointerDown(next);
  fireEvent(next, new Event(type, { bubbles: true }));
  act(() => jest.advanceTimersByTime(1000));
  expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
  expect(jest.getTimerCount()).toBe(0);
});

test("disabling repeat preserves ordinary arrow clicks and starts no timer", () => {
  render(<Controlled holdToRepeat={false} />);
  const next = screen.getByRole("button", { name: "Trang sau" });
  pointerDown(next);
  act(() => jest.advanceTimersByTime(1000));
  expect(jest.getTimerCount()).toBe(0);
  userEvent.click(next);
  expect(screen.getByRole("button", { name: "2" })).toHaveAttribute("aria-current", "page");
});

test("unmount clears a pending repeat", () => {
  const { unmount } = render(<Controlled />);
  pointerDown(screen.getByRole("button", { name: "Trang sau" }));
  expect(jest.getTimerCount()).toBeGreaterThan(0);
  unmount();
  expect(jest.getTimerCount()).toBe(0);
});
