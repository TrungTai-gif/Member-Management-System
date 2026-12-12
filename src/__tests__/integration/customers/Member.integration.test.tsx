import { screen } from "@testing-library/react";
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

const fullCommitteeUser = {
  username: "admin.bch@hca.org.vn",
  fullName: "Quản trị BCH",
  permisions: ["3.1", "3.2", "3.3", "3.4"],
};

describe("Ban chấp hành Integration (IT-BCH-01, IT-BCH-02)", () => {
  // =========================================================================
  // IT-BCH-01: Danh sách, lọc, tìm kiếm và phân trang Ban chấp hành
  // =========================================================================
  test("IT-BCH-01: Hiển thị danh sách BCH, lọc theo trạng thái hoạt động và chuyển trang", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers"],
      fullCommitteeUser,
    );

    // Trang 1 hiển thị 6 bản ghi đầu tiên (BCH01 -> BCH06)
    expect(await screen.findByRole("cell", { name: "BCH01" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "BCH06" })).toBeVisible();
    expect(
      screen.queryByRole("cell", { name: "BCH07" }),
    ).not.toBeInTheDocument();

    // Chuyển sang trang 2 -> thấy BCH07
    await userEvent.click(screen.getByRole("button", { name: "2" }));
    expect(await screen.findByRole("cell", { name: "BCH07" })).toBeVisible();

    // Quay lại trang 1 và mở custom Filter "Tình trạng hoạt động" -> chọn "Ngưng hoạt động"
    await userEvent.click(screen.getByRole("button", { name: "1" }));
    await userEvent.click(screen.getByLabelText("Tình trạng hoạt động"));
    await userEvent.click(
      await screen.findByRole("option", { name: "Ngưng hoạt động" }),
    );

    expect(await screen.findByRole("cell", { name: "BCH05" })).toBeVisible();
    expect(
      screen.queryByRole("cell", { name: "BCH01" }),
    ).not.toBeInTheDocument();
  });

  test("IT-BCH-01: Tìm kiếm theo từ khóa mã BCH01 cập nhật đúng danh sách", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers"],
      fullCommitteeUser,
    );

    expect(await screen.findByRole("cell", { name: "BCH01" })).toBeVisible();

    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(searchInput, "BCH01{enter}");

    expect(await screen.findByRole("cell", { name: "BCH01" })).toBeVisible();
    expect(
      screen.queryByRole("cell", { name: "BCH02" }),
    ).not.toBeInTheDocument();
  });

  test("IT-BCH-01: Tìm kiếm theo số điện thoại khớp cả danh sách lẫn phân trang", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers"],
      fullCommitteeUser,
    );

    expect(await screen.findByRole("cell", { name: "BCH01" })).toBeVisible();

    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(searchInput, "0903123456{enter}");

    expect(await screen.findByRole("cell", { name: "BCH01" })).toBeVisible();
    // Kết quả lọc chỉ còn 1 dòng header + 1 dòng BCH01 = 2 rows (ẩn thanh phân trang)
    expect(screen.getAllByRole("row")).toHaveLength(2);
  });

  // =========================================================================
  // IT-BCH-02: Validate, Tạo mới, Xem chi tiết và Chỉnh sửa ủy viên BCH
  // =========================================================================
  test("IT-BCH-02: Validate bắt buộc khi submit form tạo mới BCH rỗng", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers", "/customers/committee-members/create"],
      fullCommitteeUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Thêm ban chấp hành" }),
    ).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(await screen.findByText(/Vui lòng chọn nhiệm kỳ/i)).toBeVisible();
    expect(screen.getAllByRole("alert").length).toBeGreaterThanOrEqual(5);
  });

  test("IT-BCH-02: Tạo mới ủy viên BCH thành công, hiện toast và quay về danh sách", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers", "/customers/committee-members/create"],
      fullCommitteeUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Thêm ban chấp hành" }),
    ).toBeVisible();

    await userEvent.type(screen.getByLabelText(/Mã đăng nhập/i), "BCH99");
    await userEvent.type(screen.getByLabelText(/Mã thẻ/i), "CARD99");
    await userEvent.type(
      screen.getByLabelText(/Họ và tên/i),
      "Nguyễn Văn Kiểm Thử",
    );

    // Input ngày sinh có 2 thẻ input (native date + text mask), nhập vào native date input
    const dateInputs = screen.getAllByLabelText(/Ngày sinh/i);
    await userEvent.type(dateInputs[0], "1995-05-20");

    await userEvent.click(screen.getByRole("radio", { name: "Nam" }));
    await userEvent.type(screen.getByLabelText(/Số điện thoại/i), "0912345678");
    await userEvent.type(screen.getByLabelText(/Email/i), "bch99@hca.org.vn");
    await userEvent.type(
      screen.getByLabelText(/Tên đơn vị/i),
      "Công ty TNHH Alta",
    );
    await userEvent.type(screen.getByLabelText(/Chức danh/i), "Ủy viên BCH");

    // Mở custom Select multiple Nhiệm kỳ (bên trong danh sách là các checkbox)
    const termTrigger = screen.getByRole("button", {
      name: /Chọn nhiệm kỳ/i,
    });
    await userEvent.click(termTrigger);
    const termCheckboxes = await screen.findAllByRole("checkbox");
    await userEvent.click(termCheckboxes[0]);
    await userEvent.click(termTrigger);

    // Chọn Quyền điểm danh: Có
    await userEvent.click(screen.getByRole("radio", { name: "Có" }));

    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(
      await screen.findByText(
        "Đã thêm ban chấp hành BCH99 - Nguyễn Văn Kiểm Thử",
      ),
    ).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Đóng thông báo" }),
    ).toHaveLength(1);
    expect(await screen.findByRole("cell", { name: "BCH01" })).toBeVisible();
    expect(router.state.location.pathname).toBe("/customers");
  });

  test("IT-BCH-02: Xem chi tiết ủy viên BCH hiển thị đúng dữ liệu ở chế độ chỉ đọc", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers", "/customers/committee-members/BCH01"],
      fullCommitteeUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Chi tiết ban chấp hành" }),
    ).toBeVisible();

    // Chế độ view render text read-only thay vì thẻ input
    expect(screen.getAllByText("BCH01").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("TS. Nguyễn Anh Tuấn")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Đóng" }));
    expect(await screen.findByRole("cell", { name: "BCH01" })).toBeVisible();
    expect(router.state.location.pathname).toBe("/customers");
  });

  test("IT-BCH-02: Chỉnh sửa thông tin ủy viên BCH lưu thành công và hiện toast", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers", "/customers/committee-members/BCH01/edit"],
      fullCommitteeUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Chỉnh sửa ban chấp hành" }),
    ).toBeVisible();

    const nameInput = screen.getByLabelText(/Họ và tên/i);
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, "Trần Văn Đã Sửa");

    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(await screen.findByText("BCH01 - Trần Văn Đã Sửa")).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Đóng thông báo" }),
    ).toHaveLength(1);
    expect(await screen.findByRole("cell", { name: "BCH01" })).toBeVisible();
    expect(router.state.location.pathname).toBe("/customers");
  });
  // =========================================================================
  // BỔ SUNG: Error Handling (API 500)
  // =========================================================================
  test("IT-BCH-01 (Error Handling): Hiển thị trạng thái lỗi khi API danh sách BCH trả về 500", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      server.use(
        http.get("/api/Member/members/:memberType/:statusParam", () => {
          return HttpResponse.json(
            { message: "Internal Server Error" },
            { status: 500 },
          );
        }),
      );

      mountMainLayoutRoutes(
        customerPartnerRoutes,
        ["/customers"],
        fullCommitteeUser,
      );

      expect(
        await screen.findByText(
          "Không thể tải danh sách ban chấp hành. Vui lòng thử lại!",
        ),
      ).toBeVisible();
    } finally {
      errorSpy.mockRestore();
    }
  });

  test("IT-BCH-02 (Error Handling): Báo lỗi rõ khi API cập nhật BCH gặp sự cố Server 500", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      server.use(
        http.put("/api/Member/:loginCode", () => {
          return HttpResponse.json(
            { message: "Internal Server Error" },
            { status: 500 },
          );
        }),
      );

      const { router } = mountMainLayoutRoutes(
        customerPartnerRoutes,
        ["/customers", "/customers/committee-members/BCH01/edit"],
        fullCommitteeUser,
      );

      expect(
        await screen.findByRole("heading", { name: "Chỉnh sửa ban chấp hành" }),
      ).toBeVisible();

      const nameInput = screen.getByLabelText(/Họ và tên/i);
      await userEvent.clear(nameInput);
      await userEvent.type(nameInput, "BCH Lỗi Server");

      await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

      expect(await screen.findByRole("status")).toBeVisible();
      expect(router.state.location.pathname).toBe(
        "/customers/committee-members/BCH01/edit",
      );
    } finally {
      logSpy.mockRestore();
    }
  });

  test("IT-BCH-03: Chọn từ hội viên mở danh sách ngay khi focus và tự động điền thông tin", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/committee-members/create"],
      fullCommitteeUser,
    );

    const sourceCombo = await screen.findByRole("combobox", {
      name: "Chọn từ hội viên",
    });
    userEvent.click(sourceCombo);

    const option = await screen.findByRole("option", {
      name: "Nguyễn Minh Khôi (CN010)",
    });
    userEvent.click(option);

    expect(screen.getByLabelText(/Mã đăng nhập/i)).toHaveValue("BCH_CN010");
    expect(screen.getByLabelText(/Họ và tên/i)).toHaveValue("Nguyễn Minh Khôi");
    expect(screen.getByLabelText(/Số điện thoại/i)).toHaveValue("0880358629");
    expect(screen.getByLabelText(/Email/i)).toHaveValue(
      "lienhe.di101@example.com",
    );
  });
});