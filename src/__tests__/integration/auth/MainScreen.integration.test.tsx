import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { useEffect } from "react";
import { useOutletContext, type RouteObject } from "react-router-dom";
import type {
  MainContext,
  PageAction,
} from "../../../layouts/MainScreen/MainScreen";
import { server } from "../../../mocks/server";
import { MEDIA_QUERIES } from "../../../constants/breakpoints";
import { userRoutes } from "../../../routers/userRoutes";
import type { CurrentUser } from "../../../types/auth";
import {
  mountMainLayoutRoutes,
  seedAuthenticatedUser,
  setupMswServer,
} from "../../../utils/testIntegration";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));

setupMswServer();

const VERIFY_PATH = "/api/Authenticate/verify";

const MAIN_MENU = [
  "Trang chủ",
  "Câu lạc bộ",
  "Khách hàng & Đối tác",
  "Hoạt động",
  "Hội phí",
  "Tài trợ",
  "Thông báo",
  "Lịch",
];
const ALL_MAIN_PERMS = [
  "1.1",
  "2.1",
  "3.1",
  "7.1",
  "8.1",
  "9.1",
  "10.1",
  "11.1",
];

const makeUser = (
  permisions: string[],
  extra: Partial<CurrentUser> = {},
): CurrentUser => ({
  fullName: "Nguyễn Văn Kiểm",
  username: "kiemthu@alta.com.vn",
  roleName: "Quản lý Hội viên",
  permisions,
  ...extra,
});

// Trang con có thể đặt nút hành động lên thanh hành động chung của MainScreen và gỡ khi rời trang.
const ActionPage = ({
  actions,
  label,
}: {
  actions: PageAction[];
  label: string;
}) => {
  const { setActions } = useOutletContext<MainContext>();
  useEffect(() => {
    setActions(actions);
    return () => setActions([]);
  }, [actions, setActions]);
  return <p>{label}</p>;
};

const stubPage = (label: string) => ({ element: <p>{label}</p> });

const buildRoutes = (extra: RouteObject[] = []): RouteObject[] => [
  { index: true, ...stubPage("Nội dung Trang chủ") },
  { path: "clubs", ...stubPage("Nội dung Câu lạc bộ") },
  { path: "customers", ...stubPage("Nội dung Khách hàng") },
  { path: "activities", ...stubPage("Nội dung Hoạt động") },
  { path: "membership-fees", ...stubPage("Nội dung Hội phí") },
  { path: "sponsors", ...stubPage("Nội dung Tài trợ") },
  { path: "notifications", ...stubPage("Nội dung Thông báo") },
  { path: "calendar", ...stubPage("Nội dung Lịch") },
  { path: "settings/categories", ...stubPage("Nội dung Danh mục") },
  { path: "settings/contact", ...stubPage("Nội dung Liên hệ") },
  { path: "profile", ...stubPage("Nội dung Hồ sơ") },
  ...userRoutes,
  ...extra,
];

const setupLayout = (
  permisions: string[],
  path = "/",
  extra: Partial<CurrentUser> = {},
  extraRoutes: RouteObject[] = [],
) =>
  mountMainLayoutRoutes(
    buildRoutes(extraRoutes),
    [path],
    makeUser(permisions, extra),
  );

const waitForLayout = () =>
  screen.findByRole("button", { name: "Mở menu điều hướng" });

const menuLink = (name: string) => screen.getByRole("link", { name });
const queryMenuLink = (name: string) => screen.queryByRole("link", { name });

const dispatchStorageEvent = (newValue: string | null) =>
  act(() => {
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "currentUser",
        newValue,
        storageArea: localStorage,
      }),
    );
  });

beforeAll(() => {
  // jsdom không có Element.scrollTo, TabNavigation gọi hàm này khi mở trang Quản lý người dùng.
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = jest.fn() as unknown as Element["scrollTo"];
  }
});

afterEach(() => {
  server.events.removeAllListeners();
  jest.restoreAllMocks();
});

