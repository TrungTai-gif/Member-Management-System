import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { initialAdminAccounts } from "../../../mocks/data/adminAccount.mock";
import type { AdminAccountBackendDto } from "../../../mocks/data/adminAccount.mock";
import { server } from "../../../mocks/server";
import { userRoutes } from "../../../routers/userRoutes";
import type { CurrentUser } from "../../../types/auth";
import {
  mountMainLayoutRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));

setupMswServer();

const ACCOUNTS_PATH = "/settings/users/accounts";
const ACCOUNTS_API = "/api/AdminAccount";
const FORBIDDEN_PAGE = "Trang không có quyền";

const [ADMIN, , , ACCOUNTING, INACTIVE] = initialAdminAccounts;

const VIEW_ONLY = ["14.1"];
const VIEW_AND_DELETE = ["14.1", "14.2"];
const VIEW_AND_CREATE = ["14.1", "14.4"];
const ROLES_AND_ACCOUNTS = ["13.1", "14.1"];

const makeUser = (permisions: string[]): CurrentUser => ({
  fullName: "Người kiểm thử",
  username: "tester@alta.com.vn",
  permisions,
});

const setupAccounts = (permisions: string[], path = ACCOUNTS_PATH) =>
  mountMainLayoutRoutes(userRoutes, [path], makeUser(permisions));

const makeAccount = (
  index: number,
  overrides: Partial<AdminAccountBackendDto> = {},
): AdminAccountBackendDto => {
  const userName = `nguoidung${String(index).padStart(2, "0")}@alta.com.vn`;
  return {
    userName,
    username: userName,
    fullName: `Người dùng ${index}`,
    email: userName,
    phone: "0900000000",
    roleId: 3,
    role: 3,
    isActive: true,
    lastAccess: null,
    avatarUrl: null,
    ...overrides,
  };
};

// Dựng lại GET và DELETE của máy chủ trên một danh sách riêng để test không làm đổi dữ liệu mock dùng chung.
const serveAccounts = (list: AdminAccountBackendDto[]) => {
  const store = [...list];
  const deleted: string[] = [];
  server.use(
    http.get(ACCOUNTS_API, () => HttpResponse.json(store)),
    http.delete(`${ACCOUNTS_API}/:username`, ({ params }) => {
      const username = String(params.username);
      deleted.push(username);
      const index = store.findIndex((a) => a.userName === username);
      if (index === -1)
        return new HttpResponse("Không tìm thấy", { status: 404 });
      store.splice(index, 1);
      return HttpResponse.json({ success: true, message: "Deleted" });
    }),
  );
  return { store, deleted };
};

const getTable = () => screen.findByRole("table");

const waitForAccounts = async () => {
  const table = await getTable();
  await within(table).findByText(ADMIN.userName);
  return table;
};

const dataRows = (table: HTMLElement) =>
  within(table).getAllByRole("row").slice(1);

const rowOf = (table: HTMLElement, username: string) => {
  const row = within(table)
    .getAllByRole("row")
    .find((r) => within(r).queryByText(username));
  if (!row) throw new Error(`Không thấy dòng của ${username}`);
  return row;
};

const chooseFilter = (label: string, option: string) => {
  userEvent.click(screen.getByLabelText(label));
  userEvent.click(screen.getByRole("option", { name: option }));
};

