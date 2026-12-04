import {
  act,
  screen,
  waitForElementToBeRemoved,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { customerPartnerRoutes } from "../../../routers/customerPartnerRoutes";
import {
  mountMainLayoutRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";

jest.setTimeout(15000);

const server = setupMswServer();

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
});

const fullIndividualUser = {
  username: "admin.cn@hca.org.vn",
  fullName: "Quản trị Cá nhân",
  permisions: ["5.1", "5.2", "5.3", "5.4"],
};

describe("Khách hàng Cá nhân Integration (IT-IND-01, IT-IND-02)", () => {
  // =========================================================================
  // IT-IND-01: Danh sách, bộ lọc, tìm kiếm và phân trang khách hàng cá nhân
  // =========================================================================
  test("IT-IND-01: Hiển thị danh sách khách hàng cá nhân, phân trang và tìm kiếm theo mã CN001", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/individual"],
      fullIndividualUser,
    );

    // Trang 1 hiển thị 6 khách hàng cá nhân đầu (CN001 -> CN006)
    expect(
      await screen.findByRole("cell", { name: "CN001" }, { timeout: 3000 }),
    ).toBeVisible();
    expect(screen.getByRole("cell", { name: "CN006" })).toBeVisible();
    expect(
      screen.queryByRole("cell", { name: "CN007" }),
    ).not.toBeInTheDocument();

    // Chuyển sang trang 2 -> thấy CN007
    await userEvent.click(screen.getByRole("button", { name: "2" }));
    expect(await screen.findByRole("cell", { name: "CN007" })).toBeVisible();

    // Quay lại trang 1 và tìm kiếm từ khóa "CN001"
    await userEvent.click(screen.getByRole("button", { name: "1" }));
    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(searchInput, "CN001{enter}");

    expect(await screen.findByRole("cell", { name: "CN001" })).toBeVisible();
    expect(
      screen.queryByRole("cell", { name: "CN002" }),
    ).not.toBeInTheDocument();
  });

  test("IT-IND-01: Lọc danh sách khách hàng cá nhân theo Chức danh BCH", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/individual"],
      fullIndividualUser,
    );

    expect(await screen.findByRole("cell", { name: "CN001" })).toBeVisible();

    await userEvent.click(screen.getByLabelText("Chức danh BCH"));
    const titleOptions = await screen.findAllByRole("option");
    expect(titleOptions.length).toBeGreaterThan(1);
    await userEvent.click(titleOptions[1]);

    expect(await screen.findByRole("table")).toBeVisible();
  });

  test("IT-IND-01 (Bắt lỗi BE): Tìm kiếm theo số điện thoại trả về đúng khách hàng cá nhân", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/individual"],
      fullIndividualUser,
    );

    expect(await screen.findByRole("cell", { name: "CN001" })).toBeVisible();

    // SĐT thực tế của CN001 trong fixture là 0912345678.
    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(searchInput, "0912345678{enter}");

    expect(await screen.findByRole("cell", { name: "CN001" })).toBeVisible();
    // Danh sách và API đếm phải cùng áp dụng điều kiện tìm kiếm theo phone.
    expect(
      screen.queryByRole("cell", { name: "CN002" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Không có dữ liệu phù hợp"),
    ).not.toBeInTheDocument();
    // Chỉ còn header + 1 dòng dữ liệu CN001.
    expect(screen.getAllByRole("row")).toHaveLength(2);
  });

  // =========================================================================
  // IT-IND-02: Validate, Tạo mới (Có BCH), Xem chi tiết, Chỉnh sửa, Xóa
  // =========================================================================
  test("IT-IND-02: Validate báo lỗi khi submit form tạo mới cá nhân rỗng", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/individual", "/customers/individual/new"],
      fullIndividualUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Thêm Khách hàng" }),
    ).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    const alerts = await screen.findAllByRole("alert");
    expect(alerts.length).toBeGreaterThanOrEqual(4);
  });

  test("IT-IND-02: Tạo mới khách hàng cá nhân có chọn Ban chấp hành (Chức danh & Nhiệm kỳ) thành công", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/individual", "/customers/individual/new"],
      fullIndividualUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Thêm Khách hàng" }),
    ).toBeVisible();

    const uniqueCode = `CN${Date.now().toString().slice(-4)}`;
    await userEvent.type(screen.getByLabelText(/Mã đăng nhập/i), uniqueCode);
    await userEvent.type(
      screen.getByLabelText(/Họ và tên/i),
      "Phạm Thị Cá Nhân",
    );

    const dateInputs = screen.getAllByLabelText(/Ngày sinh/i);
    await userEvent.type(dateInputs[0], "1996-08-15");

    await userEvent.click(screen.getByRole("radio", { name: "Nữ" }));
    await userEvent.type(screen.getByLabelText(/Số điện thoại/i), "0987654321");
    await userEvent.type(
      screen.getByLabelText(/Email/i),
      "canhan.new@hca.org.vn",
    );
    await userEvent.type(screen.getByLabelText(/Đơn vị/i), "Công ty Alta");

    // Chọn "Có" ở mục 3. Ban chấp hành -> mở thêm Chức danh & Nhiệm kỳ
    await userEvent.click(screen.getByRole("radio", { name: "Có" }));

    // Mở dropdown Chức danh (aria-label="Chức danh")
    await userEvent.click(screen.getByRole("button", { name: "Chức danh" }));
    const titleOptions = await screen.findAllByRole("option");
    await userEvent.click(titleOptions[0]);

    // Mở dropdown Nhiệm kỳ (aria-label="Nhiệm kỳ", Select multiple dùng checkbox)
    const termTrigger = screen.getByRole("button", { name: "Nhiệm kỳ" });
    await userEvent.click(termTrigger);
    const termCheckboxes = await screen.findAllByRole("checkbox");
    await userEvent.click(termCheckboxes[0]);
    await userEvent.click(termTrigger);

    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(
      await screen.findByText(
        `Đã thêm khách hàng ${uniqueCode} Phạm Thị Cá Nhân`,
      ),
    ).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Đóng thông báo" }),
    ).toHaveLength(1);
    expect(router.state.location.pathname).toBe("/customers/individual");
  });

  test("IT-IND-02: Xem chi tiết và Chỉnh sửa khách hàng cá nhân CN001 thành công", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/individual", "/customers/individual/CN001"],
      fullIndividualUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Chi tiết Khách hàng" }),
    ).toBeVisible();
    expect(await screen.findByLabelText(/Mã đăng nhập/i)).toBeVisible();

    await act(async () => {
      await router.navigate("/customers/individual/CN001/edit");
    });
    expect(
      await screen.findByRole("heading", { name: "Chỉnh sửa Khách hàng" }),
    ).toBeVisible();

    const nameInput = await screen.findByLabelText(/Họ và tên/i);
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, "Cá Nhân CN001 Đã Sửa");

    // Đảm bảo tất cả các trường bắt buộc của Individual đều hợp lệ trước khi Lưu
    const birthdayInput = screen.getAllByLabelText(
      /Ngày sinh/i,
    )[0] as HTMLInputElement;
    await userEvent.clear(birthdayInput);
    await userEvent.type(birthdayInput, "1990-01-01");

    const maleRadio = screen.getByRole("radio", {
      name: "Nam",
    }) as HTMLInputElement;
    const femaleRadio = screen.getByRole("radio", {
      name: "Nữ",
    }) as HTMLInputElement;
    if (!maleRadio.checked && !femaleRadio.checked) {
      await userEvent.click(maleRadio);
    }

    const phoneInput = screen.getByLabelText(
      /Số điện thoại/i,
    ) as HTMLInputElement;
    await userEvent.clear(phoneInput);
    await userEvent.type(phoneInput, "0901234567");

    const emailInput = screen.getByLabelText(/Email/i) as HTMLInputElement;
    await userEvent.clear(emailInput);
    await userEvent.type(emailInput, "cn001@hca.org.vn");

    const unitInput = screen.getByLabelText(/Đơn vị/i) as HTMLInputElement;
    if (!unitInput.value) {
      await userEvent.type(unitInput, "Công ty Alta");
    }

    const noBoardRadio = screen.getByRole("radio", {
      name: "Không",
    }) as HTMLInputElement;
    if (!noBoardRadio.checked) {
      await userEvent.click(noBoardRadio);
    }

    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(
      await screen.findByText("CN001 Cá Nhân CN001 Đã Sửa"),
    ).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Đóng thông báo" }),
    ).toHaveLength(1);
    // Mở từ Chi tiết -> Chỉnh sửa nên Lưu gọi navigate(-1) quay về lại Chi tiết; Đóng quay về Danh sách.
    expect(router.state.location.pathname).toBe("/customers/individual/CN001");
    await userEvent.click(await screen.findByRole("button", { name: "Đóng" }));
    expect(router.state.location.pathname).toBe("/customers/individual");
  });

  test("IT-IND-02: Xóa khách hàng cá nhân qua ActionMenu và xác nhận ConfirmModal", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/individual"],
      fullIndividualUser,
    );

    const cn001Cell = await screen.findByRole("cell", { name: "CN001" });

    const rows = screen.getAllByRole("row");
    const firstDataRow = rows[1];
    await userEvent.click(
      within(firstDataRow).getByRole("button", { name: "Mở menu hành động" }),
    );

    await userEvent.click(await screen.findByText("Xóa"));
    await userEvent.click(
      await screen.findByRole("button", { name: "Đồng ý" }),
    );

    await waitForElementToBeRemoved(cn001Cell);
    expect(
      screen.queryByRole("cell", { name: "CN001" }),
    ).not.toBeInTheDocument();
  });

  // =========================================================================
  // BỔ SUNG: Edge Case & Error Handling (API 400 / 500)
  // =========================================================================
  test("IT-IND-02 (Edge Case): Báo lỗi rõ khi tạo khách hàng cá nhân trùng Mã đăng nhập (API 400)", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      const { router } = mountMainLayoutRoutes(
        customerPartnerRoutes,
        ["/customers/individual", "/customers/individual/new"],
        fullIndividualUser,
      );

      expect(
        await screen.findByRole("heading", { name: "Thêm Khách hàng" }),
      ).toBeVisible();

      await userEvent.type(screen.getByLabelText(/Mã đăng nhập/i), "CN002");
      await userEvent.type(
        screen.getByLabelText(/Họ và tên/i),
        "Nguyễn Trùng Mã CN002",
      );
      const dateInputs = screen.getAllByLabelText(/Ngày sinh/i);
      await userEvent.type(dateInputs[0], "1995-03-10");
      await userEvent.click(screen.getByRole("radio", { name: "Nam" }));
      await userEvent.type(screen.getByLabelText(/Số điện thoại/i), "0911222333");
      await userEvent.type(
        screen.getByLabelText(/Email/i),
        "dup.cn002@hca.org.vn",
      );
      await userEvent.type(screen.getByLabelText(/Đơn vị/i), "Công ty Alta");
      await userEvent.click(screen.getByRole("radio", { name: "Không" }));

      await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

      expect(await screen.findByRole("status")).toBeVisible();
      expect(router.state.location.pathname).toBe("/customers/individual/new");
    } finally {
      logSpy.mockRestore();
    }
  });

  test("IT-IND-02 (Error Handling): Báo lỗi rõ khi API tạo khách hàng cá nhân gặp sự cố Server 500", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      server.use(
        http.post("/api/Individual", () => {
          return HttpResponse.json(
            { message: "Internal Server Error" },
            { status: 500 },
          );
        }),
      );

      const { router } = mountMainLayoutRoutes(
        customerPartnerRoutes,
        ["/customers/individual", "/customers/individual/new"],
        fullIndividualUser,
      );

      expect(
        await screen.findByRole("heading", { name: "Thêm Khách hàng" }),
      ).toBeVisible();

      await userEvent.type(screen.getByLabelText(/Mã đăng nhập/i), "CN500ERR");
      await userEvent.type(
        screen.getByLabelText(/Họ và tên/i),
        "Lê Lỗi Server 500",
      );
      const dateInputs = screen.getAllByLabelText(/Ngày sinh/i);
      await userEvent.type(dateInputs[0], "1994-11-22");
      await userEvent.click(screen.getByRole("radio", { name: "Nữ" }));
      await userEvent.type(screen.getByLabelText(/Số điện thoại/i), "0944555666");
      await userEvent.type(
        screen.getByLabelText(/Email/i),
        "err500.cn@hca.org.vn",
      );
      await userEvent.type(screen.getByLabelText(/Đơn vị/i), "Công ty Alta");
      await userEvent.click(screen.getByRole("radio", { name: "Không" }));

      await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

      await screen.findByRole("button", { name: "Thêm" });
      expect(router.state.location.pathname).toBe("/customers/individual/new");
    } finally {
      logSpy.mockRestore();
    }
  });
});