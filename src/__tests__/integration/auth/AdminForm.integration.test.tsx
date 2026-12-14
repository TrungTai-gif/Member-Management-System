import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { initialAdminAccounts } from "../../../mocks/data/adminAccount.mock";
import type { AdminAccountBackendDto } from "../../../mocks/data/adminAccount.mock";
import { initialRoles } from "../../../mocks/data/role.mock";
import { server } from "../../../mocks/server";
import { userRoutes } from "../../../routers/userRoutes";
import type { CurrentUser } from "../../../types/auth";
import {
  mountMainLayoutRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));
jest.setTimeout(15000);

setupMswServer();

const ACCOUNTS_PATH = "/settings/users/accounts";
const ACCOUNTS_API = "/api/AdminAccount";
const FORBIDDEN_PAGE = "Trang không có quyền";

const [ADMIN] = initialAdminAccounts;
const FINANCE_ROLE = initialRoles.find((r) => r.id === 5)!;
const MEMBER_ROLE = initialRoles.find((r) => r.id === 4)!;

const CREATE_PERMS = ["14.1", "14.4"];
const VIEW_PERMS = ["14.1"];
const EDIT_PERMS = ["14.1", "14.3"];

const NEW_PASSWORD = "MatKhau@2026";

const makeUser = (permisions: string[]): CurrentUser => ({
  fullName: "Người kiểm thử",
  username: "tester@alta.com.vn",
  permisions,
});

const setupForm = (permisions: string[], path: string) =>
  mountMainLayoutRoutes(userRoutes, [path], makeUser(permisions));

const accountPath = (username: string, suffix = "") =>
  `${ACCOUNTS_PATH}/${encodeURIComponent(username)}${suffix}`;

let sequence = 0;
const uniqueUsername = () => `kiemthu${Date.now()}${sequence++}@alta.com.vn`;

// Tạo sẵn tài khoản trên máy chủ mock với username riêng để các test không ảnh hưởng nhau.
const seedAccount = async (
  overrides: Partial<AdminAccountBackendDto> = {},
): Promise<AdminAccountBackendDto> => {
  const userName = overrides.userName ?? uniqueUsername();
  const body = {
    userName,
    fullName: "Tài Khoản Kiểm Thử",
    email: userName,
    phone: "0901234567",
    roleId: 4,
    isActive: true,
    password: "MatKhauCu@2026",
    ...overrides,
  };
  const response = await fetch(ACCOUNTS_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return response.json();
};

const fetchAccount = async (username: string) => {
  const response = await fetch(
    `${ACCOUNTS_API}/byusername/${encodeURIComponent(username)}`,
  );
  return response.ok
    ? ((await response.json()) as AdminAccountBackendDto)
    : null;
};

const countPosts = () => {
  const calls: string[] = [];
  server.events.on("request:start", ({ request }) => {
    if (request.method === "POST" && request.url.endsWith(ACCOUNTS_API)) {
      calls.push(request.url);
    }
  });
  return calls;
};

const chooseRole = async (roleName: string) => {
  userEvent.click(screen.getByRole("button", { name: "Vai trò" }));
  userEvent.click(await screen.findByRole("option", { name: roleName }));
};

const fillCreateForm = async (
  username: string,
  overrides: Partial<Record<string, string>> = {},
) => {
  const values = {
    username,
    fullName: "Nguyễn Văn Mới",
    email: "nguyenvanmoi@alta.com.vn",
    phone: "0912345678",
    password: NEW_PASSWORD,
    confirm: NEW_PASSWORD,
    ...overrides,
  };
  userEvent.type(
    screen.getByPlaceholderText("Nhập tên đăng nhập"),
    values.username,
  );
  userEvent.type(
    screen.getByPlaceholderText("Nhập tên người dùng"),
    values.fullName,
  );
  userEvent.type(
    screen.getByPlaceholderText("Nhập email người dùng"),
    values.email,
  );
  userEvent.type(
    screen.getByPlaceholderText("Vui lòng nhập số điện thoại"),
    values.phone,
  );
  userEvent.type(screen.getByPlaceholderText("Nhập mật khẩu"), values.password);
  userEvent.type(
    screen.getByPlaceholderText("Vui lòng xác nhận mật khẩu"),
    values.confirm,
  );
  await chooseRole(FINANCE_ROLE.name);
  userEvent.click(screen.getByRole("radio", { name: "Đang hoạt động" }));
};

const clickSave = (name = "Thêm") =>
  userEvent.click(screen.getByRole("button", { name }));

const waitForEditForm = async () => {
  await screen.findByRole("button", { name: "Lưu" });
  await waitFor(() =>
    expect(screen.getByPlaceholderText("Nhập tên người dùng")).not.toHaveValue(
      "",
    ),
  );
};

beforeAll(() => {
  // jsdom không có Element.scrollTo, TabNavigation gọi hàm này khi mount.
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = jest.fn() as unknown as Element["scrollTo"];
  }
});