beforeAll(() => {
  // jsdom không có Element.scrollTo, TabNavigation gọi hàm này khi mount.
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = jest.fn() as unknown as Element["scrollTo"];
  }
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Tài khoản quản trị: hiển thị danh sách", () => {
  test("hiện đủ tài khoản kèm tên vai trò, trạng thái và STT", async () => {
    setupAccounts(VIEW_ONLY);

    const table = await waitForAccounts();

    expect(dataRows(table)).toHaveLength(initialAdminAccounts.length);
    const adminRow = rowOf(table, ADMIN.userName);
    expect(within(adminRow).getByText("Full Access")).toBeVisible();
    expect(within(adminRow).getByText("Đang hoạt động")).toBeVisible();
    expect(
      within(rowOf(table, ACCOUNTING.userName)).getByText(
        "Quản lý Tài chính & Hội phí",
      ),
    ).toBeVisible();
    expect(
      within(rowOf(table, INACTIVE.userName)).getByText("Ngưng hoạt động"),
    ).toBeVisible();
    expect(
      dataRows(table).map((r) => within(r).getAllByRole("cell")[0].textContent),
    ).toEqual(["1", "2", "3", "4", "5"]);
  });

  test("hiện trạng thái đang tải rồi mới hiện dữ liệu", async () => {
    server.use(
      http.get(ACCOUNTS_API, async () => {
        await delay(300);
        return HttpResponse.json(initialAdminAccounts);
      }),
    );
    setupAccounts(VIEW_ONLY);

    const table = await getTable();
    expect(within(table).getByText("Đang tải dữ liệu...")).toBeVisible();
    expect(await within(table).findByText(ADMIN.userName)).toBeVisible();
    expect(
      within(table).queryByText("Đang tải dữ liệu..."),
    ).not.toBeInTheDocument();
  });

  test("tài khoản chưa từng truy cập hiện Chưa có, tài khoản đã truy cập hiện ngày giờ", async () => {
    serveAccounts([
      makeAccount(1, { lastAccess: null }),
      makeAccount(2, { lastAccess: "2026-11-22T08:00:00Z" }),
    ]);
    setupAccounts(VIEW_ONLY);

    const table = await getTable();
    await within(table).findByText("nguoidung01@alta.com.vn");

    expect(
      within(rowOf(table, "nguoidung01@alta.com.vn")).getByText("Chưa có"),
    ).toBeVisible();
    expect(
      within(rowOf(table, "nguoidung02@alta.com.vn")).getByText(/22\/11\/2026/),
    ).toBeVisible();
  });

  test("máy chủ lỗi 500 hiện thông báo và trạng thái lỗi trong bảng", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    server.use(
      http.get(ACCOUNTS_API, () =>
        HttpResponse.json({ message: "Internal" }, { status: 500 }),
      ),
    );
    setupAccounts(VIEW_ONLY);

    const table = await getTable();

    expect(
      await within(table).findByText("Không thể tải dữ liệu"),
    ).toBeVisible();
    expect(
      await screen.findByText(
        "Không thể tải danh sách tài khoản. Vui lòng thử lại!",
      ),
    ).toBeVisible();
  });

  test("tải vai trò lỗi thì vẫn hiện tài khoản, cột vai trò để trống và có thông báo", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    server.use(
      http.get("/api/Role", () =>
        HttpResponse.json({ message: "Internal" }, { status: 500 }),
      ),
    );
    setupAccounts(VIEW_ONLY);

    const table = await waitForAccounts();

    expect(
      await screen.findByText("Không thể tải danh sách vai trò."),
    ).toBeVisible();
    expect(
      within(rowOf(table, ADMIN.userName)).queryByText("Full Access"),
    ).not.toBeInTheDocument();
    expect(dataRows(table)).toHaveLength(initialAdminAccounts.length);
  });
});

