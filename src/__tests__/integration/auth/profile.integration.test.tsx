import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { server } from "../../../mocks/server";
import Profile from "../../../pages/Profile/Profile";
import type { CurrentUser } from "../../../types/auth";
import {
  mountMainLayoutRoutes,
  seedAuthenticatedUser,
  setupMswServer,
} from "../../../utils/testIntegration";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));

setupMswServer();

const PROFILE_PATH = "/profile";
const PROFILE_API = "/api/AdminAccount/byusername/:username";
const UPDATE_API = "/api/AdminAccount/:username";
const LOGOUT_API = "/api/Authenticate/logout";
const USERNAME = "tester@alta.com.vn";
const SAVE_OK = "Cập nhật hồ sơ cá nhân thành công";
const SAVE_FAILED = "Cập nhật hồ sơ cá nhân thất bại";
const LOGOUT_MESSAGE = "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản không?";

const PROFILE = {
  userName: USERNAME,
  username: USERNAME,
  fullName: "Trần Văn Quản Trị",
  email: USERNAME,
  phone: "0912345678",
  roleId: 3,
  role: 3,
  roleName: "Full Access",
  isActive: true,
  avatar: null,
};

const makeUser = (overrides: Partial<CurrentUser> = {}): CurrentUser => ({
  fullName: PROFILE.fullName,
  username: USERNAME,
  roleName: PROFILE.roleName,
  permisions: [],
  ...overrides,
});

const setupProfile = (user: CurrentUser = makeUser()) =>
  mountMainLayoutRoutes(
    [
      {
        path: "profile",
        element: <Profile />,
        handle: {
          breadcrumbs: [
            { label: "Trang chủ", to: "/" },
            { label: "Thông tin cơ bản" },
          ],
        },
      },
    ],
    [PROFILE_PATH],
    user,
  );

type Fields = Record<string, string>;

const readFields = async (request: Request): Promise<Fields> => {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("multipart/form-data")) {
    const form = await request.formData();
    return Object.fromEntries(
      Array.from(form.entries(), ([key, value]) => [key, String(value)]),
    );
  }
  return (await request.json()) as Fields;
};

const serveProfile = (overrides: Partial<typeof PROFILE> = {}) => {
  const store = { ...PROFILE, ...overrides };
  const calls = { get: 0, put: [] as Fields[] };
  server.use(
    http.get(PROFILE_API, () => {
      calls.get += 1;
      return HttpResponse.json(store);
    }),
    http.put(UPDATE_API, async ({ request }) => {
      const fields = await readFields(request);
      calls.put.push(fields);
      store.fullName = fields.FullName ?? store.fullName;
      store.phone = fields.Phone ?? store.phone;
      return HttpResponse.json(store);
    }),
  );
  return { store, calls };
};

const field = (label: string) =>
  screen.getByRole("textbox", { name: new RegExp(`^${label}`) });

const waitForProfile = () => screen.findByText(PROFILE.phone);

const startEditing = async () => {
  await waitForProfile();
  userEvent.click(await screen.findByRole("button", { name: "Chỉnh sửa" }));
  await screen.findByRole("button", { name: "Lưu" });
};

const replaceText = (element: HTMLElement, value: string) => {
  userEvent.clear(element);
  userEvent.type(element, value);
};

const save = () => userEvent.click(screen.getByRole("button", { name: "Lưu" }));

const passwordInput = () => screen.getByLabelText("Mật khẩu");