describe("MainScreen: menu Sidebar theo quyền", () => {
  test("đủ quyền menu chính thì thấy cả 8 mục và nút Cài đặt", async () => {
    setupLayout([...ALL_MAIN_PERMS, "13.1"]);
    await waitForLayout();

    MAIN_MENU.forEach((name) => expect(menuLink(name)).toBeVisible());
    expect(screen.getByRole("button", { name: "Cài đặt" })).toBeVisible();
  });

  test("chỉ có quyền 1.1 thì chỉ thấy Trang chủ và không có nút Cài đặt", async () => {
    setupLayout(["1.1"]);
    await waitForLayout();

    expect(menuLink("Trang chủ")).toBeVisible();
    MAIN_MENU.slice(1).forEach((name) =>
      expect(queryMenuLink(name)).not.toBeInTheDocument(),
    );
    expect(
      screen.queryByRole("button", { name: "Cài đặt" }),
    ).not.toBeInTheDocument();
  });

  test("không có quyền nào thì layout vẫn hiện nhưng menu trống", async () => {
    setupLayout([]);
    await waitForLayout();

    expect(screen.queryAllByRole("link", { name: /.+/ })).toHaveLength(0);
    expect(
      screen.queryByRole("button", { name: "Cài đặt" }),
    ).not.toBeInTheDocument();
  });

  test("Khách hàng & Đối tác hiện khi chỉ cần một trong các quyền 3.1/4.1/5.1/6.1", async () => {
    setupLayout(["6.1"]);
    await waitForLayout();

    expect(menuLink("Khách hàng & Đối tác")).toBeVisible();
    expect(queryMenuLink("Trang chủ")).not.toBeInTheDocument();
  });

  test("quyền thêm/sửa/xóa không thay cho quyền xem nên không hiện menu", async () => {
    setupLayout(["2.2", "2.3", "2.4", "7.4", "13.2", "13.3", "13.4", "14.2"]);
    await waitForLayout();

    expect(queryMenuLink("Câu lạc bộ")).not.toBeInTheDocument();
    expect(queryMenuLink("Hoạt động")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cài đặt" }),
    ).not.toBeInTheDocument();
  });

  test("chỉ có quyền 14.1 thì Cài đặt chỉ chứa Quản lý người dùng", async () => {
    setupLayout(["14.1"]);
    await waitForLayout();

    userEvent.click(screen.getByRole("button", { name: "Cài đặt" }));

    expect(menuLink("Quản lý người dùng")).toBeVisible();
    expect(queryMenuLink("Danh mục")).not.toBeInTheDocument();
    expect(queryMenuLink("Liên hệ")).not.toBeInTheDocument();
  });

  test("chỉ có quyền 15.1 thì Cài đặt chỉ chứa Danh mục", async () => {
    setupLayout(["15.1"]);
    await waitForLayout();

    userEvent.click(screen.getByRole("button", { name: "Cài đặt" }));

    expect(menuLink("Danh mục")).toBeVisible();
    expect(queryMenuLink("Quản lý người dùng")).not.toBeInTheDocument();
    expect(queryMenuLink("Liên hệ")).not.toBeInTheDocument();
  });

  test("chỉ có quyền 22.1 thì Cài đặt chỉ chứa Liên hệ", async () => {
    setupLayout(["22.1"]);
    await waitForLayout();

    userEvent.click(screen.getByRole("button", { name: "Cài đặt" }));

    expect(menuLink("Liên hệ")).toBeVisible();
    expect(queryMenuLink("Danh mục")).not.toBeInTheDocument();
  });

  test("máy chủ xác thực trả quyền hẹp hơn cache thì menu theo máy chủ, không theo cache cũ", async () => {
    seedAuthenticatedUser(makeUser([...ALL_MAIN_PERMS, "13.1", "14.1"]));
    server.use(
      http.get(VERIFY_PATH, () =>
        HttpResponse.json({
          valid: true,
          username: "kiemthu@alta.com.vn",
          fullName: "Nguyễn Văn Kiểm",
          roleName: "Quản lý Hội viên",
          permisions: ["1.1"],
        }),
      ),
    );
    mountMainLayoutRoutes(buildRoutes(), ["/"]);
    await waitForLayout();

    expect(menuLink("Trang chủ")).toBeVisible();
    expect(queryMenuLink("Hoạt động")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cài đặt" }),
    ).not.toBeInTheDocument();
    expect(
      JSON.parse(localStorage.getItem("currentUser") ?? "{}").permisions,
    ).toEqual(["1.1"]);
  });

  test("tab khác thu hẹp quyền thì menu của tab này cập nhật ngay", async () => {
    setupLayout(["1.1", "2.1", "9.1"]);
    await waitForLayout();
    expect(menuLink("Tài trợ")).toBeVisible();

    dispatchStorageEvent(JSON.stringify(makeUser(["1.1"])));

    await waitFor(() =>
      expect(queryMenuLink("Tài trợ")).not.toBeInTheDocument(),
    );
    expect(queryMenuLink("Câu lạc bộ")).not.toBeInTheDocument();
    expect(menuLink("Trang chủ")).toBeVisible();
  });
});

