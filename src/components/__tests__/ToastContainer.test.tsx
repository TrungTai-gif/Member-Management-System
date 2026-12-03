import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ToastContainer from "../ToastContainer/ToastContainer";
import { toast } from "../../utils/toast";

describe("ToastContainer", () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { cleanup(); jest.clearAllTimers(); jest.useRealTimers(); });

  test("is empty before a notification is emitted", () => {
    render(<ToastContainer />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test.each(["success", "error", "warning", "info"] as const)("receives %s from the real toast publisher", (type) => {
    render(<ToastContainer />);
    act(() => { toast[type]("Nội dung thông báo"); });
    expect(screen.getByRole("status")).toHaveTextContent("Nội dung thông báo");
    expect(screen.getByRole("button", { name: "Đóng thông báo" })).toBeEnabled();
  });

  test("renders a custom title without duplicating the message", () => {
    render(<ToastContainer />);
    act(() => { toast.error("Không tải được danh sách", "Lỗi kết nối"); });
    expect(screen.getByRole("heading", { name: "Lỗi kết nối" })).toBeVisible();
    expect(screen.getAllByText("Không tải được danh sách")).toHaveLength(1);
  });

  test("does not duplicate a title that equals its message", () => {
    render(<ToastContainer />);
    act(() => { toast.info("Đã cập nhật", "Đã cập nhật"); });
    expect(screen.getAllByText("Đã cập nhật")).toHaveLength(1);
  });

  test("waits for duration then closing animation before removing a toast", () => {
    render(<ToastContainer />);
    act(() => { toast.success("Tự đóng", 1000); });
    act(() => { jest.advanceTimersByTime(999); });
    expect(screen.getByRole("status")).toHaveTextContent("Tự đóng");
    act(() => { jest.advanceTimersByTime(1); });
    expect(screen.getByRole("status")).toHaveTextContent("Tự đóng");
    act(() => { jest.advanceTimersByTime(380); });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("uses the default duration when none is supplied", () => {
    render(<ToastContainer />);
    act(() => { toast.info("Mặc định"); });
    act(() => { jest.advanceTimersByTime(2999); });
    expect(screen.getByRole("status")).toBeInTheDocument();
    act(() => { jest.advanceTimersByTime(381); });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("duration zero stays until explicitly dismissed", () => {
    render(<ToastContainer />);
    act(() => { toast.warning("Chờ xử lý", 0); });
    act(() => { jest.advanceTimersByTime(60000); });
    expect(screen.getByRole("status")).toHaveTextContent("Chờ xử lý");
    userEvent.click(screen.getByRole("button", { name: "Đóng thông báo" }));
    act(() => { jest.advanceTimersByTime(380); });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("closing one toast preserves the other notifications", () => {
    render(<ToastContainer />);
    act(() => { toast.info("Thông báo đầu", 0); toast.error("Thông báo sau", 0); });
    userEvent.click(screen.getAllByRole("button", { name: "Đóng thông báo" })[0]);
    act(() => { jest.advanceTimersByTime(380); });
    expect(screen.queryByText("Thông báo đầu")).not.toBeInTheDocument();
    expect(screen.getByText("Thông báo sau")).toBeVisible();
  });

  test("repeated close keeps one timer and removes the toast after its first closing animation", () => {
    render(<ToastContainer />);
    act(() => { toast.info("Đóng một lần", 100); });
    const close = screen.getByRole("button", { name: "Đóng thông báo" });
    userEvent.click(close);
    expect(jest.getTimerCount()).toBe(1);
    act(() => { jest.advanceTimersByTime(100); });
    userEvent.click(close);
    expect(jest.getTimerCount()).toBe(1);
    act(() => { jest.advanceTimersByTime(279); });
    expect(screen.getByRole("status")).toHaveTextContent("Đóng một lần");
    act(() => { jest.advanceTimersByTime(1); });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(jest.getTimerCount()).toBe(0);
  });

  test("unmount clears the closing animation started by automatic dismissal", () => {
    const { unmount } = render(<ToastContainer />);
    act(() => { toast.info("Tự đóng khi rời trang", 100); });
    act(() => { jest.advanceTimersByTime(100); });
    expect(screen.getByRole("status")).toBeInTheDocument();
    unmount();
    expect(jest.getTimerCount()).toBe(0);
  });

  test("StrictMode subscribes once and does not duplicate notifications", () => {
    render(<ToastContainer />, { reactStrictMode: true });
    act(() => { toast.info("Một lần", 0); });
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  test("unmount clears automatic dismissal timers", () => {
    const { unmount } = render(<ToastContainer />);
    act(() => { toast.info("Đang đợi", 5000); });
    unmount();
    expect(jest.getTimerCount()).toBe(0);
  });

  test("unmount also clears a closing-animation timer", () => {
    const { unmount } = render(<ToastContainer />);
    act(() => { toast.info("Đang đóng", 0); });
    userEvent.click(screen.getByRole("button", { name: "Đóng thông báo" }));
    unmount();
    // Timer đã đóng vẫn giữ closure/state nếu không được hủy khi unmount.
    expect(jest.getTimerCount()).toBe(0);
  });

  test("a remounted container receives only new notifications", () => {
    const { unmount } = render(<ToastContainer />);
    unmount();
    act(() => { toast.info("Không còn người nghe", 0); });
    render(<ToastContainer />);
    act(() => { toast.success("Phiên mới", 0); });
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.queryByText("Không còn người nghe")).not.toBeInTheDocument();
    expect(screen.getByText("Phiên mới")).toBeVisible();
  });
});
