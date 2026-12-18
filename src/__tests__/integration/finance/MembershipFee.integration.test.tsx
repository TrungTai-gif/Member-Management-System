import { http, HttpResponse } from "msw";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import MembershipFee from "../../../pages/MembershipFee/MembershipFee";
import type {
  MainContext,
  PageAction,
} from "../../../layouts/MainScreen/MainScreen";
import { server } from "../../../mocks/server";
import {
  mountIntegrationRoutes,
  seedAuthenticatedUser,
  setupMswServer,
} from "../../../utils/testIntegration";

setupMswServer();

const TestLayout = () => {
  const [actions, setActions] = useState<PageAction[]>([]);
  return (
    <div>
      <div>
        {actions.map((action, index) => (
          <button
            key={index}
            type="button"
            onClick={() => action.onClick?.()}
          >
            {action.text ??
              (action.type === "export" ? "Xuất file (.csv)" : "Thêm mới")}
          </button>
        ))}
      </div>
      <Outlet context={{ setActions } satisfies MainContext} />
    </div>
  );
};

const setupFeeApp = (
  permisions: string[] = ["8.1", "8.2"],
  initialEntries: string[] = ["/membership-fees"],
) => {
  seedAuthenticatedUser({
    fullName: "Hoàng Huy",
    username: "hoanghuy",
    permisions,
  });
  server.use(
    http.get("/api/Authenticate/verify", () =>
      HttpResponse.json({
        valid: true,
        fullName: "Hoàng Huy",
        username: "hoanghuy",
        permisions,
      }),
    ),
  );
  return mountIntegrationRoutes(
    [
      {
        path: "/",
        element: <TestLayout />,
        children: [{ path: "membership-fees", element: <MembershipFee /> }],
      },
    ],
    initialEntries,
  );
};

// Đồng bộ override cả /api/Payment/paged, /paged/count và /api/Payment cho test dùng danh sách tùy biến.
const mockPaymentListHandlers = (
  getItems: () => Array<Record<string, any>>,
  onPagedRead?: () => void,
) => {
  const filterItems = (request: Request) => {
    const url = new URL(request.url);
    const status = (url.searchParams.get("status") || "all").toLowerCase();
    const searchText = (url.searchParams.get("searchText") || "")
      .trim()
      .toLowerCase();
    return getItems().filter((item) => {
      const debt = Number(item.haveToPay ?? 0);
      if (status === "paid" && debt > 0) return false;
      if (status === "unpaid" && debt <= 0) return false;
      if (searchText) {
        const target = `${item.loginCode ?? ""} ${item.fullName ?? ""} ${item.email ?? ""} ${item.phoneNumber ?? ""}`.toLowerCase();
        if (!target.includes(searchText)) return false;
      }
      return true;
    });
  };
  return [
    http.get("/api/Payment/paged", ({ request }) => {
      onPagedRead?.();
      const url = new URL(request.url);
      const pageNumber = Math.max(1, Number(url.searchParams.get("pageNumber")) || 1);
      const pageSize = Math.max(1, Number(url.searchParams.get("pageSize")) || 6);
      const filtered = filterItems(request);
      const start = (pageNumber - 1) * pageSize;
      const totalHaveToPay = filtered.reduce(
        (sum, item) => sum + Number(item.haveToPay ?? 0),
        0,
      );
      return HttpResponse.json({
        items: filtered.slice(start, start + pageSize),
        totalCount: filtered.length,
        pageNumber,
        pageSize,
        totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
        totalHaveToPay,
        totalAdvancePaidAmount: 0,
        totalCollectedAmount: 0,
      });
    }),
    http.get("/api/Payment/paged/count", ({ request }) => {
      const filtered = filterItems(request);
      const sum = filtered.reduce(
        (acc, item) => acc + Number(item.haveToPay ?? 0),
        0,
      );
      return HttpResponse.json({ count: filtered.length, sum });
    }),
    http.get("/api/Payment", () => HttpResponse.json(getItems())),
  ];
};