describe("MainScreen: Header và thông tin người dùng", () => {
  test("hiện tên và vai trò của người đang đăng nhập", async () => {
    setupLayout(["1.1"], "/", {
      fullName: "Trần Thị Header",
      roleName: "Quản lý Tài chính & Hội phí",
    });

    const profileButton = await screen.findByRole("button", {
      name: "Mở hồ sơ Trần Thị Header",
    });

    expect(within(profileButton).getByText("Trần Thị Header")).toBeVisible();
    expect(
      within(profileButton).getByText("Quản lý Tài chính & Hội phí"),
    ).toBeVisible();
  });

  test("hiện đúng ảnh đại diện của tài khoản khi có", async () => {
    setupLayout(["1.1"], "/", {
      avatar: "https://cdn.alta.test/avatar-kiem.png",
    });

    const avatar = await screen.findByRole("img", { name: "Nguyễn Văn Kiểm" });

    expect(avatar).toHaveAttribute(
      "src",
      "https://cdn.alta.test/avatar-kiem.png",
    );
  });

  test("tài khoản chưa có ảnh thì dùng ảnh mặc định", async () => {
    setupLayout(["1.1"], "/", { avatar: null });

    const avatar = await screen.findByRole("img", { name: "Nguyễn Văn Kiểm" });

    expect(avatar).toHaveAttribute("src", expect.stringContaining("noAvatar"));
  });

  test("bấm vào khu vực người dùng mở trang hồ sơ", async () => {
    const { router } = setupLayout(["1.1"]);

    userEvent.click(
      await screen.findByRole("button", { name: "Mở hồ sơ Nguyễn Văn Kiểm" }),
    );

    expect(await screen.findByText("Nội dung Hồ sơ")).toBeVisible();
    expect(router.state.location.pathname).toBe("/profile");
  });

  test("tên người dùng từ máy chủ xác thực thay cho tên trong cache", async () => {
    seedAuthenticatedUser(makeUser(["1.1"], { fullName: "Tên Cache Cũ" }));
    server.use(
      http.get(VERIFY_PATH, () =>
        HttpResponse.json({
          valid: true,
          username: "kiemthu@alta.com.vn",
          fullName: "Tên Mới Từ Máy Chủ",
          roleName: "Full Access",
          permisions: ["1.1"],
        }),
      ),
    );
    mountMainLayoutRoutes(buildRoutes(), ["/"]);

    expect(
      await screen.findByRole("button", {
        name: "Mở hồ sơ Tên Mới Từ Máy Chủ",
      }),
    ).toBeVisible();
    expect(screen.queryByText("Tên Cache Cũ")).not.toBeInTheDocument();
  });
});

