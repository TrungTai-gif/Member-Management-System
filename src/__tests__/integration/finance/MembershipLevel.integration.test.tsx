import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server } from "../../../mocks/server";
import { levelRoutes } from "../../../routers/levelRoutes";
import type {
  MemberTier,
  UpdateMemberTierRequest,
} from "../../../services/apiMemberTier";
import type { CurrentUser } from "../../../types/auth";
import {
  mountMainLayoutRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));

setupMswServer();

const LIST_PATH = "/settings/membership-levels";
const VIEW_ONLY = ["12.1"];
const VIEW_AND_EDIT = ["12.1", "12.2"];

const makeUser = (permisions: string[]): CurrentUser => ({
  fullName: "Người kiểm thử",
  username: "tester@alta.com.vn",
  permisions,
});

const TIERS: MemberTier[] = [
  {
    id: 1,
    code: "Standard",
    name: "Hội viên Tiêu chuẩn",
    annualFee: 5000000,
    description: "Hạng Tiêu chuẩn (5.000.000 đ/năm)",
    isActive: true,
  },
  {
    id: 2,
    code: "Premium",
    name: "Hội viên Cao cấp",
    annualFee: 20000000,
    description: null,
    isActive: false,
  },
];

const serveTiers = (initial: MemberTier[] = TIERS) => {
  const store = initial.map((item) => ({ ...item }));
  const calls = {
    updated: [] as Array<{ id: number; body: UpdateMemberTierRequest }>,
  };

  server.use(
    http.get("/api/MemberTier", ({ request }) => {
      const onlyActive =
        new URL(request.url).searchParams.get("onlyActive") !== "false";
      return HttpResponse.json(
        onlyActive ? store.filter((t) => t.isActive !== false) : store,
      );
    }),
    http.get("/api/MemberTier/:id", ({ params }) => {
      const found = store.find((t) => t.id === Number(params.id));
      return found ? HttpResponse.json(found) : new HttpResponse(null, { status: 404 });
    }),
    http.put("/api/MemberTier/:id", async ({ params, request }) => {
      const id = Number(params.id);
      const body = (await request.json()) as UpdateMemberTierRequest;
      calls.updated.push({ id, body });
      const idx = store.findIndex((t) => t.id === id);
      if (idx === -1) return new HttpResponse(null, { status: 404 });
      store[idx] = {
        ...store[idx],
        name: body.name ?? store[idx].name,
        annualFee: body.annualFee ?? store[idx].annualFee,
        description:
          body.description !== undefined
            ? body.description
            : store[idx].description,
        id,
      };
      return HttpResponse.json(store[idx]);
    }),
  );

  return { store, calls };
};

const setupLevels = (permisions: string[], path = LIST_PATH) =>
  mountMainLayoutRoutes(levelRoutes, [path], makeUser(permisions));

const dataRows = (table: HTMLElement) =>
  within(table).getAllByRole("row").slice(1);

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Hạng thành viên: danh sách & tìm kiếm", () => {
  test("hiển thị danh sách hạng thành viên và tìm kiếm theo từ khóa", async () => {
    serveTiers();
    setupLevels(VIEW_ONLY);

    const table = await screen.findByRole("table");
    expect(await within(table).findByText("Hội viên Tiêu chuẩn")).toBeVisible();
    expect(dataRows(table)).toHaveLength(2);
    expect(within(table).getByText("5.000.000")).toBeVisible();
    expect(within(table).getByText("Ngưng hoạt động")).toBeVisible();

    userEvent.type(screen.getByPlaceholderText("Từ khóa"), "Cao cấp");

    await waitFor(() => expect(dataRows(table)).toHaveLength(1), {
      timeout: 3000,
    });
    expect(within(table).getByText("Premium")).toBeVisible();
  });

  test("lỗi 500 hiện thông báo lỗi và không hiển thị nút Thử lại", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    server.use(
      http.get("/api/MemberTier", () =>
        HttpResponse.json({ message: "Server Error" }, { status: 500 }),
      ),
    );
    setupLevels(VIEW_ONLY);

    const table = await screen.findByRole("table");
    expect(
      await within(table).findByText(/Không thể tải dữ liệu/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Thử lại" }),
    ).not.toBeInTheDocument();
  });
});

