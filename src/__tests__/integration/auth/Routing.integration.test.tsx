import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../../App";
import { router } from "../../../routers/main";
import type { CurrentUser } from "../../../types/auth";
import {
  mockValidSession,
  setupMswServer,
} from "../../../utils/testIntegration";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));

setupMswServer();

const FORBIDDEN_TITLE = "Truy cập bị từ chối";
const NOT_FOUND_TITLE = "OOPS! PAGE NOT FOUND";

const makeUser = (permisions: string[]): CurrentUser => ({
  fullName: "Nguyễn Văn Kiểm",
  username: "kiemthu@alta.com.vn",
  roleName: "Quản lý Hội viên",
  permisions,
});

// Router của app là một đối tượng dùng chung toàn file, nên mỗi test tự đặt lại địa chỉ trước khi dựng App.
const openApp = async (path: string, permisions?: string[]) => {
  if (permisions) {
    mockValidSession(makeUser(permisions));
  }
  await act(async () => {
    await router.navigate(path, { replace: true });
  });
  render(<App />);
};

const currentPath = () => router.state.location.pathname;

const expectForbidden = async () => {
  expect(
    await screen.findByRole("heading", { name: FORBIDDEN_TITLE }),
  ).toBeVisible();
  expect(currentPath()).toBe("/403");
};

const expectNotForbidden = async (path: string) => {
  await waitFor(() =>
    expect(screen.queryByText(/Đang xác thực/)).not.toBeInTheDocument(),
  );
  expect(currentPath()).toBe(path);
  expect(
    screen.queryByRole("heading", { name: FORBIDDEN_TITLE }),
  ).not.toBeInTheDocument();
};

beforeAll(() => {
  // jsdom không có Element.scrollTo, TabNavigation gọi hàm này khi mở trang có tab.
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = jest.fn() as unknown as Element["scrollTo"];
  }
});

afterEach(async () => {
  jest.restoreAllMocks();
  await act(async () => {
    await router.navigate("/login", { replace: true });
  });
});

describe("Routing: trang công khai và chưa đăng nhập", () => {
  test("/login hiện màn hình đăng nhập", async () => {
    await openApp("/login");

    expect(
      await screen.findByRole("heading", { name: "Đăng nhập" }),
    ).toBeVisible();
    expect(currentPath()).toBe("/login");
  });

  test("/forgot-password hiện màn hình quên mật khẩu mà không cần đăng nhập", async () => {
    await openApp("/forgot-password");

    expect(
      await screen.findByRole("heading", { name: "Quên mật khẩu" }),
    ).toBeVisible();
    expect(currentPath()).toBe("/forgot-password");
  });

  test.each([
    ["/"],
    ["/profile"],
    ["/clubs"],
    ["/customers"],
    ["/activities"],
    ["/membership-fees"],
    ["/sponsors"],
    ["/notifications"],
    ["/calendar"],
    ["/settings/users"],
    ["/settings/users/accounts"],
    ["/settings/categories"],
    ["/settings/contact"],
    ["/403"],
  ])("chưa đăng nhập mở %s thì bị chuyển về /login", async (path) => {
    await openApp(path);

    expect(
      await screen.findByRole("heading", { name: "Đăng nhập" }),
    ).toBeVisible();
    expect(currentPath()).toBe("/login");
  });

  test("đã đăng nhập mà mở /login thì được chuyển về trang chủ", async () => {
    await openApp("/login", ["1.1"]);

    expect(
      await screen.findByRole("heading", { name: "Tài liệu lưu trữ" }),
    ).toBeVisible();
    expect(currentPath()).toBe("/");
  });
});

describe("Routing: đường dẫn không tồn tại", () => {
  test("chưa đăng nhập mở đường dẫn lạ thì hiện trang 404", async () => {
    await openApp("/khong-ton-tai");

    expect(
      await screen.findByRole("heading", { name: NOT_FOUND_TITLE }),
    ).toBeVisible();
    expect(currentPath()).toBe("/khong-ton-tai");
  });

  test("đã đăng nhập mở đường dẫn lạ thì hiện trang 404 chứ không bị đưa về trang chủ", async () => {
    await openApp("/khong-ton-tai", ["1.1"]);

    expect(
      await screen.findByRole("heading", { name: NOT_FOUND_TITLE }),
    ).toBeVisible();
    expect(currentPath()).toBe("/khong-ton-tai");
  });

  test("đường dẫn con không có thật dưới một mô-đun cũng hiện trang 404", async () => {
    await openApp("/clubs/abc/khong-co/gi-ca", ["1.1", "2.1"]);

    expect(
      await screen.findByRole("heading", { name: NOT_FOUND_TITLE }),
    ).toBeVisible();
  });

  test("bấm Cài đặt trên breadcrumb chuyển sang /settings/categories và không ra trang 404", async () => {
    await openApp("/settings/users/accounts", ["14.1", "15.1"]);
    await screen.findByRole("table");

    userEvent.click(screen.getByRole("link", { name: "Cài đặt" }));

    await waitFor(() => expect(currentPath()).toBe("/settings/categories"));
    expect(
      screen.queryByRole("heading", { name: NOT_FOUND_TITLE }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: FORBIDDEN_TITLE }),
    ).not.toBeInTheDocument();
  });
});