describe("MainScreen: điều hướng bằng menu", () => {
  test("mở trang chủ thì mục Trang chủ được đánh dấu đang chọn", async () => {
    setupLayout(ALL_MAIN_PERMS);
    await waitForLayout();

    expect(await screen.findByText("Nội dung Trang chủ")).toBeVisible();
    expect(menuLink("Trang chủ")).toHaveAttribute("aria-current", "page");
    expect(menuLink("Câu lạc bộ")).not.toHaveAttribute("aria-current");
  });

  test("bấm Câu lạc bộ chuyển trang và Trang chủ không còn được đánh dấu", async () => {
    const { router } = setupLayout(ALL_MAIN_PERMS);
    await waitForLayout();

    userEvent.click(menuLink("Câu lạc bộ"));

    expect(await screen.findByText("Nội dung Câu lạc bộ")).toBeVisible();
    expect(router.state.location.pathname).toBe("/clubs");
    expect(menuLink("Câu lạc bộ")).toHaveAttribute("aria-current", "page");
    expect(menuLink("Trang chủ")).not.toHaveAttribute("aria-current");
  });

  test.each([
    ["Khách hàng & Đối tác", "/customers"],
    ["Hoạt động", "/activities"],
    ["Hội phí", "/membership-fees"],
    ["Tài trợ", "/sponsors"],
    ["Thông báo", "/notifications"],
    ["Lịch", "/calendar"],
  ])("menu %s dẫn tới %s", async (label, path) => {
    const { router } = setupLayout(ALL_MAIN_PERMS);
    await waitForLayout();

    userEvent.click(menuLink(label));

    await waitFor(() => expect(router.state.location.pathname).toBe(path));
  });

  test("mở thẳng trang trong Cài đặt thì menu con tự mở và mục tương ứng được đánh dấu", async () => {
    setupLayout(["14.1", "15.1", "22.1"], "/settings/contact");

    expect(await screen.findByText("Nội dung Liên hệ")).toBeVisible();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Cài đặt" })).toHaveAttribute(
        "aria-expanded",
        "true",
      ),
    );
    expect(menuLink("Liên hệ")).toHaveAttribute("aria-current", "page");
    expect(menuLink("Danh mục")).not.toHaveAttribute("aria-current");
  });

  test("ở trang ngoài Cài đặt thì menu con đóng, bấm Cài đặt để mở và bấm lại để đóng", async () => {
    setupLayout(["1.1", "22.1"]);
    await waitForLayout();
    const settings = screen.getByRole("button", { name: "Cài đặt" });
    expect(settings).toHaveAttribute("aria-expanded", "false");
    expect(queryMenuLink("Liên hệ")).not.toBeInTheDocument();

    userEvent.click(settings);
    expect(settings).toHaveAttribute("aria-expanded", "true");
    expect(menuLink("Liên hệ")).toBeVisible();

    userEvent.click(settings);
    expect(settings).toHaveAttribute("aria-expanded", "false");
    expect(queryMenuLink("Liên hệ")).not.toBeInTheDocument();
  });

  test("đang ở trang Cài đặt, bấm một mục menu chính thì menu con đóng lại", async () => {
    const { router } = setupLayout(["1.1", "22.1"], "/settings/contact");
    await screen.findByText("Nội dung Liên hệ");

    userEvent.click(menuLink("Trang chủ"));

    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(screen.getByRole("button", { name: "Cài đặt" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(queryMenuLink("Liên hệ")).not.toBeInTheDocument();
  });

  test("bấm mục trong Cài đặt chuyển đúng trang", async () => {
    const { router } = setupLayout(["15.1", "22.1"]);
    await waitForLayout();
    userEvent.click(screen.getByRole("button", { name: "Cài đặt" }));

    userEvent.click(menuLink("Danh mục"));

    expect(await screen.findByText("Nội dung Danh mục")).toBeVisible();
    expect(router.state.location.pathname).toBe("/settings/categories");
  });

  test("Quản lý người dùng với quyền 14.1 dẫn tới danh sách tài khoản thật", async () => {
    const { router } = setupLayout(["14.1"]);
    await waitForLayout();
    userEvent.click(screen.getByRole("button", { name: "Cài đặt" }));

    userEvent.click(menuLink("Quản lý người dùng"));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/settings/users/accounts"),
    );
    expect(await screen.findByRole("table")).toBeVisible();
  });

  test("gõ thẳng đường dẫn khi không có quyền thì sang /403", async () => {
    const { router } = setupLayout(["1.1"], "/settings/users/accounts");

    expect(await screen.findByText("Trang không có quyền")).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });
});

describe("MainScreen: Breadcrumb trong Header", () => {
  test("trang Danh sách người dùng hiện đủ đường dẫn Cài đặt > Quản lý người dùng > Tài khoản quản trị", async () => {
    setupLayout(["14.1"], "/settings/users/accounts");
    await screen.findByRole("table");

    expect(screen.getByRole("link", { name: "Cài đặt" })).toHaveAttribute(
      "href",
      "/settings/categories",
    );
    expect(
      screen.getAllByText("Tài khoản quản trị").length,
    ).toBeGreaterThanOrEqual(2);
    const userLinks = screen.getAllByRole("link", {
      name: "Quản lý người dùng",
    });
    expect(userLinks[userLinks.length - 1]).toHaveAttribute(
      "href",
      "/settings/users",
    );
  });

  test("breadcrumb của trang thêm tài khoản có thể quay lại danh sách", async () => {
    const { router } = setupLayout(
      ["14.1", "14.4"],
      "/settings/users/accounts/create",
    );
    await screen.findByRole("button", { name: "Thêm" });

    const links = screen.getAllByRole("link", { name: "Tài khoản quản trị" });
    userEvent.click(links[links.length - 1]);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/settings/users/accounts"),
    );
  });
});

