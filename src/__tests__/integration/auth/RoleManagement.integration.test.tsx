import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { initialRoles } from "../../../mocks/data/role.mock";
import type { RoleBackendDto } from "../../../mocks/data/role.mock";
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

const USERS_PATH = "/settings/users";
const ROLES_API = "/api/Role";
const FORBIDDEN_PAGE = "Trang không có quyền";
const HOME_GROUP = "Chức năng trang chủ";
const FEE_GROUP = "Chức năng hội phí";
const ROLE_GROUP = "Chức năng cài đặt - Quản lý vai trò";
const DUPLICATE_CODE = "Mã vai trò đã tồn tại, vui lòng chọn mã khác";
const REQUIRED_PERMISSION_MSG = "Vui lòng chọn ít nhất một quyền";

const VIEW_ONLY = ["13.1"];
const VIEW_AND_DELETE = ["13.1", "13.2"];
const VIEW_AND_CREATE = ["13.1", "13.4"];
const VIEW_AND_EDIT = ["13.1", "13.3"];

const makeUser = (permisions: string[]): CurrentUser => ({
  fullName: "Người kiểm thử",
  username: "tester@alta.com.vn",
  permisions,
});

const setupRoles = (permisions: string[], path = USERS_PATH) =>
  mountMainLayoutRoutes(userRoutes, [path], makeUser(permisions));

const makeRole = (
  id: number,
  overrides: Partial<RoleBackendDto> = {},
): RoleBackendDto => ({
  id,
  code: `VT${String(id).padStart(4, "0")}`,
  name: `Vai trò ${id}`,
  permisions: ["1.1"],
  ...overrides,
});

type JsonBody = Record<string, unknown>;

const serveRoles = (list: RoleBackendDto[]) => {
  const store = [...list];
  const calls = {
    list: 0,
    created: [] as JsonBody[],
    updated: [] as Array<{ id: number; body: JsonBody }>,
    deleted: [] as number[],
  };
  server.use(
    http.get(ROLES_API, () => {
      calls.list += 1;
      return HttpResponse.json(
        store.map((role) => ({ ...role, permissionIds: role.permisions })),
      );
    }),
    http.post(ROLES_API, async ({ request }) => {
      const body = (await request.json()) as JsonBody;
      calls.created.push(body);
      const role: RoleBackendDto = {
        id: Math.max(0, ...store.map((item) => item.id)) + 1,
        code: String(body.code).toUpperCase(),
        name: String(body.name),
        permisions: (body.permisions as string[]) ?? [],
      };
      store.push(role);
      return HttpResponse.json({ ...role, permissionIds: role.permisions });
    }),
    http.put(`${ROLES_API}/:id`, async ({ params, request }) => {
      const id = Number(params.id);
      const body = (await request.json()) as JsonBody;
      calls.updated.push({ id, body });
      const index = store.findIndex((item) => item.id === id);
      if (index === -1) {
        return new HttpResponse("Không tìm thấy vai trò", { status: 404 });
      }
      store[index] = {
        ...store[index],
        code: String(body.code).toUpperCase(),
        name: String(body.name),
        permisions: (body.permisions as string[]) ?? [],
      };
      return HttpResponse.json({
        ...store[index],
        permissionIds: store[index].permisions,
      });
    }),
    http.delete(ROLES_API, ({ request }) => {
      const roleId = Number(new URL(request.url).searchParams.get("roleId"));
      calls.deleted.push(roleId);
      const index = store.findIndex((item) => item.id === roleId);
      if (index === -1) {
        return new HttpResponse("Không tìm thấy vai trò để xóa", {
          status: 404,
        });
      }
      store.splice(index, 1);
      return HttpResponse.json(true);
    }),
  );
  return { store, calls };
};

const getTable = () => screen.findByRole("table");

const waitForRoles = async (firstCode = "VT0001") => {
  const table = await getTable();
  await within(table).findByText(firstCode);
  return table;
};

const dataRows = (table: HTMLElement) =>
  within(table).getAllByRole("row").slice(1);

const rowOf = (table: HTMLElement, code: string) => {
  const row = within(table)
    .getAllByRole("row")
    .find((item) => within(item).queryByText(code));
  if (!row) throw new Error(`Không thấy dòng của ${code}`);
  return row;
};

const waitForRoleList = async (calls: { list: number }) => {
  await waitFor(() => expect(calls.list).toBeGreaterThan(0));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
};