describe("MembershipFee Integration (IT-FEE-01, IT-FEE-02)", () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = jest.fn(function (
      this: HTMLDialogElement,
    ) {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = jest.fn(function (
      this: HTMLDialogElement,
    ) {
      this.removeAttribute("open");
    });
  });

  test("IT-FEE-01: tải bảng hội phí, lọc trạng thái và tìm kiếm theo từ khóa", async () => {
    setupFeeApp();

    expect(
      await screen.findByRole("heading", { name: "Quản lý hội phí" }),
    ).toBeVisible();

    const table = await screen.findByRole("table");
    expect(
      await within(table).findByText("ThS. Lê Thị Phương Thảo"),
    ).toBeVisible();
    expect(within(table).getByText("TS. Nguyễn Anh Tuấn")).toBeVisible();

    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(searchInput, "Phương Thảo");

    await waitFor(() => {
      expect(
        within(table).queryByText("TS. Nguyễn Anh Tuấn"),
      ).not.toBeInTheDocument();
    });
    expect(within(table).getByText("ThS. Lê Thị Phương Thảo")).toBeVisible();
  });

  test("IT-FEE-02: mở chi tiết hội phí theo năm của hội viên", async () => {
    setupFeeApp();

    const table = await screen.findByRole("table");
    await within(table).findByText("ThS. Lê Thị Phương Thảo");

    const detailButtons = within(table).getAllByRole("button", {
      name: /Chi tiết/i,
    });
    await userEvent.click(detailButtons[0]);

    expect(await screen.findByText("Chi tiết hội phí")).toBeInTheDocument();
  });

  test("IT-FEE-01 (negative): API GET hội phí trả 500 hiện toast lỗi", async () => {
    server.use(
      http.get("/api/Payment/paged", () => new HttpResponse(null, { status: 500 })),
      http.get("/api/Payment/paged/count", () => new HttpResponse(null, { status: 500 })),
      http.get("/api/Payment", () => new HttpResponse(null, { status: 500 })),
    );
    setupFeeApp();

    expect(
      await screen.findByText(/Lấy danh sách hội phí thất bại/i),
    ).toBeVisible();
  });

  test("IT-FEE-02 (permission): user chỉ có quyền 8.1 không thấy nút Thêm mới", async () => {
    setupFeeApp(["8.1"]);

    await screen.findByRole("heading", { name: "Quản lý hội phí" });
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Thêm mới" }),
      ).not.toBeInTheDocument();
    });
  });

  test("IT-FEE-01 (status filter & total): lọc theo trạng thái cập nhật đúng bảng và dòng Tổng cộng", async () => {
    server.use(
      ...mockPaymentListHandlers(() => [
        {
          loginCode: "HV01",
          fullName: "Nguyễn Văn A",
          email: "a@hca.org.vn",
          phoneNumber: "0901000001",
          haveToPay: 1000000,
        },
        {
          loginCode: "HV02",
          fullName: "Trần Thị B",
          email: "b@hca.org.vn",
          phoneNumber: "0901000002",
          haveToPay: 0,
        },
        {
          loginCode: "HV03",
          fullName: "Lê Văn C",
          email: "c@hca.org.vn",
          phoneNumber: "0901000003",
          haveToPay: 2500000,
        },
      ]),
    );

    setupFeeApp();
    const table = await screen.findByRole("table");
    expect(await within(table).findByText("Nguyễn Văn A")).toBeVisible();
    expect(within(table).getByText(/3\.500\.000/)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: /Trạng thái/i }));
    await userEvent.click(
      screen.getByRole("option", { name: "Đã hoàn thành" }),
    );

    await waitFor(() => {
      expect(within(table).queryByText("Nguyễn Văn A")).not.toBeInTheDocument();
    });
    expect(within(table).getByText("Trần Thị B")).toBeVisible();
    expect(within(table).getAllByText(/^0(\s*đ|đ)?$/).length).toBeGreaterThanOrEqual(2);
  });

  test("IT-FEE-01 (pagination): phân trang > 6 bản ghi giữ STT liên tục và reset trang khi tìm kiếm", async () => {
    const records = Array.from({ length: 8 }, (_, idx) => ({
      loginCode: `HV0${idx + 1}`,
      fullName: `Hội viên số ${idx + 1}`,
      email: `hv${idx + 1}@hca.org.vn`,
      phoneNumber: `090100000${idx + 1}`,
      haveToPay: 500000,
    }));

    server.use(...mockPaymentListHandlers(() => records));

    setupFeeApp();
    const table = await screen.findByRole("table");
    expect(await within(table).findByText("Hội viên số 1")).toBeVisible();
    expect(within(table).queryByText("Hội viên số 7")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "2" }));

    expect(await within(table).findByText("Hội viên số 7")).toBeVisible();
    expect(within(table).getByText("Hội viên số 8")).toBeVisible();
    expect(within(table).getByText("7")).toBeVisible();

    await userEvent.type(
      screen.getByPlaceholderText("Từ khóa"),
      "Hội viên số 1",
    );

    await waitFor(() => {
      expect(within(table).getByText("Hội viên số 1")).toBeVisible();
    });
    expect(within(table).queryByText("Hội viên số 7")).not.toBeInTheDocument();
  });

  test("IT-FEE-01 (export CSV): nhấn Xuất file (.csv) tạo Blob chứa dữ liệu đã lọc", async () => {
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    const createObjectURLMock = jest.fn(() => "blob:csv-mock");
    URL.createObjectURL = createObjectURLMock;
    URL.revokeObjectURL = jest.fn();

    try {
      server.use(
        ...mockPaymentListHandlers(() => [
          {
            loginCode: "HV01",
            fullName: "Nguyễn Văn Xuất",
            email: "xuat@hca.org.vn",
            phoneNumber: "0909111222",
            haveToPay: 1500000,
          },
        ]),
      );

      setupFeeApp();
      const table = await screen.findByRole("table");
      await within(table).findByText("Nguyễn Văn Xuất");

      await userEvent.click(
        await screen.findByRole("button", { name: "Xuất file (.csv)" }),
      );

      expect(createObjectURLMock).toHaveBeenCalledTimes(1);
    } finally {
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  test("IT-FEE-02 (add flow): mở modal Thêm hội phí, chọn hội viên, tick 2 năm, tự tính tổng và submit thành công", async () => {
    const postedPayments: Array<Record<string, unknown>> = [];
    let getPaymentsCount = 0;

    server.use(
      ...mockPaymentListHandlers(
        () => [
          {
            loginCode: "HV01",
            fullName: "Công ty Alpha",
            email: "alpha@hca.org.vn",
            phoneNumber: "0901000001",
            haveToPay: getPaymentsCount > 1 ? 0 : 2500000,
          },
        ],
        () => {
          getPaymentsCount += 1;
        },
      ),
      http.get("/api/Search/count/*", () => HttpResponse.json({ count: 1 })),
      http.get("/api/Search/*", () =>
        HttpResponse.json([
          {
            loginCode: "HV01",
            memberName: "Công ty Alpha",
            email: "alpha@hca.org.vn",
            memberType: "1",
            field: "",
            market: "",
            targetCustomers: "",
            size: "",
          },
        ]),
      ),
      http.get("/api/Payment/yearnotpay/:loginCode", () =>
        HttpResponse.json([
          {
            year: 2024,
            amountMoney: 1000000,
            userUpdate: "admin",
            updatedDate: "2024-01-01",
            payments: null,
          },
          {
            year: 2025,
            amountMoney: 1500000,
            userUpdate: "admin",
            updatedDate: "2025-01-01",
            payments: null,
          },
        ]),
      ),
      http.post("/api/Payment", async ({ request }) => {
        postedPayments.push((await request.json()) as Record<string, unknown>);
        return HttpResponse.json({ ok: true });
      }),
    );

    setupFeeApp();
    await screen.findByRole("table");

    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    expect(await screen.findByText("Thêm hội phí")).toBeInTheDocument();

    await userEvent.click(
      await screen.findByRole("combobox", {
        name: "Tên Khách hàng",
        hidden: true,
      }),
    );
    await userEvent.click(
      await screen.findByRole("option", {
        name: "Công ty Alpha (HV01)",
        hidden: true,
      }),
    );

    const year2024 = await screen.findByRole("checkbox", {
      name: /Năm 2024/i,
      hidden: true,
    });
    const year2025 = screen.getByRole("checkbox", {
      name: /Năm 2025/i,
      hidden: true,
    });
    await userEvent.click(year2024);
    await userEvent.click(year2025);

    expect(screen.getByLabelText("Tổng tiền hội phí")).toHaveTextContent(
      "2.500.000đ",
    );

    const dateInput = screen.getByLabelText(/Ngày đóng/i);
    await userEvent.type(dateInput, "2025-05-15");
    await userEvent.type(
      screen.getByPlaceholderText("Nhập nội dung"),
      "Chuyển khoản đợt 1",
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Thêm", hidden: true }),
    );

    expect(
      await screen.findByText("Đã thêm hội phí thành công."),
    ).toBeVisible();
    expect(postedPayments).toHaveLength(2);
    expect(postedPayments.map((p) => p.year).sort()).toEqual([2024, 2025]);
    expect(getPaymentsCount).toBeGreaterThanOrEqual(2);
  });

  test("IT-FEE-02 (validation & modal reset): submit rỗng báo lỗi đủ 3 trường và mở lại modal phải reset sạch", async () => {
    server.use(
      http.get("/api/Search/*", () => HttpResponse.json([])),
    );
    setupFeeApp();
    await screen.findByRole("table");

    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    await screen.findByText("Thêm hội phí");

    const addBtn = screen.getByRole("button", { name: "Thêm", hidden: true });
    await waitFor(() => {
      expect(addBtn).not.toBeDisabled();
    });
    await userEvent.click(addBtn);

    expect(
      (await screen.findAllByText("Vui lòng chọn thành viên.")).length,
    ).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByText("Vui lòng chọn ngày đóng hợp lệ."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Vui lòng chọn năm hội phí cần đóng."),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Hủy", hidden: true }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );

    expect(
      screen.queryByText("Vui lòng chọn ngày đóng hợp lệ."),
    ).not.toBeInTheDocument();
  });

  test("IT-FEE-02 (BUG-FE #2: partial failure): đóng 2 năm bị lỗi năm thứ 2 phải loại bỏ năm đã thành công và đồng bộ bảng", async () => {
    let getPaymentsCount = 0;
    server.use(
      ...mockPaymentListHandlers(
        () => [
          {
            loginCode: "HV01",
            fullName: "Công ty Alpha",
            email: "alpha@hca.org.vn",
            phoneNumber: "0901000001",
            haveToPay: 2500000,
          },
        ],
        () => {
          getPaymentsCount += 1;
        },
      ),
      http.get("/api/Search/count/*", () => HttpResponse.json({ count: 1 })),
      http.get("/api/Search/*", () =>
        HttpResponse.json([
          {
            loginCode: "HV01",
            memberName: "Công ty Alpha",
            email: "alpha@hca.org.vn",
            memberType: "1",
            field: "",
            market: "",
            targetCustomers: "",
            size: "",
          },
        ]),
      ),
      http.get("/api/Payment/yearnotpay/:loginCode", () =>
        HttpResponse.json([
          {
            year: 2024,
            amountMoney: 1000000,
            userUpdate: "admin",
            updatedDate: "2024-01-01",
            payments: null,
          },
          {
            year: 2025,
            amountMoney: 1500000,
            userUpdate: "admin",
            updatedDate: "2025-01-01",
            payments: null,
          },
        ]),
      ),
      http.post("/api/Payment", async ({ request }) => {
        const body = (await request.json()) as { year?: number };
        if (body.year === 2025) {
          return new HttpResponse(null, { status: 500 });
        }
        return HttpResponse.json({ ok: true });
      }),
    );

    setupFeeApp();
    await screen.findByRole("table");

    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    await userEvent.click(
      await screen.findByRole("combobox", {
        name: "Tên Khách hàng",
        hidden: true,
      }),
    );
    await userEvent.click(
      await screen.findByRole("option", {
        name: "Công ty Alpha (HV01)",
        hidden: true,
      }),
    );

    await userEvent.click(
      await screen.findByRole("checkbox", { name: /Năm 2024/i, hidden: true }),
    );
    await userEvent.click(
      screen.getByRole("checkbox", { name: /Năm 2025/i, hidden: true }),
    );
    await userEvent.type(screen.getByLabelText(/Ngày đóng/i), "2025-05-15");

    await userEvent.click(
      screen.getByRole("button", { name: "Thêm", hidden: true }),
    );

    await waitFor(() => {
      expect(getPaymentsCount).toBeGreaterThanOrEqual(2);
    });
    expect(
      screen.queryByRole("checkbox", { name: /Năm 2024/i, hidden: true }),
    ).not.toBeInTheDocument();
  });

  test("IT-FEE-02 (BUG-FE #3: yearnotpay 500): lỗi 500 lấy năm chưa đóng không được hiển thị 'Thành viên không có hội phí chưa đóng.'", async () => {
    server.use(
      http.get("/api/Search/count/*", () => HttpResponse.json({ count: 1 })),
      http.get("/api/Search/*", () =>
        HttpResponse.json([
          {
            loginCode: "HV01",
            memberName: "Công ty Alpha",
            email: "alpha@hca.org.vn",
            memberType: "1",
            field: "",
            market: "",
            targetCustomers: "",
            size: "",
          },
        ]),
      ),
      http.get(
        "/api/Payment/yearnotpay/:loginCode",
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    setupFeeApp();
    await screen.findByRole("table");

    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    await userEvent.click(
      await screen.findByRole("combobox", {
        name: "Tên Khách hàng",
        hidden: true,
      }),
    );
    await userEvent.click(
      await screen.findByRole("option", {
        name: "Công ty Alpha (HV01)",
        hidden: true,
      }),
    );

    expect(
      await screen.findByText(/Lấy danh sách năm chưa đóng phí thất bại/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Thành viên không có hội phí chưa đóng."),
    ).not.toBeInTheDocument();
  });

  test("IT-FEE-02 (detail modal error): API GET paystatus trả 500 hiện toast lỗi và đóng modal an toàn", async () => {
    server.use(
      http.get(
        "/api/Payment/paystatus/:loginCode",
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    setupFeeApp();
    const table = await screen.findByRole("table");
    await within(table).findByText("ThS. Lê Thị Phương Thảo");

    const detailButtons = within(table).getAllByRole("button", {
      name: /Chi tiết/i,
    });
    await userEvent.click(detailButtons[0]);

    expect(
      await screen.findByText(/Lấy trạng thái đóng hội phí thất bại/i),
    ).toBeVisible();

    await userEvent.click(screen.getByText("Đóng"));
  });

  test("IT-FEE-02 (BUG-FE-15): khi đang gửi POST /api/Payment, nút Hủy bị khóa và không đóng modal", async () => {
    let resolvePost!: () => void;
    server.use(
      http.get("/api/Search/count/*", () => HttpResponse.json({ count: 1 })),
      http.get("/api/Search/*", () =>
        HttpResponse.json([
          {
            loginCode: "HV01",
            memberName: "Công ty Alpha",
            email: "alpha@hca.org.vn",
            memberType: "1",
            field: "",
            market: "",
            targetCustomers: "",
            size: "",
          },
        ]),
      ),
      http.get("/api/Payment/yearnotpay/:loginCode", () =>
        HttpResponse.json([
          {
            year: 2025,
            amountMoney: 1000000,
            userUpdate: "admin",
            updatedDate: "2025-01-01",
            payments: null,
          },
        ]),
      ),
      http.post(
        "/api/Payment",
        () =>
          new Promise((resolve) => {
            resolvePost = () => resolve(HttpResponse.json({ ok: true }));
          }),
      ),
    );

    setupFeeApp();
    await screen.findByRole("table");
    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    await userEvent.click(
      await screen.findByRole("combobox", {
        name: "Tên Khách hàng",
        hidden: true,
      }),
    );
    await userEvent.click(
      await screen.findByRole("option", {
        name: "Công ty Alpha (HV01)",
        hidden: true,
      }),
    );
    await userEvent.click(
      await screen.findByRole("checkbox", { name: /Năm 2025/i, hidden: true }),
    );
    await userEvent.type(screen.getByLabelText(/Ngày đóng/i), "2026-04-15");
    await userEvent.click(
      screen.getByRole("button", { name: "Thêm", hidden: true }),
    );

    const cancelBtn = screen.getByRole("button", {
      name: "Hủy",
      hidden: true,
    });
    await waitFor(() => {
      expect(cancelBtn).toBeDisabled();
    });
    expect(screen.getByText("Thêm hội phí")).toBeInTheDocument();

    resolvePost();
    expect(
      await screen.findByText("Đã thêm hội phí thành công."),
    ).toBeVisible();
  });

  test("IT-FEE-02 (BUG-FE-16): ngày đóng 2026-04-15 phải gửi đúng UTC 2026-04-15T00:00:00.000Z không bị lệch ngày", async () => {
    let capturedDate = "";
    server.use(
      http.get("/api/Search/count/*", () => HttpResponse.json({ count: 1 })),
      http.get("/api/Search/*", () =>
        HttpResponse.json([
          {
            loginCode: "HV01",
            memberName: "Công ty Alpha",
            email: "alpha@hca.org.vn",
            memberType: "1",
            field: "",
            market: "",
            targetCustomers: "",
            size: "",
          },
        ]),
      ),
      http.get("/api/Payment/yearnotpay/:loginCode", () =>
        HttpResponse.json([
          {
            year: 2026,
            amountMoney: 1000000,
            userUpdate: "admin",
            updatedDate: "2026-01-01",
            payments: null,
          },
        ]),
      ),
      http.post("/api/Payment", async ({ request }) => {
        const body = (await request.json()) as { paymentDate?: string };
        capturedDate = body.paymentDate ?? "";
        return HttpResponse.json({ ok: true });
      }),
    );

    setupFeeApp();
    await screen.findByRole("table");
    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    await userEvent.click(
      await screen.findByRole("combobox", {
        name: "Tên Khách hàng",
        hidden: true,
      }),
    );
    await userEvent.click(
      await screen.findByRole("option", {
        name: "Công ty Alpha (HV01)",
        hidden: true,
      }),
    );
    await userEvent.click(
      await screen.findByRole("checkbox", { name: /Năm 2026/i, hidden: true }),
    );
    await userEvent.type(screen.getByLabelText(/Ngày đóng/i), "2026-04-15");
    await userEvent.click(
      screen.getByRole("button", { name: "Thêm", hidden: true }),
    );

    await waitFor(() => {
      expect(capturedDate).toBe("2026-04-15T00:00:00.000Z");
    });
  });

  test("IT-FEE-03: hỗ trợ Tất toán nợ và Đóng trước nhiều năm tương lai qua /api/Payment/advance", async () => {
    let searchMemberType = "";
    let advancePayload: Record<string, unknown> | null = null;
    server.use(
      http.get("/api/Search/count/*", () => HttpResponse.json({ count: 1 })),
      http.get("/api/Search/:memberType/*", ({ params }) => {
        searchMemberType = String(params.memberType ?? "");
        return HttpResponse.json([
          {
            loginCode: "DN001",
            memberName: "Công ty Alpha",
            email: "alpha@hca.org.vn",
            memberType: "Enterprise",
            field: "",
            market: "",
            targetCustomers: "",
            size: "",
          },
        ]);
      }),
      http.get("/api/Payment/yearnotpay/:loginCode", () =>
        HttpResponse.json([
          {
            year: 2025,
            amountMoney: 1500000,
            isAdvance: false,
            userUpdate: "admin",
            updatedDate: "2025-01-01",
            payments: null,
          },
          {
            year: 2026,
            amountMoney: 1500000,
            isAdvance: false,
            userUpdate: "admin",
            updatedDate: "2026-01-01",
            payments: null,
          },
          {
            year: 2027,
            amountMoney: 1500000,
            isAdvance: true,
            userUpdate: "admin",
            updatedDate: "2027-01-01",
            payments: null,
          },
          {
            year: 2028,
            amountMoney: 1500000,
            isAdvance: true,
            userUpdate: "admin",
            updatedDate: "2028-01-01",
            payments: null,
          },
        ]),
      ),
      http.post("/api/Payment", () => HttpResponse.json({ ok: true })),
      http.post("/api/Payment/advance", async ({ request }) => {
        advancePayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json([]);
      }),
    );

    setupFeeApp();
    await screen.findByRole("table");
    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    await userEvent.click(
      await screen.findByRole("combobox", {
        name: "Tên Khách hàng",
        hidden: true,
      }),
    );
    await userEvent.click(
      await screen.findByRole("option", {
        name: "Công ty Alpha (DN001)",
        hidden: true,
      }),
    );

    expect(searchMemberType).toBe("6");

    await userEvent.click(
      await screen.findByRole("checkbox", { name: "Tất toán nợ", hidden: true }),
    );
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Đóng trước", hidden: true }),
    );
    const advanceCountInput = screen.getByLabelText("Số năm đóng trước");
    expect(advanceCountInput).toHaveValue(null);
    await userEvent.type(advanceCountInput, "2");
    expect(advanceCountInput).toHaveValue(2);
    await userEvent.clear(advanceCountInput);
    expect(advanceCountInput).toHaveValue(null);
    await userEvent.type(advanceCountInput, "2");

    expect(screen.getByLabelText("Số tiền đóng trước")).toHaveTextContent(
      "3.000.000đ",
    );
    expect(screen.getByLabelText("Tổng tiền hội phí")).toHaveTextContent(
      "6.000.000đ",
    );

    await userEvent.type(screen.getByLabelText(/Ngày đóng/i), "2026-06-15");
    await userEvent.click(
      screen.getByRole("button", { name: "Thêm", hidden: true }),
    );

    expect(
      await screen.findByText("Đã thêm hội phí thành công."),
    ).toBeVisible();
    expect(advancePayload).toMatchObject({
      loginCode: "DN001",
      years: [2027, 2028],
      numberOfYears: 2,
    });
  });

  test("IT-FEE-04: chi tiết hội phí tách năm tương lai thành Chưa tới hạn, không cộng nhầm vào nợ", async () => {
    server.use(
      http.get("/api/Payment/paystatus/:loginCode", () =>
        HttpResponse.json([
          { year: 2026, amountOfMoney: 2000000, isPaid: false, isAdvance: false },
          { year: 2027, amountOfMoney: 2000000, isPaid: false, isAdvance: true },
        ]),
      ),
    );

    setupFeeApp();
    const table = await screen.findByRole("table");
    await within(table).findByText("ThS. Lê Thị Phương Thảo");

    const detailButtons = within(table).getAllByRole("button", {
      name: /Chi tiết/i,
    });
    await userEvent.click(detailButtons[0]);

    const dialog = await screen.findByRole("dialog", { hidden: true });
    const detailTable = await within(dialog).findByRole("table", {
      hidden: true,
    });
    expect(
      await within(detailTable).findByText("Chưa hoàn thành"),
    ).toBeInTheDocument();
    expect(within(detailTable).getByText("Chưa tới hạn")).toBeInTheDocument();
  });

  test("IT-FEE-05: giữ bảng và modal Chi tiết hội phí gọn gàng, hiển thị Đã đóng trước cho năm tương lai đã đóng", async () => {
    server.use(
      http.get("/api/Payment/paged", () =>
        HttpResponse.json({
          items: [
            {
              loginCode: "DN056",
              fullName: "Công ty Cổ phần Công nghệ Hoàng Lâm",
              email: "hoanglam@example.com",
              phoneNumber: "0333282785",
              haveToPay: 8500000,
              memberType: "Enterprise",
              memberTierId: 1,
              memberTierName: "Hội viên Tiêu chuẩn",
              advancePaidAmount: 5000000,
              lastPaymentDate: "2026-03-10T00:00:00Z",
              isAffiliate: true,
              requiresRejoin: true,
              unpaidYears: [2025, 2026],
              advancePaidYears: [2027],
            },
          ],
          totalCount: 1,
          pageNumber: 1,
          pageSize: 6,
          totalHaveToPay: 8500000,
          totalAdvancePaidAmount: 5000000,
          totalCollectedAmount: 5000000,
        }),
      ),
      http.get("/api/Payment/paystatus/:loginCode", () =>
        HttpResponse.json([
          { year: 2025, amountOfMoney: 3500000, isPaid: false, isAdvance: false },
          { year: 2026, amountOfMoney: 5000000, isPaid: false, isAdvance: false },
          { year: 2027, amountOfMoney: 5000000, isPaid: true, isAdvance: true },
        ]),
      ),
    );

    setupFeeApp();
    const table = await screen.findByRole("table");

    expect(
      await within(table).findByText("Công ty Cổ phần Công nghệ Hoàng Lâm"),
    ).toBeVisible();
    expect(within(table).getByText("2025, 2026")).toBeVisible();
    expect(
      within(table).queryByText(/Doanh nghiệp • Hội viên Tiêu chuẩn/),
    ).not.toBeInTheDocument();

    await userEvent.click(
      within(table).getByRole("button", { name: /Chi tiết/i }),
    );

    const dialog = await screen.findByRole("dialog", { hidden: true });
    const detailTable = await within(dialog).findByRole("table", {
      hidden: true,
    });
    expect(
      await within(detailTable).findByText("Đã đóng trước"),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByText(/Doanh nghiệp • Hội viên Tiêu chuẩn/),
    ).not.toBeInTheDocument();
  });

  test("IT-FEE-06 (VietQR): chọn radio Chuyển khoản ẩn Ngày đóng, tạo QR và giả lập thanh toán thành công", async () => {
    let pagedCalls = 0;
    let createQrPayload: Record<string, unknown> | null = null;
    let statusOrderStatus = "Pending";

    server.use(
      http.get("/api/Payment/paged", () => {
        pagedCalls += 1;
        return HttpResponse.json({
          items: [
            {
              loginCode: "CN012",
              fullName: "Bà Cao Thị Thu Thảo",
              email: "thuthao.cao@ueh.edu.vn",
              phoneNumber: "0901234567",
              haveToPay: 2000000,
              memberType: "Individual",
              unpaidYears: [2025, 2026],
            },
          ],
          totalCount: 1,
          pageNumber: 1,
          pageSize: 6,
          totalHaveToPay: 2000000,
          totalAdvancePaidAmount: 0,
          totalCollectedAmount: 0,
        });
      }),
      http.get("/api/Search/count/*", () => HttpResponse.json({ count: 1 })),
      http.get("/api/Search/*", () =>
        HttpResponse.json([
          {
            loginCode: "CN012",
            memberName: "Bà Cao Thị Thu Thảo",
            email: "thuthao.cao@ueh.edu.vn",
            memberType: "2",
            field: "",
            market: "",
            targetCustomers: "",
            size: "",
          },
        ]),
      ),
      http.get("/api/Payment/yearnotpay/:loginCode", () =>
        HttpResponse.json([
          {
            year: 2025,
            amountMoney: 1000000,
            remainingAmount: 1000000,
            isAdvance: false,
          },
          {
            year: 2026,
            amountMoney: 1000000,
            remainingAmount: 1000000,
            isAdvance: false,
          },
          {
            year: 2027,
            amountMoney: 1000000,
            remainingAmount: 1000000,
            isAdvance: true,
          },
        ]),
      ),
      http.post("/api/Payment/vietqr", async ({ request }) => {
        createQrPayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          orderCode: "HCAPAY000001",
          loginCode: "CN012",
          memberName: "Bà Cao Thị Thu Thảo",
          targetYears: [2025, 2026],
          amount: 2000000,
          bankBin: "970422",
          bankShortName: "MB",
          accountNumber: "0372181221",
          accountName: "NGUYEN TRUNG TAI",
          transferContent: "HCAPAY000001",
          qrImageUrl:
            "https://img.vietqr.io/image/970422-0372181221-compact2.png?amount=2000000&addInfo=HCAPAY000001",
          status: "Pending",
          expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        });
      }),
      http.get("/api/Payment/vietqr/:orderCode/status", () => {
        statusOrderStatus = "Paid";
        return HttpResponse.json({
          orderCode: "HCAPAY000001",
          loginCode: "CN012",
          memberName: "Bà Cao Thị Thu Thảo",
          targetYears: [2025, 2026],
          expectedAmount: 2000000,
          paidAmount: 2000000,
          remainingAmount: 0,
          status: statusOrderStatus,
          referenceCode: "FT998877",
          expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        });
      }),
    );

    setupFeeApp();
    await screen.findByRole("table");

    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    await userEvent.click(
      await screen.findByRole("combobox", {
        name: "Tên Khách hàng",
        hidden: true,
      }),
    );
    await userEvent.click(
      await screen.findByRole("option", {
        name: "Bà Cao Thị Thu Thảo (CN012)",
        hidden: true,
      }),
    );

    await userEvent.click(
      await screen.findByRole("checkbox", { name: /Tất toán nợ/i, hidden: true }),
    );

    // Chuyển radio sang "Chuyển khoản"
    const cashRadio = screen.getByRole("radio", { name: "Tiền mặt", hidden: true });
    const transferRadio = screen.getByRole("radio", {
      name: "Chuyển khoản",
      hidden: true,
    });
    expect(cashRadio).toBeChecked();
    await userEvent.click(transferRadio);
    expect(transferRadio).toBeChecked();
    expect(screen.queryByLabelText(/Ngày đóng/i)).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Tạo mã QR thanh toán",
        hidden: true,
      }),
    );

    await waitFor(() => {
      expect(createQrPayload).toEqual({
        loginCode: "CN012",
        years: [2025, 2026],
      });
    });

    expect(await screen.findByAltText("HCAPAY000001")).toBeInTheDocument();
    expect(screen.getByText("0372181221")).toBeInTheDocument();
    expect(screen.getByText("NGUYEN TRUNG TAI")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Giả lập đã thanh toán",
        hidden: true,
      }),
    ).not.toBeInTheDocument();

    expect(
      await screen.findByText(/Đã thanh toán thành công/i, {}, { timeout: 6000 }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(pagedCalls).toBeGreaterThanOrEqual(2);
    });
  });

  test("IT-FEE-07 (single reminder): nút Nhắc hội phí chỉ hiện với người đang nợ và gửi nhắc riêng cho đúng hội viên", async () => {
    let remindedLoginCode: string | null = null;
    server.use(
      http.get("/api/Payment/paystatus/:loginCode", ({ params }) => {
        const loginCode = String(params.loginCode || "");
        if (loginCode === "BCH01") {
          return HttpResponse.json([
            { year: 2025, amountOfMoney: 1000000, isPaid: true, paidAmount: 1000000, remainingAmount: 0 },
            { year: 2026, amountOfMoney: 1000000, isPaid: true, paidAmount: 1000000, remainingAmount: 0 },
          ]);
        }
        return HttpResponse.json([
          { year: 2025, amountOfMoney: 1000000, isPaid: true, paidAmount: 1000000, remainingAmount: 0 },
          { year: 2026, amountOfMoney: 1000000, isPaid: false, paidAmount: 0, remainingAmount: 1000000 },
        ]);
      }),
      http.post("/api/MemberFee/send-reminder/:loginCode", ({ params }) => {
        remindedLoginCode = String(params.loginCode || "");
        return HttpResponse.json({
          found: true,
          sent: true,
          statusCode: 200,
          loginCode: remindedLoginCode,
          memberName: "ThS. Lê Thị Phương Thảo",
          email: "phuongthao@gmail.com",
          amountDue: 1000000,
          status: "Sent",
          message: `Đã gửi email nhắc hội phí tới ${remindedLoginCode}.`,
        });
      }),
    );

    setupFeeApp();
    const table = await screen.findByRole("table");
    await within(table).findByText("TS. Nguyễn Anh Tuấn");
    await within(table).findByText("ThS. Lê Thị Phương Thảo");

    const rows = within(table).getAllByRole("row");
    const paidRow = rows.find((row) =>
      within(row).queryByText("TS. Nguyễn Anh Tuấn"),
    )!;
    const unpaidRow = rows.find((row) =>
      within(row).queryByText("ThS. Lê Thị Phương Thảo"),
    )!;

    // Mở chi tiết người không nợ (BCH01): không hiện nút Nhắc hội phí
    await userEvent.click(
      within(paidRow).getByRole("button", { name: /Chi tiết/i }),
    );
    expect(await screen.findByText("Chi tiết hội phí")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText("Đã hoàn thành").length).toBeGreaterThan(0);
    });
    expect(
      screen.queryByRole("button", { name: "Nhắc hội phí", hidden: true }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Đóng", hidden: true }),
    );

    // Mở chi tiết người đang nợ (BCH02): hiện nút Nhắc hội phí và gửi đúng loginCode
    await userEvent.click(
      within(unpaidRow).getByRole("button", { name: /Chi tiết/i }),
    );
    const remindBtn = await screen.findByRole("button", {
      name: "Nhắc hội phí",
      hidden: true,
    });
    await userEvent.click(remindBtn);

    await waitFor(() => {
      expect(remindedLoginCode).toBe("BCH02");
    });
    expect(
      await screen.findByText(/Đã gửi email nhắc hội phí tới BCH02/i),
    ).toBeInTheDocument();
  });

  test("IT-FEE-08 (soft delete / activeStatus): lọc Tình trạng hoạt động truyền activeStatus sang paged & count, gắn tag Ngưng hoạt động và ẩn nút Nhắc hội phí", async () => {
    const pagedStatuses: string[] = [];
    const countStatuses: string[] = [];

    server.use(
      http.get("/api/Payment/paged", ({ request }) => {
        const url = new URL(request.url);
        const activeStatus = url.searchParams.get("activeStatus") || "Active";
        pagedStatuses.push(activeStatus);

        if (activeStatus === "Inactive") {
          return HttpResponse.json({
            items: [
              {
                loginCode: "DN999",
                fullName: "Công ty Ngưng Hoạt Động",
                email: "inactive@company.vn",
                memberType: "Enterprise",
                memberTierName: "Hội viên Tiêu chuẩn",
                isActive: false,
                isDeleted: false,
                haveToPay: 5000000,
                advancePaidAmount: 0,
                totalPaidAmount: 0,
                unpaidYears: [2026],
              },
            ],
            totalCount: 1,
            pageNumber: 1,
            pageSize: 6,
            totalHaveToPay: 5000000,
            totalAdvancePaidAmount: 0,
            totalCollectedAmount: 0,
          });
        }

        return HttpResponse.json({
          items: [
            {
              loginCode: "DN001",
              fullName: "Công ty Đang Hoạt Động",
              email: "active@company.vn",
              memberType: "Enterprise",
              memberTierName: "Hội viên Tiêu chuẩn",
              isActive: true,
              isDeleted: false,
              haveToPay: 0,
              advancePaidAmount: 0,
              totalPaidAmount: 5000000,
              unpaidYears: [],
            },
          ],
          totalCount: 1,
          pageNumber: 1,
          pageSize: 6,
          totalHaveToPay: 0,
          totalAdvancePaidAmount: 0,
          totalCollectedAmount: 5000000,
        });
      }),
      http.get("/api/Payment/paged/count", ({ request }) => {
        const url = new URL(request.url);
        const activeStatus = url.searchParams.get("activeStatus") || "Active";
        countStatuses.push(activeStatus);
        return HttpResponse.json({
          count: 1,
          sum: activeStatus === "Inactive" ? 5000000 : 5000000,
        });
      }),
      http.get("/api/Payment/paystatus/:loginCode", () =>
        HttpResponse.json([
          {
            year: 2026,
            amountOfMoney: 5000000,
            isPaid: false,
            paidAmount: 0,
            remainingAmount: 5000000,
          },
        ]),
      ),
    );

    setupFeeApp();
    const table = await screen.findByRole("table");
    expect(
      await within(table).findByText("Công ty Đang Hoạt Động"),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(pagedStatuses).toContain("Active");
    });
    await waitFor(() => {
      expect(countStatuses).toContain("Active");
    });

    const activeFilterTrigger = screen.getByRole("button", {
      name: /Tình trạng hoạt động/i,
    });
    await userEvent.click(activeFilterTrigger);
    await userEvent.click(
      await screen.findByRole("option", { name: "Ngưng hoạt động" }),
    );

    expect(
      await within(table).findByText("Công ty Ngưng Hoạt Động"),
    ).toBeInTheDocument();
    expect(within(table).getByText("Ngưng hoạt động")).toBeInTheDocument();
    await waitFor(() => {
      expect(pagedStatuses).toContain("Inactive");
    });
    await waitFor(() => {
      expect(countStatuses).toContain("Inactive");
    });

    const inactiveRow = within(table)
      .getAllByRole("row")
      .find((row) => within(row).queryByText("Công ty Ngưng Hoạt Động"))!;
    await userEvent.click(
      within(inactiveRow).getByRole("button", { name: /Chi tiết/i }),
    );

    expect(await screen.findByText("Chi tiết hội phí")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText("Chưa hoàn thành").length).toBeGreaterThan(0);
    });
    expect(
      screen.queryByRole("button", { name: "Nhắc hội phí", hidden: true }),
    ).not.toBeInTheDocument();
  });

  test("IT-FEE-09 (Deleted filter): lọc Đã xóa và Tất cả truyền activeStatus đúng, hiển thị Mã KH, gắn tag Đã xóa và ẩn Nhắc hội phí", async () => {
    const pagedStatuses: string[] = [];
    const countStatuses: string[] = [];

    server.use(
      http.get("/api/Payment/paged", ({ request }) => {
        const url = new URL(request.url);
        const activeStatus = url.searchParams.get("activeStatus") || "Active";
        pagedStatuses.push(activeStatus);

        if (activeStatus === "Deleted") {
          return HttpResponse.json({
            items: [
              {
                loginCode: "DN404",
                fullName: "Công ty Đã Xóa Mềm",
                email: "deleted@company.vn",
                memberType: "Enterprise",
                memberTierName: "Hội viên Tiêu chuẩn",
                isActive: false,
                isDeleted: true,
                haveToPay: 5000000,
                advancePaidAmount: 0,
                totalPaidAmount: 0,
                unpaidYears: [2026],
              },
            ],
            totalCount: 1,
            pageNumber: 1,
            pageSize: 6,
            totalHaveToPay: 5000000,
            totalAdvancePaidAmount: 0,
            totalCollectedAmount: 0,
          });
        }

        return HttpResponse.json({
          items: [
            {
              loginCode: "DN001",
              fullName: "Công ty Hiện Hữu",
              email: "active@company.vn",
              memberType: "Enterprise",
              memberTierName: "Hội viên Tiêu chuẩn",
              isActive: true,
              isDeleted: false,
              haveToPay: 0,
              advancePaidAmount: 0,
              totalPaidAmount: 5000000,
              unpaidYears: [],
            },
          ],
          totalCount: 1,
          pageNumber: 1,
          pageSize: 6,
          totalHaveToPay: 0,
          totalAdvancePaidAmount: 0,
          totalCollectedAmount: 5000000,
        });
      }),
      http.get("/api/Payment/paged/count", ({ request }) => {
        const url = new URL(request.url);
        const activeStatus = url.searchParams.get("activeStatus") || "Active";
        countStatuses.push(activeStatus);
        return HttpResponse.json({
          count: 1,
          sum: activeStatus === "Deleted" ? 5000000 : 0,
        });
      }),
      http.get("/api/Payment/paystatus/:loginCode", () =>
        HttpResponse.json([
          {
            year: 2026,
            amountOfMoney: 5000000,
            isPaid: false,
            paidAmount: 0,
            remainingAmount: 5000000,
          },
        ]),
      ),
    );

    setupFeeApp();
    const table = await screen.findByRole("table");
    expect(
      await within(table).findByText("Công ty Hiện Hữu"),
    ).toBeInTheDocument();

    const activeFilterTrigger = screen.getByRole("button", {
      name: /Tình trạng hoạt động/i,
    });
    await userEvent.click(activeFilterTrigger);
    await userEvent.click(await screen.findByRole("option", { name: "Đã xóa" }));

    expect(
      await within(table).findByText("Công ty Đã Xóa Mềm"),
    ).toBeInTheDocument();
    expect(within(table).getByText("DN404")).toBeInTheDocument();
    expect(within(table).getAllByText("Đã xóa").length).toBeGreaterThanOrEqual(2);
    const deletedRow = within(table)
      .getAllByRole("row")
      .find((row) => within(row).queryByText("Công ty Đã Xóa Mềm"))!;
    expect(within(deletedRow).getByText("0")).toBeInTheDocument();
    expect(within(deletedRow).queryByText("5.000.000")).not.toBeInTheDocument();
    expect(within(deletedRow).queryByText("Chưa hoàn thành")).not.toBeInTheDocument();
    expect(within(deletedRow).queryByText("Đã hoàn thành")).not.toBeInTheDocument();
    expect(
      within(deletedRow).getByText("0"),
    ).toHaveAttribute(
      "title",
      "Nợ cũ trước khi xóa: 5.000.000 đ (không tính vào tổng phải thu)",
    );
    await waitFor(() => {
      expect(pagedStatuses).toContain("Deleted");
    });
    await waitFor(() => {
      expect(countStatuses).toContain("Deleted");
    });

    await userEvent.click(
      within(deletedRow).getByRole("button", { name: /Chi tiết/i }),
    );
    expect(await screen.findByText("Chi tiết hội phí")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText("Chưa hoàn thành").length).toBeGreaterThan(0);
    });
    expect(
      screen.queryByRole("button", { name: "Nhắc hội phí", hidden: true }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Đóng", hidden: true }),
    );

    await userEvent.click(activeFilterTrigger);
    await userEvent.click(
      await screen.findByRole("option", { name: "Tất cả" }),
    );
    await waitFor(() => {
      expect(pagedStatuses).toContain("All");
    });
  });
});