describe("Routing: trang 403", () => {
  test("đã đăng nhập mở /403 thì hiện thông báo không có quyền và nút về trang chủ hoạt động", async () => {
    await openApp("/403", ["1.1"]);

    expect(
      await screen.findByRole("heading", { name: FORBIDDEN_TITLE }),
    ).toBeVisible();

    userEvent.click(screen.getByRole("button", { name: "Về trang chủ" }));

    expect(
      await screen.findByRole("heading", { name: "Tài liệu lưu trữ" }),
    ).toBeVisible();
    expect(currentPath()).toBe("/");
  });
});

describe("Routing: có quyền thì vào được trang", () => {
  test("/profile không đòi quyền cụ thể, chỉ cần đăng nhập", async () => {
    await openApp("/profile", []);

    await expectNotForbidden("/profile");
  });

  test.each([
    ["/", "1.1"],
    ["/clubs", "2.1"],
    ["/activities", "7.1"],
    ["/membership-fees", "8.1"],
    ["/sponsors", "9.1"],
    ["/notifications", "10.1"],
    ["/calendar", "11.1"],
    ["/settings/contact", "22.1"],
  ])("%s mở được khi có quyền %s", async (path, permission) => {
    await openApp(path, [permission]);

    await expectNotForbidden(path);
  });
});

describe("Routing: thiếu quyền thì bị chặn", () => {
  test.each([
    ["/", "Trang chủ cần 1.1", ["2.1"]],
    ["/clubs", "Câu lạc bộ cần 2.1", ["1.1"]],
    ["/clubs/new", "tạo câu lạc bộ cần cả 2.1 và 2.5", ["2.1"]],
    ["/clubs/c1", "xem câu lạc bộ cần 2.1", ["1.1"]],
    [
      "/clubs/c1/members/enterprise",
      "thành viên câu lạc bộ cần cả 2.1 và 2.4",
      ["2.1"],
    ],
    ["/customers", "Khách hàng cần một trong 3.1/4.1/5.1/6.1", ["1.1"]],
    ["/customers/enterprise/e1", "xem doanh nghiệp cần 4.1", ["5.1"]],
    ["/customers/enterprise/new", "tạo doanh nghiệp cần 4.4", ["4.1"]],
    ["/customers/partners/p1/edit", "sửa đối tác cần 6.3", ["6.1"]],
    [
      "/customers/committee-members/create",
      "tạo ban chấp hành cần 3.4",
      ["3.1"],
    ],
    ["/activities", "Hoạt động cần 7.1", ["1.1"]],
    ["/activities/new", "tạo hoạt động cần 7.4", ["7.1"]],
    ["/activities/a1/edit", "sửa hoạt động cần 7.3", ["7.1"]],
    ["/membership-fees", "Hội phí cần 8.1", ["1.1"]],
    ["/sponsors", "Tài trợ cần 9.1", ["1.1"]],
    ["/notifications", "Thông báo cần 10.1", ["1.1"]],
    ["/notifications/create", "tạo thông báo cần 10.4", ["10.1"]],
    ["/notifications/n1/edit", "sửa thông báo cần 10.3", ["10.1"]],
    ["/calendar", "Lịch cần 11.1", ["1.1"]],
    ["/calendar/meetings/create", "tạo cuộc họp cần 11.4", ["11.1"]],
    ["/calendar/events/e1/edit", "sửa sự kiện cần 11.3", ["11.1"]],
    ["/settings/users", "Quản lý người dùng cần 13.1 hoặc 14.1", ["1.1"]],
    ["/settings/users/create", "tạo vai trò cần 13.4", ["13.1"]],
    ["/settings/users/roles/1/edit", "sửa vai trò cần 13.3", ["13.1"]],
    ["/settings/users/accounts", "danh sách tài khoản cần 14.1", ["13.1"]],
    ["/settings/users/accounts/create", "tạo tài khoản cần 14.4", ["14.1"]],
    [
      "/settings/users/accounts/x%40y.com/edit",
      "sửa tài khoản cần 14.3",
      ["14.1"],
    ],
    [
      "/settings/categories",
      "Danh mục cần một trong các quyền danh mục",
      ["1.1"],
    ],
    ["/settings/contact", "Liên hệ cần 22.1", ["1.1"]],
    ["/settings/contact/edit", "sửa liên hệ cần 22.2", ["22.1"]],
  ])("%s: %s", async (path, _reason, permisions) => {
    await openApp(path, permisions);

    await expectForbidden();
  });

  test("quyền đúng mã nhưng thuộc mô-đun khác không có tác dụng (11.1 không mở được /clubs)", async () => {
    await openApp("/clubs", ["11.1", "7.1", "9.1"]);

    await expectForbidden();
  });
});

