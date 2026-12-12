import { http, HttpResponse } from "msw";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sponsor from "../../../pages/Sponsor/Sponsor";
import type {
  MainContext,
  PageAction,
} from "../../../layouts/MainScreen/MainScreen";
import { initialSponsors } from "../../../mocks/data/sponsor.mock";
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

const setupSponsorApp = (
  permisions: string[] = ["9.1", "9.2", "9.3"],
  withDefaultListMock = true,
) => {
  seedAuthenticatedUser({
    fullName: "Hoàng Huy",
    username: "hoanghuy",
    permisions,
  });
  const handlers = [
    http.get("/api/Authenticate/verify", () =>
      HttpResponse.json({
        valid: true,
        fullName: "Hoàng Huy",
        username: "hoanghuy",
        permisions,
      }),
    ),
  ];
  if (withDefaultListMock) {
    handlers.push(
      http.get("/api/Sponsor/admin/:from/:to/:memberCode/:page/:size", () =>
        HttpResponse.json(
          initialSponsors.slice(0, 2).map((item) => ({
            ...item,
            fileNames: item.files.map((f) => f.split("/").pop() ?? f),
          })),
        ),
      ),
      http.get("/api/Sponsor/admin/count/:from/:to/:memberCode", () =>
        HttpResponse.json(2),
      ),
    );
  }
  server.use(...handlers);
  return mountIntegrationRoutes(
    [
      {
        path: "/",
        element: <TestLayout />,
        children: [{ path: "sponsors", element: <Sponsor /> }],
      },
    ],
    ["/sponsors"],
  );
};