const nameInput = () => screen.getByPlaceholderText("Nhập tên vai trò");
const codeInput = () => screen.getByPlaceholderText("Nhập mã vai trò");
const groupOf = (name: string) => screen.getByRole("group", { name });
const permissionIn = (group: string, title: string) =>
  within(groupOf(group)).getByRole("checkbox", { name: title });
const selectAllIn = (group: string) => permissionIn(group, "Chọn tất cả");
const viewName = () => screen.findByRole("textbox", { name: /^Tên vai trò/ });
const viewCode = () => screen.getByRole("textbox", { name: /^Mã vai trò/ });

const confirmDelete = async (roleName: string) => {
  const table = await getTable();
  userEvent.click(
    await within(table).findByRole("button", {
      name: `Xóa vai trò ${roleName}`,
    }),
  );
  return screen.findByRole("dialog");
};

beforeAll(() => {
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = jest.fn() as unknown as Element["scrollTo"];
  }
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Quản lý vai trò: hiển thị danh sách", () => {
  test("hiện đủ vai trò kèm mã, tên và STT", async () => {
    setupRoles(VIEW_ONLY);

    const table = await waitForRoles();

    expect(dataRows(table)).toHaveLength(initialRoles.length);
    const row = rowOf(table, "VT0003");
    expect(within(row).getByText("Full Access")).toBeVisible();
    expect(within(row).getAllByRole("cell")[0]).toHaveTextContent("3");
  });

  test("hiện trạng thái đang tải rồi mới hiện dữ liệu", async () => {
    server.use(
      http.get(ROLES_API, async () => {
        await delay(300);
        return HttpResponse.json(initialRoles);
      }),
    );
    setupRoles(VIEW_ONLY);

    const table = await getTable();
    expect(within(table).getByText("Đang tải dữ liệu...")).toBeVisible();
    expect(await within(table).findByText("VT0001")).toBeVisible();
    expect(
      within(table).queryByText("Đang tải dữ liệu..."),
    ).not.toBeInTheDocument();
  });

  test("máy chủ lỗi 500 hiện thông báo và trạng thái lỗi trong bảng", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    server.use(
      http.get(ROLES_API, () =>
        HttpResponse.json({ message: "Internal" }, { status: 500 }),
      ),
    );
    setupRoles(VIEW_ONLY);

    const table = await getTable();

    expect(
      await within(table).findByText("Không thể tải dữ liệu"),
    ).toBeVisible();
    expect(
      await screen.findByText(
        "Không thể tải danh sách vai trò. Vui lòng thử lại!",
      ),
    ).toBeVisible();
  });
});

describe("Quản lý vai trò: tìm kiếm và phân trang", () => {
  test("tìm theo mã vai trò không phân biệt hoa thường", async () => {
    setupRoles(VIEW_ONLY);
    const table = await waitForRoles();

    userEvent.type(screen.getByPlaceholderText("Từ khóa"), "vt0004");

    await waitFor(() => expect(dataRows(table)).toHaveLength(1), {
      timeout: 3000,
    });
    expect(
      within(rowOf(table, "VT0004")).getByText("Quản lý Hội viên"),
    ).toBeVisible();
  });

  test("tìm theo tên không dấu vẫn khớp tên có dấu", async () => {
    setupRoles(VIEW_ONLY);
    const table = await waitForRoles();

    userEvent.type(screen.getByPlaceholderText("Từ khóa"), "hoi vien");

    await waitFor(() => expect(dataRows(table)).toHaveLength(1));
    expect(rowOf(table, "VT0004")).toBeVisible();
  });

  test("từ khóa không khớp hiện thông báo không có dữ liệu", async () => {
    setupRoles(VIEW_ONLY);
    const table = await waitForRoles();

    userEvent.type(screen.getByPlaceholderText("Từ khóa"), "khongcovaitro");

    expect(
      await within(table).findByText("Không có dữ liệu phù hợp"),
    ).toBeVisible();
  });

  test("mỗi trang 6 dòng, sang trang 2 thì STT nối tiếp và URL có page=2", async () => {
    serveRoles(Array.from({ length: 7 }, (_, i) => makeRole(i + 1)));
    const { router } = setupRoles(VIEW_ONLY);
    const table = await waitForRoles();
    expect(dataRows(table)).toHaveLength(6);

    userEvent.click(screen.getByRole("button", { name: "2" }));

    expect(await within(table).findByText("VT0007")).toBeVisible();
    expect(dataRows(table)).toHaveLength(1);
    expect(
      within(dataRows(table)[0]).getAllByRole("cell")[0],
    ).toHaveTextContent("7");
    expect(router.state.location.search).toContain("page=2");
  });
});