const openLogoutDialog = async () => {
  await waitForProfile();
  userEvent.click(await screen.findByRole("button", { name: "Đăng xuất" }));
  return screen.findByRole("dialog");
};

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Hồ sơ cá nhân: hiển thị", () => {
  test("hiện thông tin hồ sơ tải từ máy chủ ở chế độ chỉ xem", async () => {
    serveProfile();
    setupProfile();

    expect(await waitForProfile()).toBeVisible();
    expect(field("Tên người dùng")).toHaveTextContent(PROFILE.fullName);
    expect(field("Tên đăng nhập")).toHaveTextContent(USERNAME);
    expect(field("Email")).toHaveTextContent(USERNAME);
    expect(field("Vai trò")).toHaveTextContent("Full Access");
    expect(screen.getByRole("button", { name: "Chỉnh sửa" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Đăng xuất" })).toBeVisible();
  });

  test("mật khẩu chỉ hiện dấu che và nút con mắt bị khóa khi chỉ xem", async () => {
    serveProfile();
    setupProfile();
    await waitForProfile();

    expect(passwordInput()).toHaveValue("********");
    expect(passwordInput()).toHaveAttribute("type", "password");
    expect(passwordInput()).toHaveAttribute("readonly");
    expect(
      screen.getByRole("button", { name: "Hiện mật khẩu" }),
    ).toBeDisabled();
  });

  test("nút đổi ảnh đại diện bị khóa khi chỉ xem", async () => {
    serveProfile();
    setupProfile();
    await waitForProfile();

    expect(
      screen.getByRole("button", { name: "Thay đổi ảnh đại diện" }),
    ).toBeDisabled();
  });

  test("tên trên header được cập nhật theo hồ sơ tải từ máy chủ", async () => {
    serveProfile();
    setupProfile(makeUser({ fullName: "Tên cũ trong cache" }));

    expect(
      await screen.findByRole("button", {
        name: `Mở hồ sơ ${PROFILE.fullName}`,
      }),
    ).toBeVisible();
  });

  test("người dùng không có quyền nào vẫn vào được trang hồ sơ của mình", async () => {
    serveProfile();
    const { router } = setupProfile(makeUser({ permisions: [] }));

    expect(await waitForProfile()).toBeVisible();
    expect(router.state.location.pathname).toBe(PROFILE_PATH);
  });

  test("tải hồ sơ lỗi 500 thì vẫn hiện tên và tên đăng nhập lấy từ phiên", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    server.use(
      http.get(PROFILE_API, () =>
        HttpResponse.json({ message: "Internal" }, { status: 500 }),
      ),
    );
    setupProfile();

    expect(
      await screen.findByRole("button", { name: "Chỉnh sửa" }),
    ).toBeVisible();
    expect(field("Tên người dùng")).toHaveTextContent(PROFILE.fullName);
    expect(field("Tên đăng nhập")).toHaveTextContent(USERNAME);
    expect(field("Số điện thoại")).toHaveTextContent("-");
  });

  test("tải hồ sơ lỗi 500 thì hiện thông báo lỗi cho người dùng", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    server.use(
      http.get(PROFILE_API, () =>
        HttpResponse.json({ message: "Internal" }, { status: 500 }),
      ),
    );
    setupProfile();

    expect(
      await screen.findByText("Không thể tải hồ sơ cá nhân. Vui lòng thử lại!"),
    ).toBeVisible();
  });

  test("khôi phục username từ /api/Authenticate/verify khi phiên cache bị thiếu username", async () => {
    serveProfile();
    seedAuthenticatedUser(makeUser({ username: undefined }));
    server.use(
      http.get("/api/Authenticate/verify", () =>
        HttpResponse.json({
          valid: true,
          status: true,
          username: USERNAME,
          fullName: PROFILE.fullName,
          roleName: PROFILE.roleName,
          permisions: [],
        }),
      ),
    );
    mountMainLayoutRoutes(
      [
        {
          path: "profile",
          element: <Profile />,
          handle: {
            breadcrumbs: [
              { label: "Trang chủ", to: "/" },
              { label: "Thông tin cơ bản" },
            ],
          },
        },
      ],
      [PROFILE_PATH],
    );

    expect(await waitForProfile()).toBeVisible();
    expect(field("Tên đăng nhập")).toHaveTextContent(USERNAME);
    expect(field("Email")).toHaveTextContent(USERNAME);
    expect(field("Vai trò")).toHaveTextContent("Full Access");
  });
});