describe("Routing: tự chọn trang đích theo quyền", () => {
  test("/settings/users chỉ có 14.1 thì chuyển sang tab tài khoản", async () => {
    await openApp("/settings/users", ["14.1"]);

    await waitFor(() => expect(currentPath()).toBe("/settings/users/accounts"));
    expect(await screen.findByRole("table")).toBeVisible();
  });

  test.each([
    [["4.1"], "/customers/enterprise"],
    [["5.1"], "/customers/individual"],
    [["6.1"], "/customers/partners"],
  ])("/customers với quyền %j chuyển sang %s", async (permisions, target) => {
    await openApp("/customers", permisions);

    await waitFor(() => expect(currentPath()).toBe(target));
  });

  test("/customers/enterprise yêu cầu quyền 4.1, có 6.1 thì bị chặn", async () => {
    await openApp("/customers/enterprise", ["6.1"]);

    await expectForbidden();
  });
});

describe("Routing: mục menu và route phải khớp quyền", () => {
  // Với đúng quyền tối thiểu làm hiện mục menu, bấm vào mục đó không được rơi vào trang 403.
  test.each([
    ["Trang chủ", ["1.1"], "/"],
    ["Câu lạc bộ", ["2.1"], "/clubs"],
    ["Khách hàng & Đối tác (3.1)", ["3.1"], "/customers"],
    ["Khách hàng & Đối tác (4.1)", ["4.1"], "/customers"],
    ["Khách hàng & Đối tác (5.1)", ["5.1"], "/customers"],
    ["Khách hàng & Đối tác (6.1)", ["6.1"], "/customers"],
    ["Hoạt động", ["7.1"], "/activities"],
    ["Hội phí", ["8.1"], "/membership-fees"],
    ["Tài trợ", ["9.1"], "/sponsors"],
    ["Thông báo", ["10.1"], "/notifications"],
    ["Lịch", ["11.1"], "/calendar"],
    ["Quản lý người dùng (13.1)", ["13.1"], "/settings/users"],
    ["Quản lý người dùng (14.1)", ["14.1"], "/settings/users"],
    ["Danh mục (15.1)", ["15.1"], "/settings/categories"],
    ["Danh mục (16.1)", ["16.1"], "/settings/categories"],
    ["Danh mục (17.1)", ["17.1"], "/settings/categories"],
    ["Danh mục (18.1)", ["18.1"], "/settings/categories"],
    ["Danh mục (19.1)", ["19.1"], "/settings/categories"],
    ["Liên hệ", ["22.1"], "/settings/contact"],
  ])(
    "%s: có quyền làm hiện menu thì vào được trang",
    async (_name, permisions, path) => {
      await openApp(path, permisions);

      await waitFor(() =>
        expect(screen.queryByText(/Đang xác thực/)).not.toBeInTheDocument(),
      );
      expect(
        screen.queryByRole("heading", { name: FORBIDDEN_TITLE }),
      ).not.toBeInTheDocument();
      expect(currentPath()).not.toBe("/403");
    },
  );
});

describe("Routing: tự cuộn đầu trang và khôi phục vị trí cuộn", () => {
  test("chuyển trang qua menu tự cuộn lên (0, 0) và bấm Back khôi phục vị trí cuộn cũ", async () => {
    const scrollSpy = jest.spyOn(window, "scrollTo");
    const originalScrollY = window.scrollY;
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      writable: true,
      value: 420,
    });

    try {
      await openApp("/clubs", ["1.1", "2.1", "3.1"]);
      await expectNotForbidden("/clubs");
      scrollSpy.mockClear();

      userEvent.click(
        screen.getByRole("link", { name: /Khách hàng & Đối tác/i }),
      );
      await waitFor(() => expect(currentPath()).toBe("/customers"));
      expect(scrollSpy).toHaveBeenCalledWith(0, 0);

      scrollSpy.mockClear();
      await act(async () => {
        await router.navigate(-1);
      });
      await waitFor(() => expect(currentPath()).toBe("/clubs"));
      expect(scrollSpy).toHaveBeenCalledWith(0, 420);
    } finally {
      Object.defineProperty(window, "scrollY", {
        configurable: true,
        writable: true,
        value: originalScrollY,
      });
    }
  });

  test("thay đổi tìm kiếm qua query params (useTableParams) không kéo cuộn về (0, 0)", async () => {
    const scrollSpy = jest.spyOn(window, "scrollTo");
    const originalScrollY = window.scrollY;
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      writable: true,
      value: 350,
    });

    try {
      await openApp("/notifications", ["10.1"]);
      await expectNotForbidden("/notifications");
      scrollSpy.mockClear();

      const searchInput = screen.getByPlaceholderText("Từ khóa");
      userEvent.type(searchInput, "thong bao");

      await waitFor(() =>
        expect(router.state.location.search).toContain("search="),
      );
      expect(scrollSpy).not.toHaveBeenCalledWith(0, 0);
    } finally {
      Object.defineProperty(window, "scrollY", {
        configurable: true,
        writable: true,
        value: originalScrollY,
      });
    }
  });
});
