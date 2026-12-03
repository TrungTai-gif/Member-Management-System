import { useState, type MouseEvent, type PointerEvent } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import usePaginationHold from "../usePaginationHold";

type Options = Parameters<typeof usePaginationHold>[0];

// Hook nhận React event; chỉ cần các thuộc tính được đọc bởi luồng nhấn giữ.
const pointer = (overrides: Partial<PointerEvent<HTMLButtonElement>> = {}) =>
  ({ button: 0, isPrimary: true, ...overrides }) as PointerEvent<HTMLButtonElement>;
const click = (detail = 1) => ({ detail }) as MouseEvent<HTMLButtonElement>;

function renderHold(overrides: Partial<Options> = {}) {
  const props: Options = { page: 2, totalPages: 5, enabled: true, onChange: jest.fn(), ...overrides };
  return { ...renderHook((options: Options) => usePaginationHold(options), { initialProps: props }), props };
}

// Form cha cập nhật page sau mỗi callback, giống Pagination controlled trong ứng dụng.
function renderControlled(page = 1, totalPages = 5) {
  const onChange = jest.fn();
  return {
    ...renderHook(() => {
      const [currentPage, setPage] = useState(page);
      const controls = usePaginationHold({ page: currentPage, totalPages, enabled: true, onChange: (nextPage) => { onChange(nextPage); setPage(nextPage); } });
      return { ...controls, page: currentPage };
    }),
    onChange,
  };
}

