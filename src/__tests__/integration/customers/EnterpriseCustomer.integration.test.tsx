import {
  screen,
  waitForElementToBeRemoved,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { customerPartnerRoutes } from "../../../routers/customerPartnerRoutes";
import {
  mountMainLayoutRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";
import { http, HttpResponse } from "msw";
jest.setTimeout(15000);

const server = setupMswServer();

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
});

const fullEnterpriseUser = {
  username: "admin.dn@hca.org.vn",
  fullName: "Quản trị Doanh nghiệp",
  permisions: ["4.1", "4.2", "4.3", "4.4"],
};

describe("Khách hàng Doanh nghiệp Integration (IT-ENT-01, IT-ENT-02)", () => {
  // =========================================================================
  // IT-ENT-01: Danh sách, bộ lọc, tìm kiếm và phân trang doanh nghiệp
  // =========================================================================
  test("IT-ENT-01: Hiển thị danh sách doanh nghiệp, phân trang và tìm kiếm theo mã DN001", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise"],
      fullEnterpriseUser,
    );

    // Trang 1 hiển thị 6 doanh nghiệp đầu (DN001 -> DN006)
    expect(
      await screen.findByRole("cell", { name: "DN001" }, { timeout: 3000 }),
    ).toBeVisible();
    expect(screen.getByRole("cell", { name: "DN006" })).toBeVisible();
    expect(
      screen.queryByRole("cell", { name: "DN007" }),
    ).not.toBeInTheDocument();

    // Sang trang 2 -> thấy DN007
    await userEvent.click(screen.getByRole("button", { name: "2" }));
    expect(await screen.findByRole("cell", { name: "DN007" })).toBeVisible();

    // Quay lại trang 1 và tìm kiếm từ khóa "DN001"
    await userEvent.click(screen.getByRole("button", { name: "1" }));
    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(searchInput, "DN001{enter}");

    expect(
      await screen.findByRole("cell", { name: "DN001" }, { timeout: 3000 }),
    ).toBeVisible();
    expect(
      screen.queryByRole("cell", { name: "DN002" }),
    ).not.toBeInTheDocument();
  });

  test("IT-ENT-01: Lọc danh sách doanh nghiệp theo Lĩnh vực", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise"],
      fullEnterpriseUser,
    );

    expect(
      await screen.findByRole("cell", { name: "DN001" }, { timeout: 3000 }),
    ).toBeVisible();

    await userEvent.click(screen.getByLabelText("Lĩnh vực"));
    const fieldOptions = await screen.findAllByRole("option");
    expect(fieldOptions.length).toBeGreaterThan(1);
    await userEvent.click(fieldOptions[1]);

    expect(await screen.findByRole("table")).toBeVisible();
  });

  test("IT-ENT-01: Tìm kiếm theo Mã số thuế khớp cả danh sách lẫn phân trang", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise"],
      fullEnterpriseUser,
    );

    expect(
      await screen.findByRole("cell", { name: "DN001" }, { timeout: 3000 }),
    ).toBeVisible();

    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(searchInput, "0301234567{enter}");

    expect(
      await screen.findByRole("cell", { name: "DN001" }, { timeout: 3000 }),
    ).toBeVisible();
    // Kết quả lọc chỉ còn 1 dòng header + 1 dòng DN001 = 2 rows (ẩn thanh phân trang)
    expect(screen.getAllByRole("row")).toHaveLength(2);
  });

  // =========================================================================
  // IT-ENT-02: Validate, Tạo mới, Xem chi tiết, Chỉnh sửa và Xóa doanh nghiệp
  // =========================================================================
  test("IT-ENT-02: Validate báo lỗi khi submit form tạo mới doanh nghiệp để trống trường bắt buộc", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise", "/customers/enterprise/new"],
      fullEnterpriseUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Thêm Khách hàng" }),
    ).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    const alerts = await screen.findAllByRole("alert");
    expect(alerts.length).toBeGreaterThanOrEqual(5);
  });

  test("IT-ENT-02: Tạo mới doanh nghiệp thành công (kèm người đứng đầu & contact)", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise", "/customers/enterprise/new"],
      fullEnterpriseUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Thêm Khách hàng" }),
    ).toBeVisible();

    const uniqueCode = `DN${Date.now().toString().slice(-4)}`;
    await userEvent.type(screen.getByLabelText(/Mã đăng nhập/i), uniqueCode);
    await userEvent.type(
      screen.getByLabelText(/Tên doanh nghiệp \(Tiếng Việt\)/i),
      "Công ty Cổ phần Công nghệ Kiểm Thử",
    );
    await userEvent.type(
      screen.getByLabelText(/Địa chỉ trụ sở chính/i),
      "123 Nguyễn Văn Cừ, Quận 5, TP.HCM",
    );

    const phoneInputs = screen.getAllByLabelText(/Số điện thoại/i);
    const emailInputs = screen.getAllByLabelText(/Email/i);
    const fullNameInputs = screen.getAllByLabelText(/Họ và tên/i);
    const positionInputs = screen.getAllByLabelText(/Chức vụ/i);

    await userEvent.type(phoneInputs[0], "02838123456");
    await userEvent.type(emailInputs[0], "contact@dnnew.vn");
    await userEvent.type(emailInputs[1], "ceo@dnnew.vn");

    await userEvent.type(
      fullNameInputs[fullNameInputs.length - 1],
      "Lê Thị Kết Nối",
    );
    await userEvent.type(
      positionInputs[positionInputs.length - 1],
      "Trưởng phòng Kinh doanh",
    );
    await userEvent.type(
      phoneInputs[phoneInputs.length - 1],
      "0909888777",
    );
    await userEvent.type(
      emailInputs[emailInputs.length - 1],
      "ketnoi@dnnew.vn",
    );

    const femaleRadios = screen.getAllByRole("radio", { name: "Nữ" });
    await userEvent.click(femaleRadios[femaleRadios.length - 1]);

    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    const toastEl = await screen.findByText(
      `Đã thêm khách hàng doanh nghiệp ${uniqueCode} Công ty Cổ phần Công nghệ Kiểm Thử`,
    );
    expect(toastEl).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Đóng thông báo" }),
    ).toHaveLength(1);
    expect(router.state.location.pathname).toBe("/customers/enterprise");
  });

  test("IT-ENT-02: Xem chi tiết và Chỉnh sửa khách hàng doanh nghiệp DN001 thành công", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise", "/customers/enterprise/DN001"],
      fullEnterpriseUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Chi tiết Khách hàng" }),
    ).toBeVisible();
    expect((await screen.findAllByText("DN001")).length).toBeGreaterThanOrEqual(
      1,
    );

    // Chuyển sang màn Chỉnh sửa
    await userEvent.click(screen.getByRole("button", { name: "Chỉnh sửa" }));
    expect(
      await screen.findByRole("heading", { name: "Chỉnh sửa Khách hàng" }),
    ).toBeVisible();

    const nameViInput = screen.getByLabelText(/Tên doanh nghiệp \(Tiếng Việt\)/i);
    await userEvent.clear(nameViInput);
    await userEvent.type(nameViInput, "Công ty DN001 Đã Cập Nhật");

    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    const alerts = screen.queryAllByRole("alert");
    if (alerts.length > 0) {
      const emailInputs = screen.getAllByLabelText(/Email/i);
      for (const input of emailInputs) {
        if (!(input as HTMLInputElement).value) {
          await userEvent.type(input, "update@dn001.vn");
        }
      }
      await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    }

    const toastEl = await screen.findByText("DN001 - Công ty DN001 Đã Cập Nhật");
    expect(toastEl).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Đóng thông báo" }),
    ).toHaveLength(1);
    // EnterpriseEdit gọi navigate(-1) nên quay lại đúng route Chi tiết trước đó
    expect(router.state.location.pathname).toBe("/customers/enterprise/DN001");
  });

  test("IT-ENT-02: Xóa khách hàng doanh nghiệp qua ActionMenu và xác nhận ConfirmModal", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise"],
      fullEnterpriseUser,
    );

    const dn001Cell = await screen.findByRole("cell", { name: "DN001" });

    // Mở menu hành động ở hàng đầu tiên (DN001)
    const rows = screen.getAllByRole("row");
    const firstDataRow = rows[1];
    await userEvent.click(
      within(firstDataRow).getByRole("button", { name: "Mở menu hành động" }),
    );

    await userEvent.click(await screen.findByText("Xóa"));

    // ConfirmModal mở lên với nút "Đồng ý"
    await userEvent.click(
      await screen.findByRole("button", { name: "Đồng ý" }),
    );

    await waitForElementToBeRemoved(dn001Cell);
    expect(
      screen.queryByRole("cell", { name: "DN001" }),
    ).not.toBeInTheDocument();
  });
  // =========================================================================
  // BỔ SUNG: Edge Case & Error Handling (API 400 / 500)
  // =========================================================================
  test("IT-ENT-02 (Edge Case): Báo lỗi rõ khi tạo doanh nghiệp trùng Mã đăng nhập (API 400)", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      const { router } = mountMainLayoutRoutes(
        customerPartnerRoutes,
        ["/customers/enterprise", "/customers/enterprise/new"],
        fullEnterpriseUser,
      );

      expect(
        await screen.findByRole("heading", { name: "Thêm Khách hàng" }),
      ).toBeVisible();

      await userEvent.type(screen.getByLabelText(/Mã đăng nhập/i), "DN001");
      await userEvent.type(
        screen.getByLabelText(/Tên doanh nghiệp \(Tiếng Việt\)/i),
        "Công ty Trùng Mã DN001",
      );
      await userEvent.type(
        screen.getByLabelText(/Địa chỉ trụ sở chính/i),
        "123 Nguyễn Văn Cừ, Quận 5, TP.HCM",
      );

      const phoneInputs = screen.getAllByLabelText(/Số điện thoại/i);
      const emailInputs = screen.getAllByLabelText(/Email/i);
      const fullNameInputs = screen.getAllByLabelText(/Họ và tên/i);
      const positionInputs = screen.getAllByLabelText(/Chức vụ/i);

      await userEvent.type(phoneInputs[0], "02838123456");
      await userEvent.type(emailInputs[0], "dup@dn001.vn");
      await userEvent.type(emailInputs[1], "ceo.dup@dn001.vn");
      await userEvent.type(
        fullNameInputs[fullNameInputs.length - 1],
        "Nguyễn Trùng Mã",
      );
      await userEvent.type(
        positionInputs[positionInputs.length - 1],
        "Giám đốc",
      );
      await userEvent.type(phoneInputs[phoneInputs.length - 1], "0909111222");
      await userEvent.type(emailInputs[emailInputs.length - 1], "contact@dn001.vn");

      const maleRadios = screen.getAllByRole("radio", { name: "Nam" });
      await userEvent.click(maleRadios[maleRadios.length - 1]);

      await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

      expect(await screen.findByRole("status")).toBeVisible();
      expect(router.state.location.pathname).toBe("/customers/enterprise/new");
    } finally {
      logSpy.mockRestore();
    }
  });

  test("IT-ENT-02 (Error Handling): Báo lỗi rõ khi API tạo doanh nghiệp gặp sự cố Server 500", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      server.use(
        http.post("/api/EnterpriseCustomer", () => {
          return HttpResponse.json(
            { message: "Internal Server Error" },
            { status: 500 },
          );
        }),
      );

      const { router } = mountMainLayoutRoutes(
        customerPartnerRoutes,
        ["/customers/enterprise", "/customers/enterprise/new"],
        fullEnterpriseUser,
      );

      expect(
        await screen.findByRole("heading", { name: "Thêm Khách hàng" }),
      ).toBeVisible();

      await userEvent.type(screen.getByLabelText(/Mã đăng nhập/i), "DN500ERR");
      await userEvent.type(
        screen.getByLabelText(/Tên doanh nghiệp \(Tiếng Việt\)/i),
        "Công ty Lỗi Server 500",
      );
      await userEvent.type(
        screen.getByLabelText(/Địa chỉ trụ sở chính/i),
        "456 Lê Lợi, Quận 1, TP.HCM",
      );

      const phoneInputs = screen.getAllByLabelText(/Số điện thoại/i);
      const emailInputs = screen.getAllByLabelText(/Email/i);
      const fullNameInputs = screen.getAllByLabelText(/Họ và tên/i);
      const positionInputs = screen.getAllByLabelText(/Chức vụ/i);

      await userEvent.type(phoneInputs[0], "02838654321");
      await userEvent.type(emailInputs[0], "err500@dn.vn");
      await userEvent.type(emailInputs[1], "ceo.err500@dn.vn");
      await userEvent.type(
        fullNameInputs[fullNameInputs.length - 1],
        "Trần Lỗi Mạng",
      );
      await userEvent.type(
        positionInputs[positionInputs.length - 1],
        "Trưởng phòng",
      );
      await userEvent.type(phoneInputs[phoneInputs.length - 1], "0909333444");
      await userEvent.type(emailInputs[emailInputs.length - 1], "c500@dn.vn");

      const femaleRadios = screen.getAllByRole("radio", { name: "Nữ" });
      await userEvent.click(femaleRadios[femaleRadios.length - 1]);

      await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

      expect(await screen.findByRole("status")).toBeVisible();
      expect(router.state.location.pathname).toBe("/customers/enterprise/new");
    } finally {
      logSpy.mockRestore();
    }
  });

  test("IT-ENT-03 (delete-check): gọi delete-check trước khi mở ConfirmModal và hiện cảnh báo công nợ/lịch sử nếu có", async () => {
    let checkedCode: string | null = null;
    const warningMsg =
      "Hội viên DN001 đang còn nợ 5.000.000 đ hội phí, đã đóng 6.000.000 đ.";

    server.use(
      http.get("/api/Payment/delete-check/:loginCode", ({ params }) => {
        checkedCode = String(params.loginCode || "");
        return HttpResponse.json({
          loginCode: checkedCode,
          memberType: "Enterprise",
          fullName: "Công ty Cổ phần Công nghệ Alta",
          isActive: true,
          isDeleted: false,
          unpaidAmount: 5000000,
          paidAmount: 6000000,
          paymentCount: 1,
          sponsorCount: 0,
          hasDebtOrHistory: true,
          warningMessage: warningMsg,
        });
      }),
    );

    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise"],
      fullEnterpriseUser,
    );

    await screen.findByRole("cell", { name: "DN001" });
    const rows = screen.getAllByRole("row");
    await userEvent.click(
      within(rows[1]).getByRole("button", { name: "Mở menu hành động" }),
    );
    await userEvent.click(await screen.findByText("Xóa"));

    const alertBox = await screen.findByRole("alert");
    expect(checkedCode).toBe("DN001");
    expect(alertBox).toHaveTextContent(warningMsg);

    await userEvent.click(screen.getByRole("button", { name: "Hủy" }));
  });
});