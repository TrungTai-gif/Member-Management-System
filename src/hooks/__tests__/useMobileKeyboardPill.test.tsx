import { act, fireEvent, render, screen } from "@testing-library/react";
import { useMobileKeyboardPill } from "../useMobileKeyboardPill";

const Harness = ({ pathname = "/edit" }: { pathname?: string }) => {
  useMobileKeyboardPill(pathname);

  return (
    <div>
      <input aria-label="Vốn điều lệ" type="text" />
      <input aria-label="Trường chỉ đọc" type="text" readOnly />
      <input aria-label="Checkbox" type="checkbox" />
      <div data-testid="blank-area">Vùng trống</div>
    </div>
  );
};

describe("useMobileKeyboardPill", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    delete document.documentElement.dataset.mobileKeyboardOpen;
  });

  afterEach(() => {
    jest.useRealTimers();
    delete document.documentElement.dataset.mobileKeyboardOpen;
  });

  test("ẩn thanh nổi khi người dùng chạm vào ô nhập và hiện lại khi blur", () => {
    render(<Harness />);
    const editable = screen.getByLabelText("Vốn điều lệ");

    fireEvent.touchStart(editable);
    fireEvent.focusIn(editable);
    expect(document.documentElement.dataset.mobileKeyboardOpen).toBe("true");

    fireEvent.focusOut(editable);
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(document.documentElement.dataset.mobileKeyboardOpen).toBeUndefined();
  });

  test("không ẩn thanh nổi đối với ô readOnly hoặc checkbox", () => {
    render(<Harness />);
    const readonlyInput = screen.getByLabelText("Trường chỉ đọc");
    const checkbox = screen.getByLabelText("Checkbox");

    fireEvent.touchStart(readonlyInput);
    fireEvent.focusIn(readonlyInput);
    expect(document.documentElement.dataset.mobileKeyboardOpen).toBeUndefined();

    fireEvent.touchStart(checkbox);
    fireEvent.focusIn(checkbox);
    expect(document.documentElement.dataset.mobileKeyboardOpen).toBeUndefined();
  });

  test("xóa trạng thái ẩn khi chuyển trang", () => {
    const { rerender } = render(<Harness pathname="/edit" />);
    const editable = screen.getByLabelText("Vốn điều lệ");

    fireEvent.touchStart(editable);
    fireEvent.focusIn(editable);
    expect(document.documentElement.dataset.mobileKeyboardOpen).toBe("true");

    rerender(<Harness pathname="/list" />);
    expect(document.documentElement.dataset.mobileKeyboardOpen).toBeUndefined();
  });
});