describe("usePaginationHold — nhấn giữ, giới hạn và vòng đời", () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => {
    cleanup();
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test("chưa đủ 500ms không đổi trang; giữ tiếp lặp mỗi 200ms theo page mới", () => {
    const { result, onChange } = renderControlled();
    act(() => result.current.startHold(pointer(), 1));
    act(() => jest.advanceTimersByTime(499));
    expect(onChange).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.page).toBe(2);
    act(() => jest.advanceTimersByTime(199));
    expect(onChange).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.page).toBe(3);
    expect(onChange.mock.calls).toEqual([[2], [3]]);
  });

  test.each([-1, 1] as const)("bấm ngắn đi đúng một trang theo hướng %p", (step) => {
    const { result, props } = renderHold();
    act(() => {
      result.current.startHold(pointer(), step);
      jest.advanceTimersByTime(200);
      result.current.stopHold();
      result.current.clickArrow(click(), step);
    });
    act(() => jest.advanceTimersByTime(1000));
    expect(props.onChange).toHaveBeenCalledTimes(1);
    expect(props.onChange).toHaveBeenCalledWith(step === 1 ? 3 : 1);
    expect(jest.getTimerCount()).toBe(0);
  });

  test("thả sau khi đã lặp không cộng thêm trang do click của trình duyệt", () => {
    const { result, onChange } = renderControlled();
    act(() => result.current.startHold(pointer(), 1));
    act(() => jest.advanceTimersByTime(500));
    act(() => {
      result.current.stopHold();
      result.current.clickArrow(click(), 1);
    });
    expect(onChange.mock.calls).toEqual([[2]]);
    expect(jest.getTimerCount()).toBe(0);
  });

  test("click bằng bàn phím sau nhấn giữ vẫn hoạt động", () => {
    const { result, onChange } = renderControlled();
    act(() => result.current.startHold(pointer(), 1));
    act(() => jest.advanceTimersByTime(500));
    act(() => result.current.clickArrow(click(0), 1));
    expect(onChange.mock.calls).toEqual([[2], [3]]);
  });

  test.each([{ button: 1 }, { button: 2 }, { isPrimary: false }])("bỏ qua pointer phụ/chuột không phải trái: %p", (event) => {
    const { result, props } = renderHold();
    act(() => result.current.startHold(pointer(event), 1));
    act(() => jest.advanceTimersByTime(2000));
    expect(props.onChange).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  test("tắt holdToRepeat không tắt chức năng click chuyển trang", () => {
    const { result, props } = renderHold({ enabled: false });
    act(() => result.current.startHold(pointer(), 1));
    act(() => jest.advanceTimersByTime(1000));
    expect(props.onChange).not.toHaveBeenCalled();
    act(() => result.current.clickArrow(click(), 1));
    expect(props.onChange).toHaveBeenCalledWith(3);
  });

  test.each([{ page: 1, step: -1 as const }, { page: 5, step: 1 as const }])("không vượt biên khi click/hold tại trang $page", ({ page, step }) => {
    const { result, props } = renderHold({ page });
    act(() => result.current.startHold(pointer(), step));
    act(() => jest.advanceTimersByTime(1000));
    act(() => result.current.clickArrow(click(), step));
    expect(props.onChange).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  test("tới trang cuối dừng timer, không tiếp tục gọi cùng một trang", () => {
    const { result, onChange } = renderControlled(3, 4);
    act(() => result.current.startHold(pointer(), 1));
    act(() => jest.advanceTimersByTime(500));
    act(() => jest.advanceTimersByTime(5000));
    expect(result.current.page).toBe(4);
    expect(onChange.mock.calls).toEqual([[4]]);
    expect(jest.getTimerCount()).toBe(0);
  });

  test("đổi hướng giữa lúc chờ hủy timer cũ", () => {
    const { result, props } = renderHold();
    act(() => {
      result.current.startHold(pointer(), 1);
      jest.advanceTimersByTime(400);
      result.current.startHold(pointer(), -1);
      jest.advanceTimersByTime(100);
    });
    expect(props.onChange).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(400));
    expect(props.onChange).toHaveBeenCalledTimes(1);
    expect(props.onChange).toHaveBeenCalledWith(1);
  });

  test("timer đọc page và callback mới nhất sau rerender", () => {
    const { result, props, rerender } = renderHold();
    const onChange = jest.fn();
    act(() => result.current.startHold(pointer(), 1));
    rerender({ ...props, page: 3, onChange });
    act(() => jest.advanceTimersByTime(500));
    expect(onChange).toHaveBeenCalledWith(4);
    expect(props.onChange).not.toHaveBeenCalled();
  });

  test("tắt hold trong lúc đang giữ phải hủy timer", () => {
    const { result, props, rerender } = renderHold();
    act(() => result.current.startHold(pointer(), 1));
    rerender({ ...props, enabled: false });
    act(() => jest.advanceTimersByTime(2000));
    expect(props.onChange).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  test("tổng trang giảm về trang hiện tại phải dừng nhấn giữ", () => {
    const { result, props, rerender } = renderHold();
    act(() => result.current.startHold(pointer(), 1));
    rerender({ ...props, totalPages: 2 });
    act(() => jest.advanceTimersByTime(1000));
    expect(props.onChange).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  test.each(["blur", "pointerup", "pointercancel"])("window %s hủy nhấn giữ kể cả khi con trỏ ngoài nút", (eventName) => {
    const { result, props } = renderHold();
    act(() => {
      result.current.startHold(pointer(), 1);
      window.dispatchEvent(new Event(eventName));
      jest.advanceTimersByTime(1000);
    });
    expect(props.onChange).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  test("ẩn tab trình duyệt phải dừng nhấn giữ", () => {
    const descriptor = Object.getOwnPropertyDescriptor(document, "hidden");
    const { result, props } = renderHold();
    try {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      act(() => {
        result.current.startHold(pointer(), 1);
        document.dispatchEvent(new Event("visibilitychange"));
        jest.advanceTimersByTime(1000);
      });
      expect(props.onChange).not.toHaveBeenCalled();
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      if (descriptor) Object.defineProperty(document, "hidden", descriptor);
      else Reflect.deleteProperty(document, "hidden");
    }
  });

  test("unmount dọn timer và listener, không gọi callback muộn", () => {
    const { result, props, unmount } = renderHold();
    act(() => result.current.startHold(pointer(), 1));
    unmount();
    act(() => {
      window.dispatchEvent(new Event("pointerup"));
      jest.advanceTimersByTime(5000);
    });
    expect(props.onChange).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  test("lượt giữ bị hủy không được nuốt click ngắn của lượt nhấn mới", () => {
    const { result, onChange } = renderControlled(2);
    act(() => result.current.startHold(pointer(), 1));
    act(() => jest.advanceTimersByTime(500));
    act(() => window.dispatchEvent(new Event("pointercancel")));
    act(() => {
      result.current.startHold(pointer(), -1);
      result.current.stopHold();
      result.current.clickArrow(click(), -1);
    });
    expect(onChange.mock.calls).toEqual([[3], [2]]);
  });

  test("visibilitychange khi tab vẫn hiển thị không được hủy nhấn giữ", () => {
    const descriptor = Object.getOwnPropertyDescriptor(document, "hidden");
    const { result, props } = renderHold();
    try {
      Object.defineProperty(document, "hidden", { configurable: true, value: false });
      act(() => {
        result.current.startHold(pointer(), 1);
        document.dispatchEvent(new Event("visibilitychange"));
        jest.advanceTimersByTime(500);
      });
      expect(props.onChange).toHaveBeenCalledTimes(1);
      expect(props.onChange).toHaveBeenCalledWith(3);
    } finally {
      if (descriptor) Object.defineProperty(document, "hidden", descriptor);
      else Reflect.deleteProperty(document, "hidden");
    }
  });
});