describe("Quản lý vai trò: phân quyền trên giao diện", () => {
  test("chỉ có quyền xem: có nút chi tiết, không có nút xóa và không có nút thêm", async () => {
    setupRoles(VIEW_ONLY);
    const table = await waitForRoles();

    expect(
      within(table).getAllByRole("button", { name: /^Xem vai trò / }),
    ).toHaveLength(initialRoles.length);
    expect(
      within(table).queryByRole("button", { name: /^Xóa vai trò / }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Thêm vai trò" }),
    ).not.toBeInTheDocument();
  });

  test("có quyền xóa thì mỗi dòng có nút xóa", async () => {
    setupRoles(VIEW_AND_DELETE);
    const table = await waitForRoles();

    expect(
      within(table).getAllByRole("button", { name: /^Xóa vai trò / }),
    ).toHaveLength(initialRoles.length);
  });

  test("có quyền thêm: nút Thêm vai trò chuyển sang trang tạo mới", async () => {
    const { router } = setupRoles(VIEW_AND_CREATE);
    await waitForRoles();

    userEvent.click(
      await screen.findByRole("button", { name: "Thêm vai trò" }),
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`${USERS_PATH}/create`),
    );
    expect(
      await screen.findByRole("heading", { name: "Thêm vai trò" }),
    ).toBeVisible();
  });

  test("nút xem mở đúng trang chi tiết của vai trò", async () => {
    const { router } = setupRoles(VIEW_ONLY);
    const table = await waitForRoles();

    userEvent.click(
      within(table).getByRole("button", {
        name: "Xem vai trò Full Access",
      }),
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`${USERS_PATH}/roles/3`),
    );
    expect(
      await screen.findByRole("heading", { name: "Chi tiết vai trò" }),
    ).toBeVisible();
  });
});