describe("Hồ sơ cá nhân: chỉnh sửa", () => {
  test("bấm Chỉnh sửa mở ô nhập, hiện Lưu và Hủy, ẩn Chỉnh sửa và Đăng xuất", async () => {
    serveProfile();
    setupProfile();

    await startEditing();

    expect(screen.getByRole("button", { name: "Hủy" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Lưu" })).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Chỉnh sửa" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Đăng xuất" }),
    ).not.toBeInTheDocument();
    expect(field("Tên người dùng")).toHaveValue(PROFILE.fullName);
    expect(field("Số điện thoại")).toHaveValue(PROFILE.phone);
    expect(passwordInput()).toHaveValue("");
    expect(
      screen.getByRole("button", { name: "Thay đổi ảnh đại diện" }),
    ).toBeEnabled();
  });

  test("tên đăng nhập, email và vai trò vẫn chỉ đọc khi đang chỉnh sửa", async () => {
    serveProfile();
    setupProfile();
    await startEditing();

    expect(field("Tên đăng nhập")).toHaveAttribute("aria-readonly", "true");
    expect(field("Email")).toHaveAttribute("aria-readonly", "true");
    expect(field("Vai trò")).toHaveAttribute("aria-readonly", "true");
  });

  test("xóa trắng tên hiện lỗi và không gọi API", async () => {
    const { calls } = serveProfile();
    setupProfile();
    await startEditing();

    userEvent.clear(field("Tên người dùng"));
    save();

    expect(
      await screen.findByText("Vui lòng nhập tên người dùng."),
    ).toBeVisible();
    expect(calls.put).toHaveLength(0);
  });

  test("tên chỉ có khoảng trắng bị coi là chưa nhập", async () => {
    const { calls } = serveProfile();
    setupProfile();
    await startEditing();

    replaceText(field("Tên người dùng"), "   ");
    save();

    expect(
      await screen.findByText("Vui lòng nhập tên người dùng."),
    ).toBeVisible();
    expect(calls.put).toHaveLength(0);
  });

  test("xóa trắng số điện thoại hiện lỗi và không gọi API", async () => {
    const { calls } = serveProfile();
    setupProfile();
    await startEditing();

    userEvent.clear(field("Số điện thoại"));
    save();

    expect(
      await screen.findByText("Vui lòng nhập số điện thoại."),
    ).toBeVisible();
    expect(calls.put).toHaveLength(0);
  });

  test("ô số điện thoại chỉ nhận chữ số và tối đa 10 ký tự", async () => {
    serveProfile();
    setupProfile();
    await startEditing();

    replaceText(field("Số điện thoại"), "0a9b1c2d3e4f5g6h7i8j9");

    expect(field("Số điện thoại")).toHaveValue("0912345678");
  });

  test("số điện thoại sai định dạng bị chặn và không gọi API", async () => {
    const { calls } = serveProfile();
    setupProfile();
    await startEditing();

    replaceText(field("Số điện thoại"), "123");
    save();

    expect(
      await screen.findByText(/Số điện thoại Việt Nam không hợp lệ/),
    ).toBeVisible();
    expect(calls.put).toHaveLength(0);
  });

  test("mật khẩu mới ngắn hơn 8 ký tự bị chặn và không gọi API", async () => {
    const { calls } = serveProfile();
    setupProfile();
    await startEditing();

    userEvent.type(passwordInput(), "abc1234");
    save();

    expect(
      await screen.findByText("Mật khẩu phải có ít nhất 8 ký tự"),
    ).toBeVisible();
    expect(calls.put).toHaveLength(0);
  });

  test("lưu thành công gửi đúng thông tin, không gửi mật khẩu và cập nhật tên trên header", async () => {
    const { calls } = serveProfile();
    setupProfile();
    await startEditing();

    replaceText(field("Tên người dùng"), "  Nguyễn Văn Mới  ");
    replaceText(field("Số điện thoại"), "0987654321");
    save();

    expect(await screen.findByText(SAVE_OK)).toBeVisible();
    await waitFor(() => expect(calls.put).toHaveLength(1));
    expect(calls.put[0]).toMatchObject({
      UserName: USERNAME,
      FullName: "Nguyễn Văn Mới",
      Phone: "0987654321",
      Email: USERNAME,
      RoleId: "3",
      IsActive: "true",
    });
    expect(calls.put[0]).not.toHaveProperty("Password");
    expect(
      await screen.findByRole("button", { name: "Mở hồ sơ Nguyễn Văn Mới" }),
    ).toBeVisible();
    expect(
      await screen.findByRole("button", { name: "Chỉnh sửa" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Lưu" }),
    ).not.toBeInTheDocument();
    expect(field("Tên người dùng")).toHaveTextContent("Nguyễn Văn Mới");
  });

  test("nhập mật khẩu mới hợp lệ thì gửi lên và ô mật khẩu trở lại dấu che", async () => {
    const { calls } = serveProfile();
    setupProfile();
    await startEditing();

    userEvent.type(passwordInput(), "matkhaumoi1");
    save();

    expect(await screen.findByText(SAVE_OK)).toBeVisible();
    await waitFor(() => expect(calls.put).toHaveLength(1));
    expect(calls.put[0].Password).toBe("matkhaumoi1");
    await waitFor(() => expect(passwordInput()).toHaveValue("********"));
  });

  test("mật khẩu mới giữ nguyên khoảng trắng khi gửi lên", async () => {
    const { calls } = serveProfile();
    setupProfile();
    await startEditing();

    userEvent.type(passwordInput(), "  matkhau1  ");
    save();

    expect(await screen.findByText(SAVE_OK)).toBeVisible();
    await waitFor(() => expect(calls.put).toHaveLength(1));
    expect(calls.put[0].Password).toBe("  matkhau1  ");
  });

  test("để trống mật khẩu thì không gửi trường Password", async () => {
    const { calls } = serveProfile();
    setupProfile();
    await startEditing();

    replaceText(field("Tên người dùng"), "Tên khác");
    save();

    await screen.findByText(SAVE_OK);
    await waitFor(() => expect(calls.put).toHaveLength(1));
    expect(calls.put[0]).not.toHaveProperty("Password");
  });

  test("bấm Hủy khôi phục dữ liệu cũ, thoát chế độ sửa và không gọi API", async () => {
    const { calls } = serveProfile();
    setupProfile();
    await startEditing();
    replaceText(field("Tên người dùng"), "Tên chưa lưu");
    replaceText(field("Số điện thoại"), "0900000000");
    userEvent.type(passwordInput(), "matkhau-nhap-do");

    userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    const confirmDialog = await screen.findByRole("dialog");
    userEvent.click(within(confirmDialog).getByRole("button", { name: "Đồng ý" }));

    expect(
      await screen.findByRole("button", { name: "Chỉnh sửa" }),
    ).toBeVisible();
    expect(field("Tên người dùng")).toHaveTextContent(PROFILE.fullName);
    expect(field("Số điện thoại")).toHaveTextContent(PROFILE.phone);
    expect(passwordInput()).toHaveValue("********");
    expect(calls.put).toHaveLength(0);
  });

  test("nút con mắt chuyển ô mật khẩu mới giữa che và hiện", async () => {
    serveProfile();
    setupProfile();
    await startEditing();
    userEvent.type(passwordInput(), "matkhaumoi1");

    expect(passwordInput()).toHaveAttribute("type", "password");
    userEvent.click(screen.getByRole("button", { name: "Hiện mật khẩu" }));
    expect(passwordInput()).toHaveAttribute("type", "text");
    userEvent.click(screen.getByRole("button", { name: "Ẩn mật khẩu" }));
    expect(passwordInput()).toHaveAttribute("type", "password");
  });

  test("máy chủ từ chối thì báo lỗi và ở lại chế độ sửa giữ nguyên dữ liệu đã nhập", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    serveProfile();
    server.use(
      http.put(UPDATE_API, () =>
        HttpResponse.json({ message: "Lỗi máy chủ" }, { status: 500 }),
      ),
    );
    setupProfile();
    await startEditing();
    replaceText(field("Tên người dùng"), "Tên mới");

    save();

    expect(await screen.findByText(SAVE_FAILED)).toBeVisible();
    expect(screen.getByRole("button", { name: "Lưu" })).toBeEnabled();
    expect(field("Tên người dùng")).toHaveValue("Tên mới");
  });

  test("bấm Lưu nhiều lần liên tiếp chỉ gửi một request", async () => {
    const putCalls: Fields[] = [];
    serveProfile();
    server.use(
      http.put(UPDATE_API, async ({ request }) => {
        putCalls.push(await readFields(request));
        await delay(300);
        return HttpResponse.json(PROFILE);
      }),
    );
    setupProfile();
    await startEditing();
    const submit = screen.getByRole("button", { name: "Lưu" });

    userEvent.click(submit);
    userEvent.click(submit);
    userEvent.click(submit);

    expect(await screen.findByText(SAVE_OK)).toBeVisible();
    expect(putCalls).toHaveLength(1);
  });
});

describe("Hồ sơ cá nhân: đăng xuất", () => {
  test("bấm Đăng xuất hiện hộp thoại xác nhận", async () => {
    serveProfile();
    setupProfile();

    const dialog = await openLogoutDialog();

    expect(dialog).toHaveTextContent(LOGOUT_MESSAGE);
  });

  test("bấm Hủy đóng hộp thoại, ở lại trang hồ sơ và giữ phiên", async () => {
    const logoutCalls: string[] = [];
    serveProfile();
    server.use(
      http.post(LOGOUT_API, () => {
        logoutCalls.push("logout");
        return HttpResponse.json({ success: true });
      }),
    );
    const { router } = setupProfile();
    await openLogoutDialog();

    userEvent.click(screen.getByRole("button", { name: "Hủy" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(router.state.location.pathname).toBe(PROFILE_PATH);
    expect(logoutCalls).toHaveLength(0);
    expect(localStorage.getItem("currentUser")).not.toBeNull();
  });

  test("đồng ý đăng xuất gọi API, xóa phiên và chuyển về /login", async () => {
    const logoutCalls: string[] = [];
    serveProfile();
    server.use(
      http.post(LOGOUT_API, () => {
        logoutCalls.push("logout");
        return HttpResponse.json({ success: true });
      }),
    );
    const { router } = setupProfile();
    await openLogoutDialog();

    userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));

    expect(await screen.findByText("Trang đăng nhập")).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
    expect(logoutCalls).toHaveLength(1);
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("máy chủ lỗi 500 khi đăng xuất vẫn thoát phiên cục bộ và về /login", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    serveProfile();
    server.use(
      http.post(LOGOUT_API, () =>
        HttpResponse.json({ message: "Internal" }, { status: 500 }),
      ),
    );
    const { router } = setupProfile();
    await openLogoutDialog();

    userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));

    expect(await screen.findByText("Trang đăng nhập")).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("bấm Đồng ý nhiều lần liên tiếp chỉ gửi một request đăng xuất", async () => {
    const logoutCalls: string[] = [];
    serveProfile();
    server.use(
      http.post(LOGOUT_API, async () => {
        logoutCalls.push("logout");
        await delay(300);
        return HttpResponse.json({ success: true });
      }),
    );
    setupProfile();
    const dialog = await openLogoutDialog();
    const confirm = screen.getByRole("button", { name: "Đồng ý" });
    expect(dialog).toBeVisible();

    userEvent.click(confirm);
    userEvent.click(confirm);
    userEvent.click(confirm);

    expect(await screen.findByText("Trang đăng nhập")).toBeVisible();
    expect(logoutCalls).toHaveLength(1);
  });
});