describe("Tài khoản quản trị: tìm kiếm và bộ lọc", () => {
  test("tìm theo họ tên, URL lưu từ khóa và bảng chỉ còn dòng khớp", async () => {
    const { router } = setupAccounts(VIEW_ONLY);
    const table = await waitForAccounts();

    userEvent.type(screen.getByPlaceholderText("Từ khóa"), "Thu Thảo");

    await waitFor(() => expect(dataRows(table)).toHaveLength(1), {
      timeout: 3000,
    });
    expect(
      within(rowOf(table, ACCOUNTING.userName)).getByText("Lê Thị Thu Thảo"),
    ).toBeVisible();
    expect(router.state.location.search).toContain("search=Thu+Th");
  });

  test("tìm theo tên vai trò", async () => {
    setupAccounts(VIEW_ONLY);
    const table = await waitForAccounts();

    userEvent.type(screen.getByPlaceholderText("Từ khóa"), "Full Access");

    await waitFor(() => expect(dataRows(table)).toHaveLength(3), {
      timeout: 3000,
    });
  });

  test("từ khóa không khớp hiện thông báo không có dữ liệu", async () => {
    setupAccounts(VIEW_ONLY);
    const table = await waitForAccounts();

    userEvent.type(screen.getByPlaceholderText("Từ khóa"), "khongcoai");

    expect(
      await within(table).findByText("Không có dữ liệu phù hợp"),
    ).toBeVisible();
  });

  test("lọc Ngưng hoạt động chỉ còn tài khoản bị vô hiệu hóa", async () => {
    const { router } = setupAccounts(VIEW_ONLY);
    const table = await waitForAccounts();

    chooseFilter("Trạng thái hoạt động", "Ngưng hoạt động");

    await waitFor(() => expect(dataRows(table)).toHaveLength(1), {
      timeout: 3000,
    });
    expect(
      within(rowOf(table, INACTIVE.userName)).getByText("Ngưng hoạt động"),
    ).toBeVisible();
    expect(router.state.location.search).toContain("status=inactive");
  });

  test("lọc Đang hoạt động loại tài khoản bị vô hiệu hóa", async () => {
    setupAccounts(VIEW_ONLY);
    const table = await waitForAccounts();

    chooseFilter("Trạng thái hoạt động", "Đang hoạt động");

    await waitFor(() => expect(dataRows(table)).toHaveLength(4));
    expect(
      within(table).queryByText(INACTIVE.userName),
    ).not.toBeInTheDocument();
  });

  test("lọc theo vai trò chỉ còn tài khoản của vai trò đó", async () => {
    setupAccounts(VIEW_ONLY);
    const table = await waitForAccounts();

    chooseFilter("Vai trò", "Quản lý Tài chính & Hội phí");

    await waitFor(() => expect(dataRows(table)).toHaveLength(1), {
      timeout: 3000,
    });
    expect(within(table).getByText(ACCOUNTING.userName)).toBeVisible();
  });

  test("kết hợp tìm kiếm và bộ lọc, chọn lại Tất cả thì trả về danh sách đầy đủ", async () => {
    setupAccounts(VIEW_ONLY);
    const table = await waitForAccounts();

    chooseFilter("Vai trò", "Full Access");
    userEvent.type(screen.getByPlaceholderText("Từ khóa"), "Nghi");
    await waitFor(() => expect(dataRows(table)).toHaveLength(1), {
      timeout: 3000,
    });

    userEvent.clear(screen.getByPlaceholderText("Từ khóa"));
    chooseFilter("Vai trò", "Tất cả");

    await waitFor(() =>
      expect(dataRows(table)).toHaveLength(initialAdminAccounts.length),
    );
  });

  test("mở thẳng URL có sẵn search và status thì áp dụng ngay khi tải", async () => {
    setupAccounts(VIEW_ONLY, `${ACCOUNTS_PATH}?status=inactive`);

    const table = await getTable();

    expect(await within(table).findByText(INACTIVE.userName)).toBeVisible();
    expect(dataRows(table)).toHaveLength(1);
  });
});