describe("Hạng thành viên: chi tiết, chỉnh sửa & phân quyền", () => {
  test("chỉ có quyền 12.1 xem được chi tiết nhưng không thấy nút Chỉnh sửa", async () => {
    serveTiers();
    setupLevels(VIEW_ONLY, `${LIST_PATH}/1`);

    expect(
      await screen.findByRole("heading", { name: "Thông tin chi tiết" }),
    ).toBeVisible();
    expect(
      screen.getByRole("textbox", { name: "Tên hạng" }),
    ).toHaveTextContent("Hội viên Tiêu chuẩn");
    expect(screen.getByRole("textbox", { name: "Mã hạng" })).toHaveTextContent(
      "Standard",
    );
    expect(
      screen.getByRole("textbox", { name: "Mức phí phải nộp" }),
    ).toHaveTextContent("5.000.000");
    expect(screen.getByText("VNĐ/năm")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Chỉnh sửa" }),
    ).not.toBeInTheDocument();
  });

  test("chỉnh sửa hạng thành viên khóa mã hạng & trạng thái, kiểm tra annualFee > 0, lưu thành công và quay về trang chi tiết", async () => {
    const { calls } = serveTiers();
    const { router } = setupLevels(VIEW_AND_EDIT, `${LIST_PATH}/1`);

    userEvent.click(await screen.findByRole("button", { name: "Chỉnh sửa" }));
    expect(
      await screen.findByRole("heading", {
        name: "Chỉnh sửa thông tin chi tiết",
      }),
    ).toBeVisible();

    const codeField = screen.getByRole("textbox", { name: "Mã hạng" });
    expect(codeField).toHaveAttribute("aria-readonly", "true");
    expect(codeField).toHaveTextContent("Standard");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.getByText("Đang hoạt động")).toBeVisible();

    const nameInput = screen.getByLabelText(/Tên hạng/);
    userEvent.clear(nameInput);
    userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(
      await screen.findByText("Vui lòng nhập tên hạng thành viên."),
    ).toBeVisible();
    expect(calls.updated).toHaveLength(0);

    userEvent.type(nameInput, "Hội viên Tiêu chuẩn Mới");
    const feeInput = screen.getByLabelText(/Mức phí phải nộp/);
    userEvent.clear(feeInput);
    userEvent.type(feeInput, "0");
    userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(
      await screen.findByText("Mức phí phải nộp phải lớn hơn 0."),
    ).toBeVisible();
    expect(calls.updated).toHaveLength(0);

    userEvent.clear(feeInput);
    userEvent.type(feeInput, "7500000");
    const descriptionInput = screen.getByLabelText("Mô tả");
    userEvent.clear(descriptionInput);
    userEvent.type(descriptionInput, "Hạng Tiêu chuẩn Mới");
    userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(
      await screen.findByText("Đã cập nhật hạng thành viên."),
    ).toBeVisible();
    expect(calls.updated).toHaveLength(1);
    expect(calls.updated[0]).toEqual({
      id: 1,
      body: {
        name: "Hội viên Tiêu chuẩn Mới",
        description: "Hạng Tiêu chuẩn Mới",
        annualFee: 7500000,
      },
    });
    expect(router.state.location.pathname).toBe(`${LIST_PATH}/1`);
  });

  test("chặn truy cập /edit khi thiếu quyền 12.2", async () => {
    serveTiers();
    setupLevels(VIEW_ONLY, `${LIST_PATH}/1/edit`);

    expect(await screen.findByText("Trang không có quyền")).toBeVisible();
  });

  test("ẩn nút Thêm mới và Xóa kể cả khi có quyền 12.2, và gỡ route /create", async () => {
    serveTiers();
    setupLevels(VIEW_AND_EDIT);

    const table = await screen.findByRole("table");
    expect(await within(table).findByText("Hội viên Tiêu chuẩn")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /Thêm mới|Thêm hạng/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Xóa/i }),
    ).not.toBeInTheDocument();

    setupLevels(VIEW_AND_EDIT, `${LIST_PATH}/create`);
    expect(
      await screen.findByRole("heading", {
        name: "Không tìm thấy hạng thành viên",
      }),
    ).toBeVisible();
  });
});
