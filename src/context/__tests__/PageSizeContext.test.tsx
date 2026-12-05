import { act, render, screen } from "@testing-library/react";
import {
  calculatePageSize,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
  PageSizeProvider,
  usePageSize,
} from "../PageSizeContext";

const PageSizeProbe = () => {
  const pageSize = usePageSize();
  return <output data-testid="page-size">{pageSize}</output>;
};

const setViewport = (width: number, height: number) => {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  });
  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    writable: true,
    value: height,
  });
};

describe("calculatePageSize", () => {
  test.each([
    ["Mobile 390x844", 390, 844, MIN_PAGE_SIZE],
    ["Mobile ngang nhỏ 767x1200", 767, 1200, MIN_PAGE_SIZE],
    ["JSDOM mặc định 1024x768", 1024, 768, MIN_PAGE_SIZE],
    ["Laptop 1366x660", 1366, 660, MIN_PAGE_SIZE],
    ["Laptop 1440x900", 1440, 900, 7],
    ["Desktop Full HD 1920x1080", 1920, 1080, 11],
    ["iPad dọc 768x1024", 768, 1024, 10],
    ["iPad Air dọc 820x1180", 820, 1180, 13],
    ["iPad Pro 13 dọc 1032x1376", 1032, 1376, 16],
    ["Màn hình 4K 2560x2000 bị chặn trần", 2560, 2000, MAX_PAGE_SIZE],
  ])("%s (%ix%i) -> %i dòng", (_label, width, height, expected) => {
    expect(calculatePageSize(height, width)).toBe(expected);
  });

  test("giá trị không hợp lệ rơi về MIN_PAGE_SIZE", () => {
    expect(calculatePageSize(Number.NaN, 1200)).toBe(MIN_PAGE_SIZE);
    expect(calculatePageSize(1200, Number.NaN)).toBe(MIN_PAGE_SIZE);
  });
});

describe("PageSizeProvider và usePageSize", () => {
  const originalWidth = window.innerWidth;
  const originalHeight = window.innerHeight;

  afterEach(() => {
    jest.useRealTimers();
    setViewport(originalWidth, originalHeight);
  });

  test("trả về MIN_PAGE_SIZE khi không bọc PageSizeProvider", () => {
    render(<PageSizeProbe />);
    expect(screen.getByTestId("page-size")).toHaveTextContent(
      String(MIN_PAGE_SIZE),
    );
  });

  test("tính ngay pageSize theo kích thước lúc khởi tạo và cập nhật sau debounce khi resize", () => {
    jest.useFakeTimers();
    setViewport(1032, 1376);

    render(
      <PageSizeProvider>
        <PageSizeProbe />
      </PageSizeProvider>,
    );

    expect(screen.getByTestId("page-size")).toHaveTextContent("16");

    setViewport(768, 1024);
    act(() => {
      window.dispatchEvent(new Event("resize"));
      jest.advanceTimersByTime(100);
    });
    // Chưa hết debounce 250ms nên giữ nguyên giá trị cũ
    expect(screen.getByTestId("page-size")).toHaveTextContent("16");

    act(() => {
      jest.advanceTimersByTime(200);
    });
    expect(screen.getByTestId("page-size")).toHaveTextContent("10");
  });
});

