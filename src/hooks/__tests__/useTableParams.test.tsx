import { StrictMode, type PropsWithChildren } from "react";
import { renderHook, act, cleanup } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { useTableParams, type UseTableParamsOptions } from "../useTableParams";

// Jest 27 chưa resolve được react-router/dom. Giữ nguyên các export thật
// của react-router được react-router-dom re-export, không giả lập hook/router.
jest.mock("react-router-dom", () => jest.requireActual("react-router"));

type Options = UseTableParamsOptions<Record<string, string>>;

// Dùng router thật để kiểm tra URL, lịch sử và cập nhật liên tiếp.
function renderTable(entry = "/table", options: Options = {}) {
  function Wrapper({ children }: PropsWithChildren) {
    return (
      <MemoryRouter initialEntries={[entry]}>
        <StrictMode>{children}</StrictMode>
      </MemoryRouter>
    );
  }
  return renderHook(
    (currentOptions: Options) => ({
      ...useTableParams(currentOptions),
      location: useLocation(),
      navigate: useNavigate(),
    }),
    { wrapper: Wrapper, initialProps: options },
  );
}

describe("useTableParams", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  // Kiểm tra hook khởi tạo với giá trị mặc định.
  test("initializes with default values", () => {
    const { result } = renderTable();

    expect(result.current.page).toBe(1);
    expect(result.current.search).toBe("");
    expect(result.current.searchInput).toBe("");
  });

  // Kiểm tra gõ tìm kiếm và tự động cập nhật sau debounce delay 400ms.
  test("updates search in URL after debounce delay", () => {
    const { result } = renderTable();

    act(() => {
      result.current.setSearchInput("Alta");
    });

    expect(result.current.searchInput).toBe("Alta");
    expect(result.current.search).toBe("");

    act(() => {
      jest.advanceTimersByTime(400);
    });

    expect(result.current.search).toBe("Alta");
  });

  // Kiểm tra gõ liên tục quá 3 giây (3000ms) sẽ tự động kích hoạt tìm kiếm dù chưa dừng tay.
  test("triggers search automatically when continuously typing for 3000ms via maxWait", () => {
    const { result } = renderTable();

    act(() => {
      result.current.setSearchInput("start");
    });

    // Gõ liên tục mỗi 250ms (nhỏ hơn debounce 400ms) trong 11 bước (tổng 2750ms).
    for (let i = 1; i <= 11; i++) {
      act(() => {
        jest.advanceTimersByTime(250);
        result.current.setSearchInput(`typing_${i}`);
      });
    }

    // Chưa đạt mốc 3000ms và không dừng tay quá 400ms nên chưa gửi tìm kiếm.
    expect(result.current.search).toBe("");

    // Tiến thêm 250ms để đạt đúng mốc 3000ms.
    act(() => {
      jest.advanceTimersByTime(250);
    });

    // Đúng mốc 3000ms, maxWait kích hoạt tìm kiếm với giá trị mới nhất trước đó ("typing_11").
    expect(result.current.search).toBe("typing_11");
  });

  // Kiểm tra flushSearch kích hoạt tìm kiếm ngay lập tức mà không cần đợi timer.
  test("flushSearch updates search immediately without waiting", () => {
    const { result } = renderTable();

    act(() => {
      result.current.setSearchInput("Instant");
      result.current.flushSearch();
    });

    expect(result.current.search).toBe("Instant");
  });

  // Kiểm tra cập nhật bộ lọc và số trang.
  test("updates filters and page correctly", () => {
    const { result } = renderTable("/table", {
      defaultFilters: { category: "" },
    });

    act(() => {
      result.current.setFilter("category", "VIP");
      result.current.setPage(2);
    });

    expect(result.current.filters.category).toBe("VIP");
    expect(result.current.page).toBe(2);
  });

  test("đọc trang, từ khóa và bộ lọc có sẵn khi mở liên kết", () => {
    const { result } = renderTable("/table?page=3&search=Alta&status=active&unknown=keep", {
      defaultFilters: { status: "all", role: "" },
    });
    expect(result.current.page).toBe(3);
    expect(result.current.searchInput).toBe("Alta");
    expect(result.current.search).toBe("Alta");
    expect(result.current.filters).toEqual({ status: "active", role: "" });
    expect(new URLSearchParams(result.current.location.search).get("unknown")).toBe("keep");
  });

  test.each(["abc", "0", "-2", "2.5", "NaN", "Infinity"])("page=%s không được trở thành trang không hợp lệ", (page) => {
    const { result } = renderTable(`/table?page=${page}`);
    expect(result.current.page).toBe(1);
  });

  test("hook chưa có count không tự giới hạn trang hợp lệ", () => {
    const { result } = renderTable("/table?page=999");
    expect(result.current.page).toBe(999);
  });

  test("dùng defaultPage khi URL có page sai", () => {
    const { result } = renderTable("/table?page=bad", { defaultPage: 5 });
    expect(result.current.page).toBe(5);
  });

  test.each([NaN, 2.5])("defaultPage=%s vẫn phải cho ra trang nguyên hợp lệ", (defaultPage) => {
    const { result } = renderTable("/table", { defaultPage });
    expect(result.current.page).toBe(1);
  });

  test("setPage giữ từ khóa, filter và query ngoài hook", () => {
    const { result } = renderTable("/table?search=Alta&status=active&tab=partner", {
      defaultFilters: { status: "all" },
    });
    act(() => result.current.setPage(4));
    expect(result.current.page).toBe(4);
    expect(result.current.search).toBe("Alta");
    expect(result.current.filters.status).toBe("active");
    expect(new URLSearchParams(result.current.location.search).get("tab")).toBe("partner");
    act(() => result.current.setPage(1));
    expect(new URLSearchParams(result.current.location.search).has("page")).toBe(false);
  });

  test("setPage(1) vẫn tới trang 1 khi defaultPage khác 1", () => {
    const { result } = renderTable("/table", { defaultPage: 5 });
    act(() => result.current.setPage(1));
    expect(result.current.page).toBe(1);
    expect(new URLSearchParams(result.current.location.search).get("page")).toBe("1");
  });

  test("functional updater nhận cùng trang hợp lệ mà hook hiển thị", () => {
    const { result } = renderTable("/table?page=2.5");
    act(() => result.current.setPage((page) => page + 1));
    expect(result.current.page).toBe(2);
  });

  test("hai functional updater liên tiếp không ghi mất lần tăng trước", () => {
    const { result } = renderTable("/table?page=2");
    act(() => {
      result.current.setPage((page) => page + 1);
      result.current.setPage((page) => page + 1);
    });
    expect(result.current.page).toBe(4);
  });

  test.each([NaN, Infinity, 2.5, -1])("setPage(%s) không ghi page sai lên URL", (page) => {
    const { result } = renderTable("/table?page=3");
    act(() => result.current.setPage(page));
    expect(result.current.page).toBe(1);
    expect(new URLSearchParams(result.current.location.search).has("page")).toBe(false);
  });

  test("chỉ áp dụng tìm kiếm ở đúng hạn debounce và reset trang", () => {
    const { result } = renderTable("/table?page=3&tab=partner");
    act(() => result.current.setSearchInput("Alta"));
    act(() => jest.advanceTimersByTime(399));
    expect(result.current.page).toBe(3);
    expect(result.current.search).toBe("");
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.search).toBe("Alta");
    expect(result.current.page).toBe(1);
    expect(new URLSearchParams(result.current.location.search).get("tab")).toBe("partner");
  });

  test("gõ lại trước hạn chỉ áp dụng giá trị mới nhất sau khi dừng", () => {
    const { result } = renderTable();
    act(() => result.current.setSearchInput("old"));
    act(() => jest.advanceTimersByTime(300));
    act(() => result.current.setSearchInput("new"));
    act(() => jest.advanceTimersByTime(399));
    expect(result.current.search).toBe("");
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.search).toBe("new");
  });

  test("trim từ khóa nhưng giữ đúng tiếng Việt và ký tự đặc biệt", () => {
    const { result } = renderTable();
    act(() => result.current.setSearchInput("  Nguyễn & An / #1  "));
    act(() => jest.advanceTimersByTime(400));
    expect(result.current.search).toBe("Nguyễn & An / #1");
    expect(new URLSearchParams(result.current.location.search).get("search")).toBe("Nguyễn & An / #1");
  });

  test.each(["", "   "])("xóa từ khóa bằng %j bỏ query search và về trang đầu", (value) => {
    const { result } = renderTable("/table?page=4&search=Alta");
    act(() => result.current.setSearchInput(value));
    act(() => jest.advanceTimersByTime(400));
    expect(result.current.search).toBe("");
    expect(result.current.page).toBe(1);
    expect(new URLSearchParams(result.current.location.search).has("search")).toBe(false);
  });

  test("maxWaitMs=0 chỉ tìm sau khi ngừng gõ, không tự flush ở 3 giây", () => {
    const { result } = renderTable("/table", { maxWaitMs: 0 });
    act(() => result.current.setSearchInput("start"));
    for (let index = 1; index <= 12; index += 1) {
      act(() => {
        jest.advanceTimersByTime(250);
        result.current.setSearchInput(`typing_${index}`);
      });
    }
    expect(result.current.search).toBe("");
    act(() => jest.advanceTimersByTime(400));
    expect(result.current.search).toBe("typing_12");
  });

  test("flush không điều hướng lần nữa khi timer cũ đến hạn", () => {
    const { result } = renderTable();
    act(() => {
      result.current.setSearchInput("Instant");
      result.current.flushSearch();
    });
    const key = result.current.location.key;
    act(() => jest.advanceTimersByTime(400));
    expect(result.current.location.key).toBe(key);
  });

  test("hai đầu khoảng ngày lọc không ghi mất nhau trong cùng onChange", () => {
    const { result } = renderTable("/table?page=4&search=Alta", {
      defaultFilters: { startDate: "", endDate: "" },
    });
    act(() => {
      result.current.setFilter("startDate", "2026-11-01");
      result.current.setFilter("endDate", "2026-11-30");
    });
    expect(result.current.filters).toEqual({ startDate: "2026-11-01", endDate: "2026-11-30" });
    expect(result.current.page).toBe(1);
    expect(result.current.search).toBe("Alta");
  });

  test.each(["", "all"])("filter=%j khôi phục mặc định và chỉ xóa query riêng", (value) => {
    const { result } = renderTable("/table?page=3&status=active&tab=member", {
      defaultFilters: { status: "all" },
    });
    act(() => result.current.setFilter("status", value));
    expect(result.current.filters.status).toBe("all");
    expect(result.current.page).toBe(1);
    expect(new URLSearchParams(result.current.location.search).has("status")).toBe(false);
    expect(new URLSearchParams(result.current.location.search).get("tab")).toBe("member");
  });

  test("setMultipleFilters gộp, xóa default và giữ filter không được cập nhật", () => {
    const defaults = { industry: "", field: "", status: "all" };
    const { result } = renderTable("/table?page=4&status=active&field=LV01&tab=member", {
      defaultFilters: defaults,
    });
    act(() => result.current.setMultipleFilters({ industry: "CN01", field: "", status: "all" }));
    expect(result.current.filters).toEqual({ industry: "CN01", field: "", status: "all" });
    expect(result.current.page).toBe(1);
    act(() => result.current.setMultipleFilters({ field: "LV02" }));
    expect(result.current.filters.industry).toBe("CN01");
    expect(new URLSearchParams(result.current.location.search).get("tab")).toBe("member");
    expect(defaults).toEqual({ industry: "", field: "", status: "all" });
  });

  test("chuỗi 0 là filter hợp lệ, không bị xem như chưa chọn", () => {
    const { result } = renderTable("/table", { defaultFilters: { status: "" } });
    act(() => result.current.setFilter("status", "0"));
    expect(result.current.filters.status).toBe("0");
  });

  test("resetAll khôi phục mặc định và giữ query ngoài phạm vi hook", () => {
    const { result } = renderTable("/table?page=4&search=Alta&status=active&tab=member", {
      defaultFilters: { status: "all" },
    });
    act(() => result.current.resetAll());
    expect(result.current.page).toBe(1);
    expect(result.current.search).toBe("");
    expect(result.current.searchInput).toBe("");
    expect(result.current.filters).toEqual({ status: "all" });
    expect(result.current.location.search).toBe("?tab=member");
  });

  test("resetAll xóa cả ô nhập khi URL chưa kịp nhận từ khóa", () => {
    const { result } = renderTable();
    act(() => result.current.setSearchInput("pending"));
    act(() => result.current.resetAll());
    expect(result.current.searchInput).toBe("");
  });

  test("resetAll hủy debounce khi URL chưa có search, không làm từ khóa sống lại", () => {
    const { result } = renderTable();
    act(() => result.current.setSearchInput("pending"));
    act(() => result.current.resetAll());
    act(() => jest.advanceTimersByTime(3000));
    expect(result.current.search).toBe("");
    expect(result.current.searchInput).toBe("");
  });

  test("đổi filter không làm mất tìm kiếm đang debounce", () => {
    const { result } = renderTable("/table", { defaultFilters: { status: "all" } });
    act(() => result.current.setSearchInput("Alta"));
    act(() => jest.advanceTimersByTime(300));
    act(() => result.current.setFilter("status", "active"));
    expect(result.current.searchInput).toBe("Alta");
    act(() => jest.advanceTimersByTime(99));
    expect(result.current.search).toBe("");
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.search).toBe("Alta");
    expect(result.current.filters.status).toBe("active");
  });

  test("đổi trang không âm thầm hủy từ khóa đang nhập", () => {
    const { result } = renderTable("/table?page=3");
    act(() => result.current.setSearchInput("Alta"));
    act(() => result.current.setPage(4));
    act(() => jest.advanceTimersByTime(400));
    expect(result.current.search).toBe("Alta");
    expect(result.current.page).toBe(1);
  });

  test("flush rồi đổi filter cùng lượt không ghi mất từ khóa", () => {
    const { result } = renderTable("/table", { defaultFilters: { status: "all" } });
    act(() => {
      result.current.setSearchInput("Alta");
      result.current.flushSearch();
      result.current.setFilter("status", "active");
    });
    expect(result.current.search).toBe("Alta");
    expect(result.current.filters.status).toBe("active");
  });

  test("điều hướng ngoài hook đồng bộ ô nhập và hủy từ khóa cũ đang chờ", () => {
    const { result } = renderTable();
    act(() => result.current.setSearchInput("stale"));
    act(() => result.current.navigate("?search=history&page=4"));
    expect(result.current.searchInput).toBe("history");
    act(() => jest.advanceTimersByTime(3000));
    expect(result.current.search).toBe("history");
    expect(result.current.page).toBe(4);
  });

  test("quay lại URL có cùng search vẫn phải hủy từ khóa nhập dở", () => {
    const { result } = renderTable("/table?page=1");
    act(() => result.current.navigate("?page=2"));
    act(() => result.current.setSearchInput("stale"));
    act(() => result.current.navigate(-1));
    act(() => jest.advanceTimersByTime(400));
    expect(result.current.page).toBe(1);
    expect(result.current.search).toBe("");
    expect(result.current.searchInput).toBe("");
  });

  test("cập nhật query dùng replace, không tạo thêm lịch sử cho mỗi ký tự", () => {
    const { result } = renderTable("/table?search=previous");
    act(() => result.current.navigate("?search=current&page=2"));
    act(() => result.current.setPage(3));
    act(() => result.current.setSearchInput("new"));
    act(() => jest.advanceTimersByTime(400));
    act(() => result.current.navigate(-1));
    expect(result.current.search).toBe("previous");
  });

  test("unmount hủy timer tìm kiếm, không để tác vụ cũ chạy tiếp", () => {
    const { result, unmount } = renderTable();
    act(() => result.current.setSearchInput("pending"));
    expect(jest.getTimerCount()).toBeGreaterThan(0);
    unmount();
    expect(jest.getTimerCount()).toBe(0);
  });

  test("thay cấu hình debounce hủy timer cũ và dùng thời gian mới", () => {
    const { result, rerender } = renderTable();
    act(() => result.current.setSearchInput("old"));
    rerender({ searchDebounceMs: 800 });
    act(() => jest.advanceTimersByTime(400));
    expect(result.current.search).toBe("");
    act(() => result.current.setSearchInput("new"));
    act(() => jest.advanceTimersByTime(799));
    expect(result.current.search).toBe("");
    act(() => jest.advanceTimersByTime(1));
    expect(result.current.search).toBe("new");
  });
});