afterEach(() => {
  server.events.removeAllListeners();
  jest.restoreAllMocks();
});

describe("Form tài khoản: thêm mới - hiển thị và kiểm tra dữ liệu", () => {
  test("mở form thêm mới thấy các trường trống và danh sách vai trò lấy từ máy chủ", async () => {
    setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);

    expect(
      await screen.findByRole("heading", { name: "Thêm người dùng" }),
    ).toBeVisible();
    expect(screen.getByPlaceholderText("Nhập tên đăng nhập")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Thêm" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Hủy" })).toBeVisible();

    userEvent.click(screen.getByRole("button", { name: "Vai trò" }));
    await waitFor(() =>
      expect(screen.getAllByRole("option")).toHaveLength(initialRoles.length),
    );
    expect(
      screen.getByRole("option", { name: FINANCE_ROLE.name }),
    ).toBeVisible();
  });

  test("bấm Thêm khi để trống toàn bộ hiện lỗi từng trường và không gọi API", async () => {
    const posts = countPosts();
    setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    clickSave();

    expect(
      await screen.findByText("Vui lòng nhập tên đăng nhập."),
    ).toBeVisible();
    expect(screen.getByText("Vui lòng nhập tên người dùng.")).toBeVisible();
    expect(screen.getByText("Vui lòng nhập email người dùng.")).toBeVisible();
    expect(screen.getByText("Vui lòng nhập số điện thoại.")).toBeVisible();
    expect(screen.getByText("Vui lòng chọn vai trò.")).toBeVisible();
    expect(screen.getByText("Vui lòng chọn trạng thái.")).toBeVisible();
    expect(screen.getByText("Vui lòng nhập mật khẩu.")).toBeVisible();
    expect(screen.getByText("Vui lòng xác nhận mật khẩu.")).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  test("tên đăng nhập có khoảng trắng bị báo lỗi ngay khi nhập", async () => {
    setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    userEvent.type(
      screen.getByPlaceholderText("Nhập tên đăng nhập"),
      "ten dang nhap",
    );

    expect(
      await screen.findByText("Tên đăng nhập không được chứa khoảng trắng."),
    ).toBeVisible();
  });

  test("email và số điện thoại sai định dạng bị báo lỗi", async () => {
    setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    userEvent.type(
      screen.getByPlaceholderText("Nhập email người dùng"),
      "khong-phai-email",
    );
    userEvent.type(
      screen.getByPlaceholderText("Vui lòng nhập số điện thoại"),
      "123",
    );

    expect(await screen.findAllByRole("alert")).toHaveLength(2);
  });

  test("ô số điện thoại chỉ nhận chữ số và tối đa 12 ký tự", async () => {
    setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    userEvent.type(
      screen.getByPlaceholderText("Vui lòng nhập số điện thoại"),
      "09ab12-34 5678901234",
    );

    expect(
      screen.getByPlaceholderText("Vui lòng nhập số điện thoại"),
    ).toHaveValue("091234567890");
  });

  test("mật khẩu dưới 8 ký tự và xác nhận không khớp đều bị chặn", async () => {
    const posts = countPosts();
    setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    userEvent.type(screen.getByPlaceholderText("Nhập mật khẩu"), "1234567");
    expect(
      await screen.findByText("Mật khẩu phải có ít nhất 8 ký tự"),
    ).toBeVisible();

    userEvent.clear(screen.getByPlaceholderText("Nhập mật khẩu"));
    userEvent.type(screen.getByPlaceholderText("Nhập mật khẩu"), NEW_PASSWORD);
    userEvent.type(
      screen.getByPlaceholderText("Vui lòng xác nhận mật khẩu"),
      `${NEW_PASSWORD}x`,
    );
    expect(
      await screen.findByText("Mật khẩu xác nhận không khớp."),
    ).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  test("hai ô mật khẩu mặc định bị che và nút con mắt chỉ đổi đúng ô của nó", async () => {
    setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });
    const password = screen.getByPlaceholderText("Nhập mật khẩu");
    const confirm = screen.getByPlaceholderText("Vui lòng xác nhận mật khẩu");
    expect(password).toHaveAttribute("type", "password");
    expect(confirm).toHaveAttribute("type", "password");

    userEvent.click(
      screen.getAllByRole("button", { name: "Hiện mật khẩu" })[0],
    );

    expect(password).toHaveAttribute("type", "text");
    expect(confirm).toHaveAttribute("type", "password");
  });

  test("nút Hủy quay về danh sách tài khoản", async () => {
    const { router } = setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Hủy" });

    userEvent.click(screen.getByRole("button", { name: "Hủy" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(ACCOUNTS_PATH),
    );
    await screen.findByRole("cell", { name: ADMIN.userName });
  });
});

describe("Form tài khoản: thêm mới - lưu", () => {
  test("thêm thành công lưu đúng dữ liệu, báo thành công và về danh sách có dòng mới", async () => {
    const username = uniqueUsername();
    const { router } = setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    await fillCreateForm(username);
    clickSave();

    expect(await screen.findByText("Thêm tài khoản thành công")).toBeVisible();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(ACCOUNTS_PATH),
    );
    expect(await screen.findByRole("cell", { name: username })).toBeVisible();
    expect(await fetchAccount(username)).toMatchObject({
      fullName: "Nguyễn Văn Mới",
      email: "nguyenvanmoi@alta.com.vn",
      phone: "0912345678",
      roleId: FINANCE_ROLE.id,
      isActive: true,
    });
  });

  test("chọn Ngưng hoạt động thì tài khoản mới được lưu ở trạng thái ngưng", async () => {
    const username = uniqueUsername();
    const { router } = setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    await fillCreateForm(username);
    userEvent.click(screen.getByRole("radio", { name: "Ngưng hoạt động" }));
    clickSave();

    await screen.findByText("Thêm tài khoản thành công");
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(ACCOUNTS_PATH),
    );
    await screen.findByRole("cell", { name: ADMIN.userName });
    expect(await fetchAccount(username)).toMatchObject({ isActive: false });
  });

  test("tên đăng nhập đã tồn tại bị máy chủ từ chối, hiện lỗi và ở lại form", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    const existing = await seedAccount();
    const { router } = setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    await fillCreateForm(existing.userName);
    clickSave();

    expect(await screen.findByText("Không thể thêm tài khoản.")).toBeVisible();
    expect(router.state.location.pathname).toBe(`${ACCOUNTS_PATH}/create`);
    expect(screen.getByRole("button", { name: "Thêm" })).toBeEnabled();
  });

  test("tên đăng nhập trùng nhưng khác hoa thường vẫn bị từ chối", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    const existing = await seedAccount();
    const { router } = setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    await fillCreateForm(existing.userName.toUpperCase());
    clickSave();

    expect(await screen.findByText("Không thể thêm tài khoản.")).toBeVisible();
    expect(router.state.location.pathname).toBe(`${ACCOUNTS_PATH}/create`);
  });

  test("máy chủ lỗi 500 hiện thông báo và cho phép bấm Thêm lại", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    server.use(
      http.post(ACCOUNTS_API, () =>
        HttpResponse.json({ message: "Internal" }, { status: 500 }),
      ),
    );
    const { router } = setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    await fillCreateForm(uniqueUsername());
    clickSave();

    expect(await screen.findByText("Không thể thêm tài khoản.")).toBeVisible();
    expect(router.state.location.pathname).toBe(`${ACCOUNTS_PATH}/create`);
    expect(screen.getByRole("button", { name: "Thêm" })).toBeEnabled();
  });

  test("bấm Thêm nhiều lần liên tiếp chỉ tạo một tài khoản", async () => {
    const username = uniqueUsername();
    const posts = countPosts();
    const { router } = setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });
    await fillCreateForm(username);

    clickSave();
    expect(screen.getByRole("button", { name: "Thêm" })).toBeDisabled();
    clickSave();
    clickSave();

    await screen.findByText("Thêm tài khoản thành công");
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(ACCOUNTS_PATH),
    );
    await screen.findByRole("cell", { name: ADMIN.userName });
    expect(posts).toHaveLength(1);
  });
});