describe("Quản lý vai trò: chặn truy cập theo quyền", () => {
  test("không có quyền 13.4 mở thẳng trang tạo vai trò bị chuyển sang /403", async () => {
    const { router } = setupRoles(VIEW_ONLY, `${USERS_PATH}/create`);

    expect(await screen.findByText(FORBIDDEN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });

  test("không có quyền 13.3 mở thẳng trang sửa vai trò bị chuyển sang /403", async () => {
    const { router } = setupRoles(VIEW_ONLY, `${USERS_PATH}/roles/1/edit`);

    expect(await screen.findByText(FORBIDDEN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });

  test("không có quyền 13.1 mở thẳng trang chi tiết vai trò bị chuyển sang /403", async () => {
    const { router } = setupRoles(["14.1"], `${USERS_PATH}/roles/1`);

    expect(await screen.findByText(FORBIDDEN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });
});

describe("Quản lý vai trò: xóa vai trò", () => {
  const twoRoles = [makeRole(1), makeRole(2)];

  test("bấm xóa hiện hộp thoại xác nhận nêu đúng tên vai trò", async () => {
    serveRoles(twoRoles);
    setupRoles(VIEW_AND_DELETE);

    const dialog = await confirmDelete("Vai trò 2");

    expect(dialog).toHaveTextContent(
      'Bạn có chắc chắn muốn xóa vai trò "Vai trò 2" không?',
    );
  });

  test("bấm Hủy hoặc Escape đóng hộp thoại và không gọi API xóa", async () => {
    const { calls } = serveRoles(twoRoles);
    setupRoles(VIEW_AND_DELETE);
    const dialog = await confirmDelete("Vai trò 2");

    userEvent.click(within(dialog).getByRole("button", { name: "Hủy" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await confirmDelete("Vai trò 2");
    userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    expect(calls.deleted).toHaveLength(0);
    expect(within(await getTable()).getByText("VT0002")).toBeVisible();
  });

  test("đồng ý xóa gọi DELETE đúng roleId, bỏ dòng khỏi bảng và hiện thông báo thành công", async () => {
    const { calls } = serveRoles(twoRoles);
    setupRoles(VIEW_AND_DELETE);
    const dialog = await confirmDelete("Vai trò 2");

    userEvent.click(within(dialog).getByRole("button", { name: "Đồng ý" }));

    expect(await screen.findByText("Đã xóa vai trò thành công")).toBeVisible();
    const table = await getTable();
    await waitFor(() =>
      expect(within(table).queryByText("VT0002")).not.toBeInTheDocument(),
    );
    expect(calls.deleted).toEqual([2]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("máy chủ từ chối xóa thì báo lỗi, đóng hộp thoại và giữ nguyên dòng", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    serveRoles(twoRoles);
    server.use(
      http.delete(ROLES_API, () =>
        HttpResponse.json({ message: "Lỗi máy chủ" }, { status: 500 }),
      ),
    );
    setupRoles(VIEW_AND_DELETE);
    const dialog = await confirmDelete("Vai trò 2");

    userEvent.click(within(dialog).getByRole("button", { name: "Đồng ý" }));

    expect(await screen.findByText("Xóa vai trò thất bại")).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(within(await getTable()).getByText("VT0002")).toBeVisible();
  });

  test("bấm Đồng ý nhiều lần liên tiếp chỉ gửi một request xóa", async () => {
    const deleteCalls: string[] = [];
    serveRoles(twoRoles);
    server.use(
      http.delete(ROLES_API, async ({ request }) => {
        deleteCalls.push(new URL(request.url).searchParams.get("roleId") ?? "");
        await delay(300);
        return HttpResponse.json(true);
      }),
    );
    setupRoles(VIEW_AND_DELETE);
    const dialog = await confirmDelete("Vai trò 2");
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
    serveRoles(Array.from({ length: 7 }, (_, i) => makeRole(i + 1)));
    const { router } = setupRoles(VIEW_AND_DELETE, `${USERS_PATH}?page=2`);
    const table = await getTable();
    await within(table).findByText("VT0007");

    userEvent.click(
      within(table).getByRole("button", { name: "Xóa vai trò Vai trò 7" }),
    );
    userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Đồng ý",
      }),
    );

    await waitFor(() =>
      expect(router.state.location.search).not.toContain("page="),
    );
    expect(await within(table).findByText("VT0001")).toBeVisible();
    expect(dataRows(table)).toHaveLength(6);
  });
});

describe("Quản lý vai trò: thêm vai trò", () => {
  const createPath = `${USERS_PATH}/create`;

  test("mở form trống với đủ nhóm quyền và chưa chọn quyền nào", async () => {
    serveRoles([makeRole(1)]);
    setupRoles(VIEW_AND_CREATE, createPath);

    expect(
      await screen.findByRole("heading", { name: "Phân quyền" }),
    ).toBeVisible();
    expect(nameInput()).toHaveValue("");
    expect(codeInput()).toHaveValue("");
    expect(screen.getByRole("button", { name: "Thêm" })).toBeEnabled();
    screen
      .getAllByRole("checkbox")
      .forEach((checkbox) => expect(checkbox).not.toBeChecked());
  });

  test("gửi form trống hiện lỗi các trường bắt buộc và không gọi API", async () => {
    const { calls } = serveRoles([makeRole(1)]);
    setupRoles(VIEW_AND_CREATE, createPath);
    await waitForRoleList(calls);

    userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(await screen.findByText("Vui lòng nhập tên vai trò")).toBeVisible();
    expect(screen.getByText("Vui lòng nhập mã vai trò")).toBeVisible();
    expect(screen.getByText(REQUIRED_PERMISSION_MSG)).toBeVisible();
    expect(calls.created).toHaveLength(0);
  });

  test("tên chỉ có khoảng trắng bị coi là chưa nhập", async () => {
    const { calls } = serveRoles([makeRole(1)]);
    setupRoles(VIEW_AND_CREATE, createPath);
    await waitForRoleList(calls);

    userEvent.type(nameInput(), "   ");
    userEvent.type(codeInput(), "VT0100");
    userEvent.click(permissionIn(FEE_GROUP, "Xem danh sách"));
    userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(await screen.findByText("Vui lòng nhập tên vai trò")).toBeVisible();
    expect(calls.created).toHaveLength(0);
  });

  test("mã trùng vai trò có sẵn (không phân biệt hoa thường, khoảng trắng) bị chặn", async () => {
    const { calls } = serveRoles([makeRole(1)]);
    setupRoles(VIEW_AND_CREATE, createPath);
    await waitForRoleList(calls);

    userEvent.type(nameInput(), "Vai trò mới");
    userEvent.type(codeInput(), " vt0001 ");
    userEvent.click(permissionIn(FEE_GROUP, "Xem danh sách"));
    userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(await screen.findByText(DUPLICATE_CODE)).toBeVisible();
    expect(calls.created).toHaveLength(0);
  });

  test("không chọn quyền nào bị chặn, hiện lỗi và xóa lỗi ngay khi chọn quyền", async () => {
    const { calls } = serveRoles([makeRole(1)]);
    setupRoles(VIEW_AND_CREATE, createPath);
    await waitForRoleList(calls);

    userEvent.type(nameInput(), "Vai trò chưa phân quyền");
    userEvent.type(codeInput(), "VT0100");
    userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(await screen.findByText(REQUIRED_PERMISSION_MSG)).toBeVisible();
    expect(calls.created).toHaveLength(0);

    userEvent.click(permissionIn(FEE_GROUP, "Xem danh sách"));
    await waitFor(() =>
      expect(
        screen.queryByText(REQUIRED_PERMISSION_MSG),
      ).not.toBeInTheDocument(),
    );
  });

  test("Chọn tất cả của nhóm chuyển giữa chưa chọn, chọn một phần và chọn hết", async () => {
    const { calls } = serveRoles([makeRole(1)]);
    setupRoles(VIEW_AND_CREATE, createPath);
    await waitForRoleList(calls);

    userEvent.click(permissionIn(FEE_GROUP, "Xem danh sách"));
    expect(selectAllIn(FEE_GROUP)).toBePartiallyChecked();

    userEvent.click(permissionIn(FEE_GROUP, "Thêm hội phí"));
    expect(selectAllIn(FEE_GROUP)).toBeChecked();

    userEvent.click(permissionIn(FEE_GROUP, "Xem danh sách"));
    expect(selectAllIn(FEE_GROUP)).toBePartiallyChecked();

    userEvent.click(selectAllIn(FEE_GROUP));
    userEvent.click(selectAllIn(FEE_GROUP));
    expect(permissionIn(FEE_GROUP, "Xem danh sách")).not.toBeChecked();
    expect(permissionIn(FEE_GROUP, "Thêm hội phí")).not.toBeChecked();
  });

  test("tạo thành công gửi mã và tên đã cắt khoảng trắng cùng quyền đã chọn, rồi về danh sách", async () => {
    const { calls } = serveRoles([makeRole(1)]);
    const { router } = setupRoles(VIEW_AND_CREATE, createPath);
    await waitForRoleList(calls);

    userEvent.type(nameInput(), "  Kế toán trưởng  ");
    userEvent.type(codeInput(), " vt0100 ");
    userEvent.click(selectAllIn(FEE_GROUP));
    userEvent.click(permissionIn(ROLE_GROUP, "Xem danh sách vai trò"));
    userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(await screen.findByText("Thêm vai trò thành công")).toBeVisible();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(USERS_PATH),
    );
    expect(calls.created).toHaveLength(1);
    expect(calls.created[0]).toMatchObject({
      code: "vt0100",
      name: "Kế toán trưởng",
      permisions: ["8.1", "8.2", "13.1"],
    });
    const table = await getTable();
    expect(await within(table).findByText("VT0100")).toBeVisible();
    expect(within(table).getByText("Kế toán trưởng")).toBeVisible();
  });

  test("máy chủ từ chối thì báo lỗi và ở lại trang thêm", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    const { calls } = serveRoles([makeRole(1)]);
    server.use(
      http.post(ROLES_API, () =>
        HttpResponse.json(
          { message: "Mã vai trò đã tồn tại" },
          { status: 400 },
        ),
      ),
    );
    const { router } = setupRoles(VIEW_AND_CREATE, createPath);
    await waitForRoleList(calls);

    userEvent.type(nameInput(), "Vai trò mới");
    userEvent.type(codeInput(), "VT0100");
    userEvent.click(permissionIn(FEE_GROUP, "Xem danh sách"));
    userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(await screen.findByText("Thêm vai trò thất bại")).toBeVisible();
    expect(router.state.location.pathname).toBe(createPath);
    expect(nameInput()).toHaveValue("Vai trò mới");
  });

  test("bấm Thêm nhiều lần liên tiếp chỉ gửi một request", async () => {
    const { calls } = serveRoles([makeRole(1)]);
    const postCalls: JsonBody[] = [];
    server.use(
      http.post(ROLES_API, async ({ request }) => {
        postCalls.push((await request.json()) as JsonBody);
        await delay(300);
        return HttpResponse.json({
          id: 9,
          code: "VT0100",
          name: "Vai trò mới",
          permisions: ["8.1"],
          permissionIds: ["8.1"],
        });
      }),
    );
    setupRoles(VIEW_AND_CREATE, createPath);
    await waitForRoleList(calls);
    userEvent.type(nameInput(), "Vai trò mới");
    userEvent.type(codeInput(), "VT0100");
    userEvent.click(permissionIn(FEE_GROUP, "Xem danh sách"));
    const submit = screen.getByRole("button", { name: "Thêm" });

    userEvent.click(submit);
    userEvent.click(submit);
    userEvent.click(submit);

    expect(await screen.findByText("Thêm vai trò thành công")).toBeVisible();
    expect(postCalls).toHaveLength(1);
  });

  test("bấm Hủy quay về danh sách và không gọi API", async () => {
    const { calls } = serveRoles([makeRole(1)]);
    const { router } = setupRoles(VIEW_AND_CREATE, createPath);
    await waitForRoleList(calls);
    userEvent.type(nameInput(), "Vai trò nháp");

    userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    const confirmDialog = await screen.findByRole("dialog");
    userEvent.click(within(confirmDialog).getByRole("button", { name: "Đồng ý" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(USERS_PATH),
    );
    expect(calls.created).toHaveLength(0);
  });
});

describe("Quản lý vai trò: chi tiết vai trò", () => {
  const accountant = makeRole(2, {
    code: "VT0002",
    name: "Kế toán",
    permisions: ["1.1", "1.2", "13.1"],
  });
  const viewPath = `${USERS_PATH}/roles/2`;

  test("hiện đúng mã, tên và các quyền đã gán, tất cả chỉ để xem", async () => {
    serveRoles([makeRole(1), accountant]);
    setupRoles(VIEW_ONLY, viewPath);

    const name = await viewName();
    expect(name).toHaveTextContent("Kế toán");
    expect(name).toHaveAttribute("aria-readonly", "true");
    expect(viewCode()).toHaveTextContent("VT0002");
    expect(viewCode()).toHaveAttribute("aria-readonly", "true");
    expect(
      screen.queryByPlaceholderText("Nhập tên vai trò"),
    ).not.toBeInTheDocument();
    expect(permissionIn(HOME_GROUP, "Xem danh sách")).toBeChecked();
    expect(permissionIn(HOME_GROUP, "Tải tập tin")).toBeChecked();
    expect(permissionIn(HOME_GROUP, "Xóa hồ sơ")).not.toBeChecked();
    expect(selectAllIn(HOME_GROUP)).toBePartiallyChecked();
    expect(permissionIn(ROLE_GROUP, "Xem danh sách vai trò")).toBeChecked();
    screen
      .getAllByRole("checkbox")
      .forEach((checkbox) => expect(checkbox).toBeDisabled());
    expect(
      screen.queryByRole("button", { name: "Lưu" }),
    ).not.toBeInTheDocument();
  });

  test("thiếu quyền 13.3 thì không có nút Chỉnh sửa", async () => {
    serveRoles([makeRole(1), accountant]);
    setupRoles(VIEW_ONLY, viewPath);
    await viewName();

    expect(screen.getByRole("button", { name: "Đóng" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Chỉnh sửa" }),
    ).not.toBeInTheDocument();
  });

  test("có quyền 13.3 thì Chỉnh sửa chuyển sang trang sửa", async () => {
    serveRoles([makeRole(1), accountant]);
    const { router } = setupRoles(VIEW_AND_EDIT, viewPath);
    await viewName();

    userEvent.click(screen.getByRole("button", { name: "Chỉnh sửa" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`${viewPath}/edit`),
    );
    expect(
      await screen.findByRole("heading", { name: "Chỉnh sửa vai trò" }),
    ).toBeVisible();
  });

  test("bấm Đóng quay về danh sách vai trò", async () => {
    serveRoles([makeRole(1), accountant]);
    const { router } = setupRoles(VIEW_ONLY, viewPath);
    await viewName();

    userEvent.click(screen.getByRole("button", { name: "Đóng" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(USERS_PATH),
    );
  });

  test("vai trò không tồn tại hiện thông báo không tìm thấy", async () => {
    serveRoles([makeRole(1)]);
    setupRoles(VIEW_ONLY, `${USERS_PATH}/roles/999`);

    expect(await screen.findByText("Không tìm thấy vai trò.")).toBeVisible();
    expect(await screen.findByText("Không tìm thấy vai trò")).toBeVisible();
    expect(
      screen.queryByPlaceholderText("Nhập tên vai trò"),
    ).not.toBeInTheDocument();
  });
});

describe("Quản lý vai trò: chỉnh sửa vai trò", () => {
  const roles = [
    makeRole(1),
    makeRole(2, {
      code: "VT0002",
      name: "Kế toán",
      permisions: ["1.1", "1.2", "13.1"],
    }),
  ];
  const editPath = `${USERS_PATH}/roles/2/edit`;

  test("form được điền sẵn thông tin và quyền hiện tại", async () => {
    serveRoles(roles);
    setupRoles(VIEW_AND_EDIT, editPath);

    expect(await screen.findByDisplayValue("Kế toán")).toBeVisible();
    expect(codeInput()).toHaveValue("VT0002");
    expect(permissionIn(HOME_GROUP, "Tải tập tin")).toBeChecked();
    expect(permissionIn(HOME_GROUP, "Tải tập tin")).toBeEnabled();
    expect(screen.getByRole("button", { name: "Lưu" })).toBeEnabled();
  });

  test("đổi tên và bỏ một quyền rồi Lưu gửi PUT đúng và chuyển sang trang chi tiết", async () => {
    const { calls } = serveRoles(roles);
    const { router } = setupRoles(VIEW_AND_EDIT, editPath);
    await screen.findByDisplayValue("Kế toán");

    userEvent.clear(nameInput());
    userEvent.type(nameInput(), "Kế toán trưởng");
    userEvent.click(permissionIn(HOME_GROUP, "Tải tập tin"));
    userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(
      await screen.findByText("Cập nhật vai trò thành công"),
    ).toBeVisible();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`${USERS_PATH}/roles/2`),
    );
    expect(calls.updated).toHaveLength(1);
    expect(calls.updated[0].id).toBe(2);
    expect(calls.updated[0].body).toMatchObject({
      code: "VT0002",
      name: "Kế toán trưởng",
      permisions: ["1.1", "13.1"],
    });
    await waitFor(() =>
      expect(
        screen.getByRole("textbox", { name: /^Tên vai trò/ }),
      ).toHaveTextContent("Kế toán trưởng"),
    );
  });

  test("giữ nguyên mã của chính vai trò đang sửa không bị báo trùng", async () => {
    const { calls } = serveRoles(roles);
    setupRoles(VIEW_AND_EDIT, editPath);
    await screen.findByDisplayValue("Kế toán");

    userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(
      await screen.findByText("Cập nhật vai trò thành công"),
    ).toBeVisible();
    expect(screen.queryByText(DUPLICATE_CODE)).not.toBeInTheDocument();
    expect(calls.updated).toHaveLength(1);
  });

  test("đổi mã sang mã của vai trò khác bị chặn và không gọi API", async () => {
    const { calls } = serveRoles(roles);
    setupRoles(VIEW_AND_EDIT, editPath);
    await screen.findByDisplayValue("Kế toán");

    userEvent.clear(codeInput());
    userEvent.type(codeInput(), "vt0001");
    userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(await screen.findByText(DUPLICATE_CODE)).toBeVisible();
    expect(calls.updated).toHaveLength(0);
  });

  test("xóa trắng tên hiện lỗi và không gọi API", async () => {
    const { calls } = serveRoles(roles);
    setupRoles(VIEW_AND_EDIT, editPath);
    await screen.findByDisplayValue("Kế toán");

    userEvent.clear(nameInput());
    userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(await screen.findByText("Vui lòng nhập tên vai trò")).toBeVisible();
    expect(calls.updated).toHaveLength(0);
  });

  test("bỏ chọn hết quyền rồi bấm Lưu bị chặn và không gọi API", async () => {
    const { calls } = serveRoles(roles);
    setupRoles(VIEW_AND_EDIT, editPath);
    await screen.findByDisplayValue("Kế toán");

    userEvent.click(permissionIn(HOME_GROUP, "Xem danh sách"));
    userEvent.click(permissionIn(HOME_GROUP, "Tải tập tin"));
    userEvent.click(permissionIn(ROLE_GROUP, "Xem danh sách vai trò"));
    userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(await screen.findByText(REQUIRED_PERMISSION_MSG)).toBeVisible();
    expect(calls.updated).toHaveLength(0);
  });

  test("bấm Hủy bỏ thay đổi, về trang chi tiết và không gọi API", async () => {
    const { calls } = serveRoles(roles);
    const { router } = setupRoles(VIEW_AND_EDIT, editPath);
    await screen.findByDisplayValue("Kế toán");
    userEvent.clear(nameInput());
    userEvent.type(nameInput(), "Tên chưa lưu");

    userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    const confirmDialog = await screen.findByRole("dialog");
    userEvent.click(within(confirmDialog).getByRole("button", { name: "Đồng ý" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`${USERS_PATH}/roles/2`),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("textbox", { name: /^Tên vai trò/ }),
      ).toHaveTextContent(/^Kế toán$/),
    );
    expect(calls.updated).toHaveLength(0);
  });

  test("máy chủ từ chối thì báo lỗi và ở lại trang sửa", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    serveRoles(roles);
    server.use(
      http.put(`${ROLES_API}/:id`, () =>
        HttpResponse.json(
          { message: "Mã vai trò đã tồn tại ở vai trò khác" },
          { status: 400 },
        ),
      ),
    );
    const { router } = setupRoles(VIEW_AND_EDIT, editPath);
    await screen.findByDisplayValue("Kế toán");

    userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(await screen.findByText("Cập nhật vai trò thất bại")).toBeVisible();
    expect(router.state.location.pathname).toBe(editPath);
  });

  test("bấm Lưu nhiều lần liên tiếp chỉ gửi một request", async () => {
    serveRoles(roles);
    const putCalls: JsonBody[] = [];
    server.use(
      http.put(`${ROLES_API}/:id`, async ({ request }) => {
        putCalls.push((await request.json()) as JsonBody);
        await delay(300);
        return HttpResponse.json({
          id: 2,
          code: "VT0002",
          name: "Kế toán",
          permisions: ["1.1", "1.2", "13.1"],
          permissionIds: ["1.1", "1.2", "13.1"],
        });
      }),
    );
    setupRoles(VIEW_AND_EDIT, editPath);
    await screen.findByDisplayValue("Kế toán");
    const save = screen.getByRole("button", { name: "Lưu" });

    userEvent.click(save);
    userEvent.click(save);
    userEvent.click(save);

    expect(
      await screen.findByText("Cập nhật vai trò thành công"),
    ).toBeVisible();
    expect(putCalls).toHaveLength(1);
  });

  test("không hiển thị quyền xóa BCH (3.2) và tự loại bỏ 3.2 nếu vai trò cũ từ BE còn lưu", async () => {
    const { calls } = serveRoles([
      makeRole(1),
      makeRole(2, {
        code: "VT0002",
        name: "Quản lý BCH",
        permisions: ["3.1", "3.2", "3.3", "3.4"],
      }),
    ]);
    setupRoles(VIEW_AND_EDIT, editPath);
    await screen.findByDisplayValue("Quản lý BCH");

    const committeeGroup = screen.getByRole("group", {
      name: "Chức năng ban chấp hành",
    });
    expect(
      within(committeeGroup).queryByRole("checkbox", { name: /Xóa/i }),
    ).not.toBeInTheDocument();
    expect(
      within(committeeGroup).getByRole("checkbox", { name: "Xem danh sách" }),
    ).toBeChecked();
    expect(
      within(committeeGroup).getByRole("checkbox", { name: "Cập nhật BCH" }),
    ).toBeChecked();
    expect(
      within(committeeGroup).getByRole("checkbox", { name: "Thêm BCH" }),
    ).toBeChecked();
    expect(
      within(committeeGroup).getByRole("checkbox", { name: "Chọn tất cả" }),
    ).toBeChecked();

    userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(
      await screen.findByText("Cập nhật vai trò thành công"),
    ).toBeVisible();
    expect(calls.updated[0].body).toMatchObject({
      permisions: ["3.1", "3.3", "3.4"],
    });
  });
});