describe("Sponsor Integration (IT-SPON-01, IT-SPON-02)", () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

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

  beforeEach(() => {
    URL.createObjectURL = jest.fn(() => "blob:mock-sponsor-url");
    URL.revokeObjectURL = jest.fn();
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  test("IT-SPON-01: tải danh sách tài trợ và xóa bản ghi qua ConfirmModal", async () => {
    let deletedId = "";
    server.use(
      http.delete("/api/Sponsor/:id", ({ params }) => {
        deletedId = String(params.id);
        return new HttpResponse("true", { status: 200 });
      }),
    );

    setupSponsorApp();

    const table = await screen.findByRole("table");
    expect(
      await within(table).findByText("Công ty Cổ phần Công nghệ Alta"),
    ).toBeVisible();

    const deleteButtons = within(table).getAllByRole("button", {
      name: /Xóa/i,
    });
    await userEvent.click(deleteButtons[0]);
    await userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));

    await waitFor(() => {
      expect(deletedId).toBe("1");
    });
  });

  test("IT-SPON-02: mở chi tiết tài trợ, tải tệp đính kèm và xuất file CSV", async () => {
    setupSponsorApp();

    const table = await screen.findByRole("table");
    await within(table).findByText("Công ty Cổ phần Công nghệ Alta");

    const infoButtons = within(table).getAllByRole("button", {
      name: /Chi tiết/i,
    });
    await userEvent.click(infoButtons[0]);

    const fileLink = await screen.findByText("bien-ban-tai-tro-fpt-2026.pdf");
    await userEvent.click(fileLink);

    await waitFor(() => {
      expect(URL.createObjectURL).toHaveBeenCalled();
    });

    await userEvent.click(screen.getByText("Đóng"));
    await userEvent.click(
      screen.getByRole("button", { name: "Xuất file (.csv)" }),
    );

    await waitFor(() => {
      expect(URL.createObjectURL).toHaveBeenCalledTimes(2);
    });
  });

  test("IT-SPON-01 (permission): user chỉ có quyền 9.1 không thấy nút Thêm mới và Xóa", async () => {
    setupSponsorApp(["9.1"]);

    const table = await screen.findByRole("table");
    await within(table).findByText("Công ty Cổ phần Công nghệ Alta");

    expect(
      screen.queryByRole("button", { name: "Thêm mới" }),
    ).not.toBeInTheDocument();
    expect(
      within(table).queryByRole("button", { name: /Xóa/i }),
    ).not.toBeInTheDocument();
  });

  test("IT-SPON-01 (add flow): mở modal Thêm tài trợ, tự tính Thành tiền, đính kèm/gỡ file và POST FormData thành công", async () => {
    let postCalled = false;
    let listFetchCount = 0;

    server.use(
      http.get(
        "/api/Sponsor/admin/:from/:to/:memberCode/:page/:size",
        () => {
          listFetchCount += 1;
          return HttpResponse.json(
            initialSponsors.slice(0, 2).map((item) => ({
              ...item,
              fileNames: item.files.map((f) => f.split("/").pop() ?? f),
            })),
          );
        },
      ),
      http.get("/api/Search/count/*", () => HttpResponse.json({ count: 1 })),
      http.get("/api/Search/*", () =>
        HttpResponse.json([
          {
            loginCode: "HV01",
            memberName: "Công ty Tài Trợ A",
            email: "a@sponsor.vn",
            memberType: "1",
            field: "",
            market: "",
            targetCustomers: "",
            size: "",
          },
        ]),
      ),
      http.get("/api/Authenticate/profile/:loginCode", () =>
        HttpResponse.json({ memberCode: "M001" }),
      ),
      http.post("/api/Sponsor", () => {
        postCalled = true;
        return HttpResponse.json({ id: 99 });
      }),
      http.get("/api/Sponsor/admin/count/:from/:to/:memberCode", () =>
        HttpResponse.json(2),
      ),
    );

    setupSponsorApp(["9.1", "9.2", "9.3"], false);
    await screen.findByRole("table");

    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    expect(await screen.findByText("Thêm tài trợ")).toBeInTheDocument();

    await userEvent.click(
      await screen.findByRole("combobox", {
        name: "Người tài trợ (Tên Khách hàng)",
        hidden: true,
      }),
    );
    await userEvent.click(
      await screen.findByRole("option", {
        name: "Công ty Tài Trợ A (HV01)",
        hidden: true,
      }),
    );

    const dialog = screen.getByRole("dialog", { hidden: true });
    await userEvent.type(
      within(dialog).getByLabelText(/Ngày tài trợ/i),
      "2026-04-10",
    );
    await userEvent.type(
      screen.getByPlaceholderText("Nhập nội dung"),
      "Tài trợ hội nghị thường niên",
    );
    await userEvent.type(
      screen.getByPlaceholderText("Nhập sản phẩm tài trợ"),
      "Laptop",
    );
    await userEvent.type(screen.getByPlaceholderText("Nhập đơn vị"), "Chiếc");
    await userEvent.type(
      screen.getByPlaceholderText("Nhập đơn giá"),
      "15000000",
    );
    await userEvent.type(screen.getByPlaceholderText("Nhập số lượng"), "2");

    expect(screen.getByLabelText("Thành tiền")).toHaveTextContent("30.000.000");

    const fileInput = screen.getByLabelText("Đính kèm");
    const file1 = new File(["pdf"], "hop-dong.pdf", {
      type: "application/pdf",
    });
    const file2 = new File(["png"], "hoa-don.png", { type: "image/png" });
    await userEvent.upload(fileInput, [file1, file2]);
    expect(await screen.findByText("hop-dong.pdf")).toBeInTheDocument();
    expect(screen.getByText("hoa-don.png")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Bỏ tệp hoa-don.png", hidden: true }),
    );
    expect(screen.queryByText("hoa-don.png")).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Thêm", hidden: true }),
    );

    expect(
      await screen.findByText("Đã thêm tài trợ thành công."),
    ).toBeVisible();
    expect(postCalled).toBe(true);
    expect(listFetchCount).toBeGreaterThanOrEqual(2);
  });

  test("IT-SPON-01 (validation): kiểm tra bắt buộc, số lượng/đơn giá không hợp lệ và tệp sai định dạng", async () => {
    server.use(
      http.get("/api/Search/count/*", () => HttpResponse.json({ count: 1 })),
      http.get("/api/Search/*", () =>
        HttpResponse.json([
          {
            loginCode: "HV01",
            memberName: "Công ty A",
            email: "a@hca.vn",
            memberType: "1",
            field: "",
            market: "",
            targetCustomers: "",
            size: "",
          },
        ]),
      ),
    );

    setupSponsorApp();
    await screen.findByRole("table");
    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    await screen.findByText("Thêm tài trợ");

    await userEvent.click(
      screen.getByRole("button", { name: "Thêm", hidden: true }),
    );
    expect(
      await screen.findByText("Vui lòng chọn người tài trợ."),
    ).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText("Nhập đơn giá"), "0");
    await userEvent.type(screen.getByPlaceholderText("Nhập số lượng"), "1.5");
    await userEvent.click(
      screen.getByRole("button", { name: "Thêm", hidden: true }),
    );

    const alerts = screen.getAllByRole("alert", { hidden: true });
    expect(alerts.length).toBeGreaterThanOrEqual(3);

    const fileInput = screen.getByLabelText("Đính kèm");
    const badFile = new File(["virus"], "script.exe", {
      type: "application/x-msdownload",
    });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(
      await screen.findByText(/định dạng|không hỗ trợ|chỉ chấp nhận/i),
    ).toBeInTheDocument();
  });

  test("IT-SPON-01 (BE profile & msg errors): memberCode > 5 ký tự và BE trả 'Member code does not exist'", async () => {
    let profileMemberCode = "TOOLONG123";
    server.use(
      http.get("/api/Search/count/*", () => HttpResponse.json({ count: 1 })),
      http.get("/api/Search/*", () =>
        HttpResponse.json([
          {
            loginCode: "HV01",
            memberName: "Công ty A",
            email: "a@hca.vn",
            memberType: "1",
            field: "",
            market: "",
            targetCustomers: "",
            size: "",
          },
        ]),
      ),
      http.get("/api/Authenticate/profile/:loginCode", () =>
        HttpResponse.json({ memberCode: profileMemberCode }),
      ),
      http.post("/api/Sponsor", () =>
        HttpResponse.json({ msg: "Member code does not exist" }),
      ),
    );

    setupSponsorApp();
    await screen.findByRole("table");
    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    await userEvent.click(
      await screen.findByRole("combobox", {
        name: "Người tài trợ (Tên Khách hàng)",
        hidden: true,
      }),
    );
    await userEvent.click(
      await screen.findByRole("option", {
        name: "Công ty A (HV01)",
        hidden: true,
      }),
    );
    const dialog = screen.getByRole("dialog", { hidden: true });
    await userEvent.type(
      within(dialog).getByLabelText(/Ngày tài trợ/i),
      "2026-04-10",
    );
    await userEvent.type(
      screen.getByPlaceholderText("Nhập nội dung"),
      "Nội dung",
    );
    await userEvent.type(
      screen.getByPlaceholderText("Nhập sản phẩm tài trợ"),
      "Quà tặng",
    );
    await userEvent.type(screen.getByPlaceholderText("Nhập đơn vị"), "Bộ");
    await userEvent.type(screen.getByPlaceholderText("Nhập đơn giá"), "100000");
    await userEvent.type(screen.getByPlaceholderText("Nhập số lượng"), "1");

    await userEvent.click(
      screen.getByRole("button", { name: "Thêm", hidden: true }),
    );
    expect(
      (await screen.findAllByText("Mã thành viên tối đa 5 ký tự.")).length,
    ).toBeGreaterThan(0);

    profileMemberCode = "M001";
    await userEvent.click(
      screen.getByRole("button", { name: "Thêm", hidden: true }),
    );
    expect(
      (await screen.findAllByText("Mã thành viên không tồn tại.")).length,
    ).toBeGreaterThan(0);
  });

  test("IT-SPON-01 (modal reset): đóng modal khi đang nhập dở và mở lại phải xóa sạch dữ liệu cũ", async () => {
    server.use(http.get("/api/Search/*", () => HttpResponse.json([])));
    setupSponsorApp();
    await screen.findByRole("table");

    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    await userEvent.type(
      screen.getByPlaceholderText("Nhập nội dung"),
      "Dữ liệu nháp",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Hủy", hidden: true }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Đồng ý", hidden: true }),
    );

    await userEvent.click(
      await screen.findByRole("button", { name: "Thêm mới" }),
    );
    expect(screen.getByPlaceholderText("Nhập nội dung")).toHaveValue("");
  });

  test("IT-SPON-01 (search & pagination delete fallback): tìm kiếm Enter, sang trang 2 và xóa bản ghi cuối cùng tự lùi về trang 1", async () => {
    let page2Deleted = false;
    const requestedPages: string[] = [];

    server.use(
      http.get(
        "/api/Sponsor/admin/:from/:to/:memberCode/:page/:size",
        ({ params }) => {
          const p = String(params.page);
          requestedPages.push(p);
          if (p === "2") {
            return HttpResponse.json(
              page2Deleted
                ? []
                : [
                    {
                      ...initialSponsors[0],
                      id: 77,
                      memberName: "Bản ghi trang 2",
                      fileNames: [],
                    },
                  ],
            );
          }
          return HttpResponse.json(
            Array.from({ length: 6 }, (_, i) => ({
              ...initialSponsors[0],
              id: i + 1,
              memberName: `Nhà tài trợ ${i + 1}`,
              fileNames: [],
            })),
          );
        },
      ),
      http.get(
        "/api/Sponsor/admin/count/:from/:to/:memberCode",
        () => HttpResponse.json(page2Deleted ? 6 : 7),
      ),
      http.delete("/api/Sponsor/:id", () => {
        page2Deleted = true;
        return new HttpResponse("true", { status: 200 });
      }),
    );

    setupSponsorApp(["9.1", "9.2", "9.3"], false);
    const table = await screen.findByRole("table");
    expect(await within(table).findByText("Nhà tài trợ 1")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "2" }));
    expect(await within(table).findByText("Bản ghi trang 2")).toBeVisible();

    await userEvent.click(
      within(table).getByRole("button", { name: "Xóa tài trợ 77" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));

    expect(
      await screen.findByText("Đã xóa tài trợ thành công."),
    ).toBeVisible();
    await waitFor(() => {
      expect(within(table).getByText("Nhà tài trợ 1")).toBeVisible();
    });
    expect(requestedPages[requestedPages.length - 1]).toBe("1");
  });

  test("IT-SPON-01 (delete cancel & error): hủy ConfirmModal không gọi DELETE; DELETE lỗi 500 hiện toast lỗi", async () => {
    let deleteCount = 0;
    server.use(
      http.delete("/api/Sponsor/:id", () => {
        deleteCount += 1;
        return new HttpResponse(null, { status: 500 });
      }),
    );

    setupSponsorApp();
    const table = await screen.findByRole("table");
    await within(table).findByText("Công ty Cổ phần Công nghệ Alta");

    const delBtn = within(table).getAllByRole("button", { name: /Xóa/i })[0];
    await userEvent.click(delBtn);
    await userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(deleteCount).toBe(0);

    await userEvent.click(delBtn);
    await userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));
    expect(await screen.findByText(/xóa tài trợ/i)).toBeVisible();
    expect(deleteCount).toBe(1);
  });

  test("IT-SPON-02 (API errors): GET danh sách 500 và tải tệp đính kèm 404 hiện toast lỗi", async () => {
    server.use(
      http.get(
        "/api/Sponsor/download/:id/:fileName",
        () => new HttpResponse(null, { status: 404 }),
      ),
    );

    const view1 = setupSponsorApp();
    const table = await screen.findByRole("table");
    await within(table).findByText("Công ty Cổ phần Công nghệ Alta");
    await userEvent.click(
      within(table).getAllByRole("button", { name: /Chi tiết/i })[0],
    );
    await userEvent.click(
      await screen.findByText("bien-ban-tai-tro-fpt-2026.pdf"),
    );
    expect(
      (
        await screen.findAllByText(
          /Tải tệp tài trợ thất bại|Không thể tải tệp/i,
        )
      ).length,
    ).toBeGreaterThan(0);
    view1.unmount();

    server.use(
      http.get(
        "/api/Sponsor/admin/:from/:to/:memberCode/:page/:size",
        () => new HttpResponse(null, { status: 500 }),
      ),
      http.get(
        "/api/Sponsor/admin/count/:from/:to/:memberCode",
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    setupSponsorApp(["9.1", "9.2", "9.3"], false);
    const toasts = await screen.findAllByRole("status");
    expect(toasts).toHaveLength(1);
    expect(toasts[0]).toHaveTextContent(
      /tải danh sách tài trợ|Lấy danh sách tài trợ/i,
    );
  });

  test("IT-SPON-01 (RBAC granular): không có 9.1 báo không có quyền; tách lẻ 9.1+9.2 và 9.1+9.3", async () => {
    let apiCalled = false;
    server.use(
      http.get(
        "/api/Sponsor/admin/:from/:to/:memberCode/:page/:size",
        () => {
          apiCalled = true;
          return HttpResponse.json(
            initialSponsors.slice(0, 1).map((item) => ({
              ...item,
              fileNames: [],
            })),
          );
        },
      ),
    );

    const viewNoRead = setupSponsorApp([]);
    expect(
      (await screen.findAllByText("Bạn không có quyền xem tài trợ.")).length,
    ).toBeGreaterThan(0);
    expect(apiCalled).toBe(false);
    viewNoRead.unmount();

    const viewDeleteOnly = setupSponsorApp(["9.1", "9.2"]);
    const tableDel = await screen.findByRole("table");
    await within(tableDel).findByText("Công ty Cổ phần Công nghệ Alta");
    expect(
      screen.queryByRole("button", { name: "Thêm mới" }),
    ).not.toBeInTheDocument();
    expect(
      within(tableDel).getAllByRole("button", { name: /Xóa/i }).length,
    ).toBeGreaterThan(0);
    viewDeleteOnly.unmount();

    setupSponsorApp(["9.1", "9.3"]);
    const tableAdd = await screen.findByRole("table");
    await within(tableAdd).findByText("Công ty Cổ phần Công nghệ Alta");
    expect(
      await screen.findByRole("button", { name: "Thêm mới" }),
    ).toBeInTheDocument();
    expect(
      within(tableAdd).queryByRole("button", { name: /Xóa/i }),
    ).not.toBeInTheDocument();
  });

  test("IT-SPON-01 (search Enter): gõ từ khóa và nhấn Enter gọi API với searchText mới", async () => {
    const searchUrls: string[] = [];
    server.use(
      http.get(
        "/api/Sponsor/admin/:from/:to/:memberCode/:page/:size",
        ({ request }) => {
          searchUrls.push(request.url);
          return HttpResponse.json(
            initialSponsors.slice(0, 1).map((item) => ({
              ...item,
              fileNames: [],
            })),
          );
        },
      ),
      http.get("/api/Sponsor/admin/count/:from/:to/:memberCode", () =>
        HttpResponse.json(1),
      ),
    );
    setupSponsorApp(["9.1", "9.2", "9.3"], false);

    await screen.findByRole("table");

    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(searchInput, "Alta{Enter}");

    await waitFor(() => {
      expect(searchUrls.some((u) => u.includes("Alta"))).toBe(true);
    });
  });

  test("IT-SPON-03: hiển thị Người nhận từ API trên bảng và modal chi tiết tài trợ", async () => {
    server.use(
      http.get("/api/Sponsor/admin/:from/:to/:memberCode/:page/:size", () =>
        HttpResponse.json([
          {
            ...initialSponsors[0],
            receivedBy: "Nguyễn Văn Tài",
            receivedByUserName: "HCA001",
            fileNames: [],
          },
        ]),
      ),
      http.get("/api/Sponsor/admin/count/:from/:to/:memberCode", () =>
        HttpResponse.json({ count: 1, sum: 50000000 }),
      ),
    );
    setupSponsorApp(["9.1", "9.2", "9.3"], false);

    const table = await screen.findByRole("table");
    expect(await within(table).findByText("Nguyễn Văn Tài")).toBeVisible();

    await userEvent.click(
      within(table).getByRole("button", { name: /Chi tiết/i }),
    );
    expect(await screen.findByLabelText("Người nhận")).toHaveTextContent(
      "Nguyễn Văn Tài",
    );
  });
});