describe("Form tài khoản: ảnh đại diện", () => {
  test("ô chọn ảnh có tên truy cập được để dùng với trình đọc màn hình", async () => {
    setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    expect(screen.getByLabelText("Chọn ảnh đại diện")).toBeInTheDocument();
  });

  test("chọn ảnh hợp lệ hiện ảnh xem trước và xóa được ảnh đã chọn", async () => {
    setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    userEvent.upload(
      screen.getByLabelText("Chọn ảnh đại diện"),
      new File(["anh"], "avatar.png", { type: "image/png" }),
    );

    expect(await screen.findByAltText("Ảnh đại diện đã chọn")).toBeVisible();

    userEvent.click(screen.getByRole("button", { name: "Xóa ảnh đại diện" }));

    expect(
      screen.queryByAltText("Ảnh đại diện đã chọn"),
    ).not.toBeInTheDocument();
  });

  test("chọn tệp không phải hình ảnh hiện lỗi và không hiện ảnh xem trước", async () => {
    setupForm(CREATE_PERMS, `${ACCOUNTS_PATH}/create`);
    await screen.findByRole("button", { name: "Thêm" });

    userEvent.upload(
      screen.getByLabelText("Chọn ảnh đại diện"),
      new File(["x"], "tai-lieu.pdf", { type: "application/pdf" }),
    );

    expect(
      await screen.findByText("Vui lòng chọn tệp hình ảnh hợp lệ."),
    ).toBeVisible();
    expect(
      screen.queryByAltText("Ảnh đại diện đã chọn"),
    ).not.toBeInTheDocument();
  });
});