describe("MainScreen: Sidebar thu gọn trên màn hình nhỏ", () => {
  test("mặc định đóng, bấm nút menu thì mở và nút Đóng menu thì đóng lại", async () => {
    setupLayout(["1.1"]);
    const hamburger = await waitForLayout();
    const sidebar = screen.getByRole("complementary");
    expect(sidebar).not.toHaveClass("open");

    userEvent.click(hamburger);
    expect(sidebar).toHaveClass("open");

    userEvent.click(screen.getByRole("button", { name: "Đóng menu" }));
    expect(sidebar).not.toHaveClass("open");
  });

  test("nút menu bật tắt luân phiên", async () => {
    setupLayout(["1.1"]);
    const hamburger = await waitForLayout();
    const sidebar = screen.getByRole("complementary");

    userEvent.click(hamburger);
    userEvent.click(hamburger);

    expect(sidebar).not.toHaveClass("open");
  });

  test("chọn một mục menu thì Sidebar tự đóng sau khi chuyển trang", async () => {
    setupLayout(ALL_MAIN_PERMS);
    const hamburger = await waitForLayout();
    const sidebar = screen.getByRole("complementary");
    userEvent.click(hamburger);
    expect(sidebar).toHaveClass("open");

    userEvent.click(menuLink("Hoạt động"));

    expect(await screen.findByText("Nội dung Hoạt động")).toBeVisible();
    expect(sidebar).not.toHaveClass("open");
  });

  test("mở hồ sơ từ Header cũng đóng Sidebar đang mở", async () => {
    setupLayout(["1.1"]);
    const hamburger = await waitForLayout();
    const sidebar = screen.getByRole("complementary");
    userEvent.click(hamburger);

    userEvent.click(
      screen.getByRole("button", { name: "Mở hồ sơ Nguyễn Văn Kiểm" }),
    );

    await screen.findByText("Nội dung Hồ sơ");
    expect(sidebar).not.toHaveClass("open");
  });

  test("vuốt từ trái sang phải bên trong màn hình mở Sidebar và vuốt sang trái để đóng trên Mobile/Tablet", async () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({
      matches: query === MEDIA_QUERIES.tabletAndMobile,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }));

    try {
      setupLayout(["1.1"]);
      await waitForLayout();
      const sidebar = screen.getByRole("complementary");
      expect(sidebar).not.toHaveClass("open");

      // Vuốt từ vùng an toàn trong màn hình (>= 24px, không đụng rìa Back điện thoại)
      fireEvent.touchStart(document.body, {
        touches: [{ clientX: 60, clientY: 200 }],
      });
      fireEvent.touchMove(document.body, {
        touches: [{ clientX: 80, clientY: 202 }],
      });
      fireEvent.touchMove(document.body, {
        touches: [{ clientX: 200, clientY: 204 }],
      });
      fireEvent.touchEnd(document.body, {
        changedTouches: [{ clientX: 200, clientY: 204 }],
      });

      expect(sidebar).toHaveClass("open");

      // Vuốt sang trái để đóng lại
      fireEvent.touchStart(sidebar, {
        touches: [{ clientX: 200, clientY: 200 }],
      });
      fireEvent.touchMove(sidebar, {
        touches: [{ clientX: 185, clientY: 201 }],
      });
      fireEvent.touchMove(sidebar, {
        touches: [{ clientX: 60, clientY: 202 }],
      });
      fireEvent.touchEnd(sidebar, {
        changedTouches: [{ clientX: 60, clientY: 202 }],
      });

      expect(sidebar).not.toHaveClass("open");
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  test("không giành thao tác rìa Back điện thoại, vuốt dọc hoặc kích hoạt ở Desktop", async () => {
    const originalMatchMedia = window.matchMedia;
    let isSmallViewport = true;
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({
      matches: isSmallViewport && query === MEDIA_QUERIES.tabletAndMobile,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }));

    try {
      setupLayout(["1.1"]);
      await waitForLayout();
      const sidebar = screen.getByRole("complementary");

      // Sát rìa trái màn hình (< 24px): chừa lại cho cử chỉ Quay lại của điện thoại
      fireEvent.touchStart(document.body, {
        touches: [{ clientX: 10, clientY: 200 }],
      });
      fireEvent.touchMove(document.body, {
        touches: [{ clientX: 140, clientY: 202 }],
      });
      fireEvent.touchEnd(document.body, {
        changedTouches: [{ clientX: 140, clientY: 202 }],
      });
      expect(sidebar).not.toHaveClass("open");

      // Vuốt theo chiều dọc
      fireEvent.touchStart(document.body, {
        touches: [{ clientX: 80, clientY: 200 }],
      });
      fireEvent.touchMove(document.body, {
        touches: [{ clientX: 88, clientY: 260 }],
      });
      fireEvent.touchEnd(document.body, {
        changedTouches: [{ clientX: 88, clientY: 260 }],
      });
      expect(sidebar).not.toHaveClass("open");

      // Màn hình Desktop (>= 1200px)
      isSmallViewport = false;
      fireEvent.touchStart(document.body, {
        touches: [{ clientX: 80, clientY: 200 }],
      });
      fireEvent.touchMove(document.body, {
        touches: [{ clientX: 220, clientY: 202 }],
      });
      fireEvent.touchEnd(document.body, {
        changedTouches: [{ clientX: 220, clientY: 202 }],
      });
      expect(sidebar).not.toHaveClass("open");
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});

describe("MainScreen: thanh hành động chung", () => {
  test("trang không đặt hành động thì không có thanh hành động", async () => {
    setupLayout(["1.1"]);
    await waitForLayout();

    expect(screen.getAllByRole("complementary")).toHaveLength(1);
  });

  test("trang đặt hành động thì hiện nút và bấm gọi đúng hàm của trang", async () => {
    const onAdd = jest.fn();
    const actions: PageAction[] = [{ type: "add", onClick: onAdd }];
    const { router } = setupLayout(["1.1"], "/", {}, [
      {
        path: "with-actions",
        element: <ActionPage actions={actions} label="Trang có hành động" />,
      },
    ]);
    await waitForLayout();
    await act(async () => {
      await router.navigate("/with-actions");
    });
    await screen.findByText("Trang có hành động");

    userEvent.click(await screen.findByRole("button", { name: "Thêm mới" }));

    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  test("hiện đủ nhiều nút theo thứ tự trang đặt và dùng được nhãn tùy chỉnh", async () => {
    const actions: PageAction[] = [
      { type: "add", text: "Thêm tài khoản" },
      { type: "export" },
      { type: "delete" },
    ];
    const { router } = setupLayout(["1.1"], "/", {}, [
      {
        path: "with-actions",
        element: <ActionPage actions={actions} label="Trang có hành động" />,
      },
    ]);
    await waitForLayout();
    await act(async () => {
      await router.navigate("/with-actions");
    });
    await screen.findByText("Trang có hành động");

    expect(
      await screen.findByRole("button", { name: "Thêm tài khoản" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Xuất file (.csv)" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Xóa" })).toBeVisible();
  });

  test("rời trang có hành động sang trang khác thì thanh hành động biến mất", async () => {
    const actions: PageAction[] = [{ type: "add" }];
    const { router } = setupLayout(ALL_MAIN_PERMS, "/", {}, [
      {
        path: "with-actions",
        element: <ActionPage actions={actions} label="Trang có hành động" />,
      },
    ]);
    await waitForLayout();
    await act(async () => {
      await router.navigate("/with-actions");
    });
    await screen.findByRole("button", { name: "Thêm mới" });

    userEvent.click(menuLink("Câu lạc bộ"));

    await screen.findByText("Nội dung Câu lạc bộ");
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Thêm mới" }),
      ).not.toBeInTheDocument(),
    );
  });

  test("nút gạt trên Header chuyển đổi qua lại giữa theme Cam (Alta) và Đỏ HCA", async () => {
    setupLayout(ALL_MAIN_PERMS, "/");
    await waitForLayout();

    const themeSwitch = await screen.findByRole("switch", {
      name: /Chuyển đổi giao diện màu Cam và Đỏ HCA/i,
    });
    expect(themeSwitch).toHaveAttribute("aria-checked", "false");
    expect(document.documentElement).toHaveAttribute("data-theme", "alta");
    expect(
      screen.getByAltText("Hội Tin học TP.HCM (HCA)"),
    ).toBeInTheDocument();

    userEvent.click(themeSwitch);
    await waitFor(() =>
      expect(themeSwitch).toHaveAttribute("aria-checked", "true"),
    );
    expect(document.documentElement).toHaveAttribute("data-theme", "hca");
    expect(localStorage.getItem("hca-member-theme")).toBe("hca");
    expect(
      screen.getByAltText("Hội Tin học TP.HCM (HCA)"),
    ).toBeInTheDocument();

    userEvent.click(themeSwitch);
    await waitFor(() =>
      expect(themeSwitch).toHaveAttribute("aria-checked", "false"),
    );
    expect(document.documentElement).toHaveAttribute("data-theme", "alta");
    expect(localStorage.getItem("hca-member-theme")).toBe("alta");
    expect(
      screen.getByAltText("Hội Tin học TP.HCM (HCA)"),
    ).toBeInTheDocument();
  });
});