describe("Tài khoản quản trị: phân trang", () => {
  const fifteenAccounts = Array.from({ length: 15 }, (_, i) =>
    makeAccount(i + 1),
  );

  test("mỗi trang 6 dòng, sang trang 2 thì STT nối tiếp và URL có page=2", async () => {
    serveAccounts(fifteenAccounts);
    const { router } = setupAccounts(VIEW_ONLY);
    const table = await getTable();
    await within(table).findByText("nguoidung01@alta.com.vn");
    expect(dataRows(table)).toHaveLength(6);

    userEvent.click(screen.getByRole("button", { name: "2" }));

    expect(
      await within(table).findByText("nguoidung07@alta.com.vn"),
    ).toBeVisible();
    expect(dataRows(table)).toHaveLength(6);
    expect(
      within(dataRows(table)[0]).getAllByRole("cell")[0],
    ).toHaveTextContent("7");
    expect(router.state.location.search).toContain("page=2");
  });

  test("trang cuối hiện phần dư và page vượt quá tổng số trang được kéo về trang cuối", async () => {
    serveAccounts(fifteenAccounts);
    setupAccounts(VIEW_ONLY, `${ACCOUNTS_PATH}?page=99`);

    const table = await getTable();

    await within(table).findByText("nguoidung13@alta.com.vn");
    expect(dataRows(table)).toHaveLength(3);
    expect(screen.getByRole("button", { name: "3" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("lọc hoặc tìm kiếm khi đang ở trang 2 thì đưa về trang 1", async () => {
    serveAccounts(fifteenAccounts);
    const { router } = setupAccounts(VIEW_ONLY, `${ACCOUNTS_PATH}?page=2`);
    const table = await getTable();
    await within(table).findByText("nguoidung07@alta.com.vn");

    chooseFilter("Trạng thái hoạt động", "Đang hoạt động");

    await waitFor(() =>
      expect(router.state.location.search).not.toContain("page="),
    );
    expect(
      await within(table).findByText("nguoidung01@alta.com.vn"),
    ).toBeVisible();
  });
});

describe("Tài khoản quản trị: phân quyền trên giao diện", () => {
  test("chỉ có quyền xem: có nút chi tiết, không có nút xóa và không có nút thêm", async () => {
    setupAccounts(VIEW_ONLY);
    const table = await waitForAccounts();

    expect(
      within(table).getAllByRole("button", { name: /^Xem tài khoản / }),
    ).toHaveLength(initialAdminAccounts.length);
    expect(
      within(table).queryByRole("button", { name: /^Xóa tài khoản / }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Thêm tài khoản" }),
    ).not.toBeInTheDocument();
  });

  test("có quyền xóa: chỉ tài khoản ngưng hoạt động có nút xóa", async () => {
    setupAccounts(VIEW_AND_DELETE);
    const table = await waitForAccounts();

    const deleteButtons = within(table).getAllByRole("button", {
      name: /^Xóa tài khoản /,
    });
    expect(deleteButtons).toHaveLength(1);
    expect(
      within(rowOf(table, INACTIVE.userName)).getByRole("button", {
        name: `Xóa tài khoản ${INACTIVE.userName}`,
      }),
    ).toBeVisible();
    expect(
      within(rowOf(table, ADMIN.userName)).queryByRole("button", {
        name: /^Xóa tài khoản /,
      }),
    ).not.toBeInTheDocument();
  });

  test("thiếu quyền xóa thì tài khoản ngưng hoạt động cũng không có nút xóa", async () => {
    setupAccounts(VIEW_ONLY);
    const table = await waitForAccounts();

    expect(
      within(rowOf(table, INACTIVE.userName)).queryByRole("button", {
        name: /^Xóa tài khoản /,
      }),
    ).not.toBeInTheDocument();
  });

  test("có quyền thêm: nút Thêm tài khoản chuyển sang trang tạo mới", async () => {
    const { router } = setupAccounts(VIEW_AND_CREATE);
    await waitForAccounts();

    userEvent.click(
      await screen.findByRole("button", { name: "Thêm tài khoản" }),
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`${ACCOUNTS_PATH}/create`),
    );
    expect(
      await screen.findByRole("heading", { name: "Thêm người dùng" }),
    ).toBeVisible();
  });

  test("nút chi tiết mở đúng trang của tài khoản, username được mã hóa trong URL", async () => {
    const { router } = setupAccounts(VIEW_ONLY);
    const table = await waitForAccounts();

    userEvent.click(
      within(rowOf(table, ADMIN.userName)).getByRole("button", {
        name: `Xem tài khoản ${ADMIN.userName}`,
      }),
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        `${ACCOUNTS_PATH}/${encodeURIComponent(ADMIN.userName)}`,
      ),
    );
  });

  test("có cả quyền xem vai trò và tài khoản thì thấy hai tab", async () => {
    setupAccounts(ROLES_AND_ACCOUNTS);
    await waitForAccounts();

    expect(screen.getByRole("link", { name: "Quản lý vai trò" })).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Tài khoản quản trị" }),
    ).toBeVisible();
  });

  test("chỉ có quyền tài khoản thì tab Quản lý vai trò bị ẩn", async () => {
    setupAccounts(VIEW_ONLY);
    await waitForAccounts();

    expect(
      screen.getByRole("link", { name: "Tài khoản quản trị" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Quản lý vai trò" }),
    ).not.toBeInTheDocument();
  });
});

describe("Tài khoản quản trị: chặn truy cập theo quyền", () => {
  test("không có quyền 14.1 mở danh sách tài khoản bị chuyển sang /403", async () => {
    const { router } = setupAccounts(["13.1"]);

    expect(await screen.findByText(FORBIDDEN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });

  test("không có quyền 13.1 và 14.1 thì không vào được /settings/users", async () => {
    const { router } = setupAccounts(["1.1"], "/settings/users");

    expect(await screen.findByText(FORBIDDEN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });

  test("chỉ có quyền tài khoản thì /settings/users tự chuyển sang tab tài khoản", async () => {
    const { router } = setupAccounts(VIEW_ONLY, "/settings/users");

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(ACCOUNTS_PATH),
    );
    expect(router.state.historyAction).toBe("REPLACE");
    await waitForAccounts();
  });

  test("không có quyền 14.4 mở thẳng trang tạo tài khoản bị chuyển sang /403", async () => {
    const { router } = setupAccounts(VIEW_ONLY, `${ACCOUNTS_PATH}/create`);

    expect(await screen.findByText(FORBIDDEN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });

  test("không có quyền 14.3 mở thẳng trang sửa tài khoản bị chuyển sang /403", async () => {
    const { router } = setupAccounts(
      VIEW_ONLY,
      `${ACCOUNTS_PATH}/${encodeURIComponent(ADMIN.userName)}/edit`,
    );

    expect(await screen.findByText(FORBIDDEN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });
});

describe("Tài khoản quản trị: xóa tài khoản", () => {
  const accountsWithInactive = [
    makeAccount(1),
    makeAccount(2, { isActive: false }),
  ];
  const inactiveName = "nguoidung02@alta.com.vn";

  const openDeleteDialog = async () => {
    const table = await getTable();
    await within(table).findByText(inactiveName);
    userEvent.click(
      within(table).getByRole("button", {
        name: `Xóa tài khoản ${inactiveName}`,
      }),
    );
    return screen.findByRole("dialog");
  };

  test("bấm xóa hiện hộp thoại xác nhận nêu đúng tên tài khoản", async () => {
    serveAccounts(accountsWithInactive);
    setupAccounts(VIEW_AND_DELETE);

    const dialog = await openDeleteDialog();

    expect(dialog).toHaveTextContent(
      `Bạn có chắc chắn muốn xóa tài khoản "${inactiveName}" không?`,
    );
  });

  test("bấm Hủy hoặc Escape đóng hộp thoại và không gọi API xóa", async () => {
    const { deleted } = serveAccounts(accountsWithInactive);
    setupAccounts(VIEW_AND_DELETE);
    const dialog = await openDeleteDialog();

    userEvent.click(within(dialog).getByRole("button", { name: "Hủy" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await openDeleteDialog();
    userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    expect(deleted).toHaveLength(0);
    expect(within(await getTable()).getByText(inactiveName)).toBeVisible();
  });

  test("đồng ý xóa gọi DELETE đúng username, bỏ dòng khỏi bảng và hiện thông báo thành công", async () => {
    const { deleted } = serveAccounts(accountsWithInactive);
    setupAccounts(VIEW_AND_DELETE);
    const dialog = await openDeleteDialog();

    userEvent.click(within(dialog).getByRole("button", { name: "Đồng ý" }));

    expect(
      await screen.findByText(`Đã xóa tài khoản "${inactiveName}" thành công!`),
    ).toBeVisible();
    const table = await getTable();
    await waitFor(() =>
      expect(within(table).queryByText(inactiveName)).not.toBeInTheDocument(),
    );
    expect(deleted).toEqual([inactiveName]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("máy chủ từ chối xóa thì báo lỗi, đóng hộp thoại và giữ nguyên dòng", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    serveAccounts(accountsWithInactive);
    server.use(
      http.delete(`${ACCOUNTS_API}/:username`, () =>
        HttpResponse.json({ message: "Lỗi máy chủ" }, { status: 500 }),
      ),
    );
    setupAccounts(VIEW_AND_DELETE);
    const dialog = await openDeleteDialog();

    userEvent.click(within(dialog).getByRole("button", { name: "Đồng ý" }));

    expect(await screen.findByText("Xóa tài khoản thất bại.")).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(within(await getTable()).getByText(inactiveName)).toBeVisible();
  });

  test("bấm Đồng ý nhiều lần liên tiếp chỉ gửi một request xóa", async () => {
    const deleteCalls: string[] = [];
    serveAccounts(accountsWithInactive);
    server.use(
      http.delete(`${ACCOUNTS_API}/:username`, async ({ params }) => {
        deleteCalls.push(String(params.username));
        await delay(300);
        return HttpResponse.json({ success: true });
      }),
    );
    setupAccounts(VIEW_AND_DELETE);
    const dialog = await openDeleteDialog();
    const confirm = within(dialog).getByRole("button", { name: "Đồng ý" });

    userEvent.click(confirm);
    userEvent.click(confirm);
    userEvent.click(confirm);

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(deleteCalls).toHaveLength(1);
  });

  test("xóa dòng cuối của trang 2 thì tự lùi về trang 1", async () => {
    const list = [
      ...Array.from({ length: 6 }, (_, i) => makeAccount(i + 1)),
      makeAccount(7, { isActive: false }),
    ];
    serveAccounts(list);
    const { router } = setupAccounts(
      VIEW_AND_DELETE,
      `${ACCOUNTS_PATH}?page=2`,
    );
    const table = await getTable();
    await within(table).findByText("nguoidung07@alta.com.vn");
    userEvent.click(
      within(table).getByRole("button", {
        name: "Xóa tài khoản nguoidung07@alta.com.vn",
      }),
    );

    userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Đồng ý",
      }),
    );

    await waitFor(() =>
      expect(router.state.location.search).not.toContain("page="),
    );
    expect(
      await within(table).findByText("nguoidung01@alta.com.vn"),
    ).toBeVisible();
    expect(dataRows(table)).toHaveLength(6);
  });

  test("xóa xong rồi tải lại trang thì tài khoản không còn trên máy chủ", async () => {
    serveAccounts(accountsWithInactive);
    setupAccounts(VIEW_AND_DELETE);
    const dialog = await openDeleteDialog();
    userEvent.click(within(dialog).getByRole("button", { name: "Đồng ý" }));
    await screen.findByText(`Đã xóa tài khoản "${inactiveName}" thành công!`);

    const reload = await fetch(ACCOUNTS_API).then((r) => r.json());

    expect(reload.map((a: AdminAccountBackendDto) => a.userName)).not.toContain(
      inactiveName,
    );
  });
});