describe("Form tài khoản: xem chi tiết", () => {
  test("hiện đủ thông tin chỉ đọc, không có ô mật khẩu", async () => {
    const account = await seedAccount({
      fullName: "Trần Thị Chi Tiết",
      roleId: MEMBER_ROLE.id,
      isActive: false,
    });
    setupForm(VIEW_PERMS, accountPath(account.userName));

    const fullName = await screen.findByRole("textbox", {
      name: "Tên người dùng",
    });
    expect(fullName).toHaveTextContent("Trần Thị Chi Tiết");
    expect(fullName).toHaveAttribute("aria-readonly", "true");
    expect(
      screen.getByRole("textbox", { name: "Tên đăng nhập" }),
    ).toHaveTextContent(account.userName);
    expect(
      screen.getByRole("textbox", { name: "Số điện thoại" }),
    ).toHaveTextContent("0901234567");
    expect(screen.getByRole("textbox", { name: "Vai trò" })).toHaveTextContent(
      MEMBER_ROLE.name,
    );
    expect(screen.getByText("Ngưng hoạt động")).toBeVisible();
    expect(
      screen.queryByPlaceholderText("Nhập mật khẩu mới"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Đóng" })).toBeVisible();
  });

  test("không có quyền 14.3 thì không thấy nút Chỉnh sửa", async () => {
    const account = await seedAccount();
    setupForm(VIEW_PERMS, accountPath(account.userName));
    await screen.findByRole("button", { name: "Đóng" });

    expect(
      screen.queryByRole("button", { name: "Chỉnh sửa" }),
    ).not.toBeInTheDocument();
  });

  test("nút Đóng quay về danh sách", async () => {
    const account = await seedAccount();
    const { router } = setupForm(VIEW_PERMS, accountPath(account.userName));

    userEvent.click(await screen.findByRole("button", { name: "Đóng" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(ACCOUNTS_PATH),
    );
    await screen.findByRole("cell", { name: ADMIN.userName });
  });

  test("tài khoản không tồn tại hiện thông báo không tìm thấy và nút Quay lại", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    const { router } = setupForm(
      VIEW_PERMS,
      accountPath("khongco@alta.com.vn"),
    );

    expect(await screen.findByText(/Không tìm thấy tài khoản\./)).toBeVisible();
    expect(
      await screen.findByText("Không thể tải thông tin tài khoản"),
    ).toBeVisible();

    userEvent.click(screen.getByRole("button", { name: "Quay lại" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(ACCOUNTS_PATH),
    );
    await screen.findByRole("cell", { name: ADMIN.userName });
  });

  test("có quyền 14.3 bấm Chỉnh sửa chuyển sang trang sửa", async () => {
    const account = await seedAccount();
    const { router } = setupForm(EDIT_PERMS, accountPath(account.userName));

    userEvent.click(await screen.findByRole("button", { name: "Chỉnh sửa" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        accountPath(account.userName, "/edit"),
      ),
    );
    expect(await screen.findByRole("button", { name: "Lưu" })).toBeVisible();
  });
});

describe("Form tài khoản: chỉnh sửa", () => {
  test("tên đăng nhập không sửa được, mật khẩu mới là tùy chọn", async () => {
    const account = await seedAccount();
    setupForm(EDIT_PERMS, accountPath(account.userName, "/edit"));
    await waitForEditForm();

    expect(
      screen.getByRole("textbox", { name: "Tên đăng nhập" }),
    ).toHaveAttribute("aria-readonly", "true");
    expect(screen.getByPlaceholderText("Nhập mật khẩu mới")).toHaveValue("");
    expect(
      screen.queryByText("Vui lòng nhập mật khẩu mới."),
    ).not.toBeInTheDocument();
  });

  test("sửa họ tên, số điện thoại và vai trò rồi lưu thì dữ liệu được cập nhật", async () => {
    const account = await seedAccount();
    const { router } = setupForm(
      EDIT_PERMS,
      accountPath(account.userName, "/edit"),
    );
    await waitForEditForm();

    userEvent.clear(screen.getByPlaceholderText("Nhập tên người dùng"));
    userEvent.type(
      screen.getByPlaceholderText("Nhập tên người dùng"),
      "Tên Đã Sửa",
    );
    userEvent.clear(screen.getByPlaceholderText("Vui lòng nhập số điện thoại"));
    userEvent.type(
      screen.getByPlaceholderText("Vui lòng nhập số điện thoại"),
      "0988777666",
    );
    await chooseRole(FINANCE_ROLE.name);
    clickSave("Lưu");

    expect(
      await screen.findByText("Cập nhật thông tin tài khoản thành công!"),
    ).toBeVisible();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        accountPath(account.userName),
      ),
    );
    expect(await screen.findByText("Tên Đã Sửa")).toBeVisible();
    expect(await fetchAccount(account.userName)).toMatchObject({
      fullName: "Tên Đã Sửa",
      phone: "0988777666",
      roleId: FINANCE_ROLE.id,
    });
  });

  test("chuyển tài khoản sang Ngưng hoạt động và lưu thì trạng thái được cập nhật", async () => {
    const account = await seedAccount({ isActive: true });
    const { router } = setupForm(
      EDIT_PERMS,
      accountPath(account.userName, "/edit"),
    );
    await waitForEditForm();

    userEvent.click(screen.getByRole("radio", { name: "Ngưng hoạt động" }));
    clickSave("Lưu");

    await screen.findByText("Cập nhật thông tin tài khoản thành công!");
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        accountPath(account.userName),
      ),
    );
    expect(await screen.findByText("Tài Khoản Kiểm Thử")).toBeVisible();
    expect(await fetchAccount(account.userName)).toMatchObject({
      isActive: false,
    });
  });

  test("để trống mật khẩu khi lưu thì không gửi mật khẩu và giữ nguyên mật khẩu cũ", async () => {
    const account = await seedAccount({ password: "MatKhauCu@2026" });
    const { router } = setupForm(
      EDIT_PERMS,
      accountPath(account.userName, "/edit"),
    );
    await waitForEditForm();

    clickSave("Lưu");

    await screen.findByText("Cập nhật thông tin tài khoản thành công!");
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        accountPath(account.userName),
      ),
    );
    expect(await screen.findByText("Tài Khoản Kiểm Thử")).toBeVisible();
    expect(await fetchAccount(account.userName)).toMatchObject({
      password: "MatKhauCu@2026",
    });
  });

  test("nhập mật khẩu mới hợp lệ thì mật khẩu được đổi", async () => {
    const account = await seedAccount({ password: "MatKhauCu@2026" });
    const { router } = setupForm(
      EDIT_PERMS,
      accountPath(account.userName, "/edit"),
    );
    await waitForEditForm();

    userEvent.type(
      screen.getByPlaceholderText("Nhập mật khẩu mới"),
      NEW_PASSWORD,
    );
    userEvent.type(
      screen.getByPlaceholderText("Nhập lại mật khẩu mới"),
      NEW_PASSWORD,
    );
    clickSave("Lưu");

    await screen.findByText("Cập nhật thông tin tài khoản thành công!");
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        accountPath(account.userName),
      ),
    );
    expect(await screen.findByText("Tài Khoản Kiểm Thử")).toBeVisible();
    expect(await fetchAccount(account.userName)).toMatchObject({
      password: NEW_PASSWORD,
    });
  });

  test("nhập mật khẩu mới nhưng không nhập lại thì bị chặn và không gọi API cập nhật", async () => {
    const account = await seedAccount();
    const puts: string[] = [];
    server.events.on("request:start", ({ request }) => {
      if (request.method === "PUT") puts.push(request.url);
    });
    setupForm(EDIT_PERMS, accountPath(account.userName, "/edit"));
    await waitForEditForm();

    userEvent.type(
      screen.getByPlaceholderText("Nhập mật khẩu mới"),
      NEW_PASSWORD,
    );
    clickSave("Lưu");

    expect(
      await screen.findByText("Vui lòng nhập lại mật khẩu mới."),
    ).toBeVisible();
    expect(puts).toHaveLength(0);
  });

  test("mật khẩu mới dưới 8 ký tự hoặc nhập lại không khớp đều bị chặn", async () => {
    const account = await seedAccount();
    setupForm(EDIT_PERMS, accountPath(account.userName, "/edit"));
    await waitForEditForm();

    userEvent.type(screen.getByPlaceholderText("Nhập mật khẩu mới"), "1234567");
    expect(
      await screen.findByText("Mật khẩu phải có ít nhất 8 ký tự"),
    ).toBeVisible();

    userEvent.clear(screen.getByPlaceholderText("Nhập mật khẩu mới"));
    userEvent.type(
      screen.getByPlaceholderText("Nhập mật khẩu mới"),
      NEW_PASSWORD,
    );
    userEvent.type(
      screen.getByPlaceholderText("Nhập lại mật khẩu mới"),
      "khac-hoan-toan",
    );
    expect(
      await screen.findByText("Mật khẩu nhập lại không khớp."),
    ).toBeVisible();
  });

  test("xóa trống họ tên thì báo lỗi và không lưu", async () => {
    const account = await seedAccount();
    setupForm(EDIT_PERMS, accountPath(account.userName, "/edit"));
    await waitForEditForm();

    userEvent.clear(screen.getByPlaceholderText("Nhập tên người dùng"));
    clickSave("Lưu");

    expect(
      await screen.findAllByText("Vui lòng nhập tên người dùng."),
    ).not.toHaveLength(0);
    expect((await fetchAccount(account.userName))?.fullName).toBe(
      "Tài Khoản Kiểm Thử",
    );
  });

  test("bấm Hủy bỏ thay đổi và quay về trang xem với dữ liệu cũ", async () => {
    const account = await seedAccount();
    const { router } = setupForm(
      EDIT_PERMS,
      accountPath(account.userName, "/edit"),
    );
    await waitForEditForm();

    userEvent.clear(screen.getByPlaceholderText("Nhập tên người dùng"));
    userEvent.type(
      screen.getByPlaceholderText("Nhập tên người dùng"),
      "Không được lưu",
    );
    userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    const confirmDialog = await screen.findByRole("dialog");
    userEvent.click(within(confirmDialog).getByRole("button", { name: "Đồng ý" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        accountPath(account.userName),
      ),
    );
    expect(await screen.findByText("Tài Khoản Kiểm Thử")).toBeVisible();
    expect((await fetchAccount(account.userName))?.fullName).toBe(
      "Tài Khoản Kiểm Thử",
    );
  });

  test("máy chủ lỗi 500 khi lưu thì báo lỗi và ở lại trang sửa", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    const account = await seedAccount();
    server.use(
      http.put(`${ACCOUNTS_API}/:username`, () =>
        HttpResponse.json({ message: "Internal" }, { status: 500 }),
      ),
    );
    const { router } = setupForm(
      EDIT_PERMS,
      accountPath(account.userName, "/edit"),
    );
    await waitForEditForm();

    clickSave("Lưu");

    expect(
      await screen.findByText("Cập nhật thông tin tài khoản thất bại."),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe(
      accountPath(account.userName, "/edit"),
    );
    expect(screen.getByRole("button", { name: "Lưu" })).toBeEnabled();
  });

  test("không có quyền 14.3 mở thẳng trang sửa bị chuyển sang /403", async () => {
    const account = await seedAccount();
    const { router } = setupForm(
      VIEW_PERMS,
      accountPath(account.userName, "/edit"),
    );

    expect(await screen.findByText(FORBIDDEN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });

  test("tài khoản quản trị gốc vẫn mở được trang xem bằng username có ký tự @", async () => {
    setupForm(VIEW_PERMS, accountPath(ADMIN.userName));

    expect(await screen.findByText(ADMIN.fullName)).toBeVisible();
  });

  test("từ trang 2 danh sách vào chi tiết rồi sửa và Lưu quay về chi tiết, Đóng quay đúng trang 2", async () => {
    const account = await seedAccount();
    const listPageTwo = [
      ...initialAdminAccounts.slice(0, 6),
      ...Array.from(
        { length: Math.max(0, 6 - initialAdminAccounts.length) },
        (_, i) => ({
          ...account,
          userName: `fill${i}@alta.com.vn`,
          username: `fill${i}@alta.com.vn`,
          fullName: `Người điền ${i}`,
        }),
      ),
      account,
    ];
    server.use(
      http.get(ACCOUNTS_API, () => HttpResponse.json(listPageTwo)),
    );
    const { router } = setupForm(EDIT_PERMS, `${ACCOUNTS_PATH}?page=2`);
    await screen.findByRole("cell", { name: account.userName });

    const table = screen.getByRole("table");
    userEvent.click(
      within(table).getByRole("button", {
        name: `Xem tài khoản ${account.userName}`,
      }),
    );
    await screen.findByRole("button", { name: "Chỉnh sửa" });

    userEvent.click(screen.getByRole("button", { name: "Chỉnh sửa" }));
    await waitForEditForm();

    userEvent.clear(screen.getByPlaceholderText("Nhập tên người dùng"));
    userEvent.type(
      screen.getByPlaceholderText("Nhập tên người dùng"),
      "Tên Trang Hai",
    );
    clickSave("Lưu");

    await screen.findByText("Cập nhật thông tin tài khoản thành công!");
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        accountPath(account.userName),
      ),
    );
    expect(await screen.findByText("Tên Trang Hai")).toBeVisible();

    userEvent.click(screen.getByRole("button", { name: "Đóng" }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(ACCOUNTS_PATH),
    );
    expect(router.state.location.search).toBe("?page=2");
    expect(
      await screen.findByRole("cell", { name: account.userName }),
    ).toBeVisible();
  });
});

describe("Form tài khoản: Bảo mật 2FA & Reset 2FA", () => {
  test("tài khoản có twoFactorEnabled === false chỉ hiện nhãn Chưa bật 2FA ở form sửa và không có công tắc bật hộ", async () => {
    const account = await seedAccount();
    server.use(
      http.get(`${ACCOUNTS_API}/byusername/:username`, () =>
        HttpResponse.json({ ...account, twoFactorEnabled: false }),
      ),
    );

    setupForm(
      [...EDIT_PERMS, "13.3"],
      accountPath(account.userName, "/edit"),
    );
    await waitForEditForm();

    expect(screen.getByText("Chưa bật 2FA")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Reset 2FA" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("switch", { name: /2FA/i }),
    ).not.toBeInTheDocument();
  });

  test("tài khoản đích đang bật 2FA nhưng người dùng thiếu quyền 13.3 thì không thấy nút Reset 2FA", async () => {
    const account = await seedAccount();
    server.use(
      http.get(`${ACCOUNTS_API}/byusername/:username`, () =>
        HttpResponse.json({ ...account, twoFactorEnabled: true }),
      ),
    );

    setupForm(EDIT_PERMS, accountPath(account.userName, "/edit"));
    await waitForEditForm();

    expect(screen.getByText("Đã bật 2FA")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Reset 2FA" }),
    ).not.toBeInTheDocument();
  });

  test("chính tài khoản đang đăng nhập có quyền 13.3 và đang bật 2FA vẫn không thấy nút Reset 2FA", async () => {
    server.use(
      http.get(`${ACCOUNTS_API}/byusername/:username`, () =>
        HttpResponse.json({
          userName: "tester@alta.com.vn",
          username: "tester@alta.com.vn",
          fullName: "Người kiểm thử",
          email: "tester@alta.com.vn",
          phone: "0901234567",
          roleId: 4,
          role: 4,
          isActive: true,
          twoFactorEnabled: true,
          lastAccess: null,
          avatarUrl: null,
        }),
      ),
    );

    setupForm(
      [...EDIT_PERMS, "13.3"],
      accountPath("tester@alta.com.vn", "/edit"),
    );
    await waitForEditForm();

    expect(screen.getByText("Đã bật 2FA")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Reset 2FA" }),
    ).not.toBeInTheDocument();
  });

  test("có quyền 13.3: trang chi tiết ẩn nút Reset 2FA, chỉ hiện khi vào Chỉnh sửa và reset thành công", async () => {
    const account = await seedAccount();
    let resetUserName = "";
    server.use(
      http.get(`${ACCOUNTS_API}/byusername/:username`, () =>
        HttpResponse.json({ ...account, twoFactorEnabled: true }),
      ),
      http.post("/api/2fa/admin-reset/:userName", ({ params }) => {
        resetUserName = String(params.userName);
        return HttpResponse.json({
          userName: account.userName,
          twoFactorEnabled: false,
          message: "Đã đặt lại 2FA.",
        });
      }),
    );

    setupForm([...EDIT_PERMS, "13.3"], accountPath(account.userName));

    expect(await screen.findByText("Đã bật 2FA")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Reset 2FA" }),
    ).not.toBeInTheDocument();

    userEvent.click(screen.getByRole("button", { name: "Chỉnh sửa" }));
    await waitForEditForm();

    const resetBtn = screen.getByRole("button", { name: "Reset 2FA" });
    userEvent.click(resetBtn);

    const dialog = await screen.findByRole("dialog");
    userEvent.click(within(dialog).getByRole("button", { name: "Đồng ý" }));

    expect(
      await screen.findByText(`Đã đặt lại 2FA cho ${account.userName}.`),
    ).toBeVisible();
    expect(resetUserName).toBe(account.userName);
    expect(screen.getByText("Chưa bật 2FA")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Reset 2FA" }),
    ).not.toBeInTheDocument();
  });
});
