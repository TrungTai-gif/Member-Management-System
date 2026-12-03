import {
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
import {
  getMockPartners,
  resetMockPartners,
} from "../../../mocks/handlers/partner";

jest.setTimeout(15000);
const server = setupMswServer();

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
});

beforeEach(() => {
  resetMockPartners();
});

const fullPartnerUser = {
  username: "admin.partner@hca.org.vn",
  fullName: "Quản trị Đối tác",
  permisions: ["6.1", "6.2", "6.3", "6.4"],
};

describe("Khách hàng Đối tác Integration (IT-PAR-01, IT-PAR-02)", () => {
  // =========================================================================
  // IT-PAR-01: Danh sách, bộ lọc, tìm kiếm và phân trang đối tác
  // =========================================================================
  test("IT-PAR-01: Hiển thị danh sách đối tác, phân trang và tìm kiếm theo mã đối tác", async () => {
    const initialList = getMockPartners();
    expect(initialList.length).toBeGreaterThan(6);
    const firstCode = initialList[0].loginCode;
    const seventhCode = initialList[6].loginCode;

    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners"],
      fullPartnerUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Danh sách đối tác" }),
    ).toBeVisible();
    expect(await screen.findByRole("cell", { name: firstCode })).toBeVisible();

    // Kiểm tra chuyển trang 2 -> trang 1
    await userEvent.click(screen.getByRole("button", { name: "2" }));
    expect(
      await screen.findByRole("cell", { name: seventhCode }),
    ).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "1" }));
    expect(await screen.findByRole("cell", { name: firstCode })).toBeVisible();

    // Tìm kiếm từ khóa theo mã đối tác đầu tiên
    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(searchInput, `${firstCode}{enter}`);

    expect(await screen.findByRole("cell", { name: firstCode })).toBeVisible();
    expect(
      screen.queryByRole("cell", { name: initialList[1].loginCode }),
    ).not.toBeInTheDocument();
  });

  test("IT-PAR-01: Lọc danh sách đối tác theo Loại đối tác và Phân loại", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners"],
      fullPartnerUser,
    );

    const initialList = getMockPartners();
    expect(
      await screen.findByRole("cell", { name: initialList[0].loginCode }),
    ).toBeVisible();

    // Lọc Loại đối tác = "Đối tác cá nhân"
    await userEvent.click(screen.getByLabelText("Loại đối tác"));
    await userEvent.click(
      await screen.findByRole("option", { name: "Đối tác cá nhân" }),
    );
    expect(await screen.findByRole("table")).toBeVisible();

    // Lọc Phân loại = "Quốc tế"
    await userEvent.click(screen.getByLabelText("Phân loại"));
    await userEvent.click(
      await screen.findByRole("option", { name: "Quốc tế" }),
    );
    expect(await screen.findByRole("table")).toBeVisible();
  });

  // =========================================================================
  // IT-PAR-02: Validate, Tạo mới (Cá nhân & Doanh nghiệp), Xem chi tiết, Sửa, Xóa
  // =========================================================================
  test("IT-PAR-02: Validate báo lỗi khi submit form tạo mới đối tác rỗng", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners", "/customers/partners/create"],
      fullPartnerUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Thêm đối tác" }),
    ).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    const alerts = await screen.findAllByRole("alert");
    expect(alerts.length).toBeGreaterThanOrEqual(4);
  });

  test("IT-PAR-02: Tạo mới đối tác cá nhân thành công và quay về danh sách", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners", "/customers/partners/create"],
      fullPartnerUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Thêm đối tác" }),
    ).toBeVisible();

    // Chuyển loại đối tác sang "Đối tác cá nhân"
    await userEvent.click(
      screen.getByRole("radio", { name: "Đối tác cá nhân" }),
    );

    const uniqueCode = `DTCN${Date.now().toString().slice(-4)}`;
    await userEvent.type(screen.getByLabelText(/Mã đối tác/i), uniqueCode);
    await userEvent.type(
      screen.getByLabelText(/Họ và tên/i),
      "Nguyễn Đối Tác Cá Nhân",
    );
    await userEvent.click(screen.getByRole("radio", { name: "Nữ" }));
    await userEvent.type(screen.getByLabelText(/Số điện thoại/i), "0912345678");
    await userEvent.type(
      screen.getByLabelText(/Email/i),
      "partner.cn@hca.org.vn",
    );
    await userEvent.type(
      screen.getByLabelText(/Đơn vị công tác/i),
      "Học viện Công nghệ",
    );

    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(await screen.findByRole("cell", { name: uniqueCode })).toBeVisible();
    expect(router.state.location.pathname).toBe("/customers/partners");
  });

  test("IT-PAR-02: Tạo mới đối tác doanh nghiệp có thêm người phụ trách bổ sung thành công", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners", "/customers/partners/create"],
      fullPartnerUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Thêm đối tác" }),
    ).toBeVisible();

    const uniqueCode = `DTDN${Date.now().toString().slice(-4)}`;
    await userEvent.type(screen.getByLabelText(/Mã đăng nhập/i), uniqueCode);
    await userEvent.type(
      screen.getByLabelText(/Tên doanh nghiệp \(Tiếng Việt\)/i),
      "Công ty Đối Tác Công Nghệ Mới",
    );
    // Chọn Phân loại bắt buộc ("Việt Nam")
    await userEvent.click(screen.getByRole("radio", { name: "Việt Nam" }));
    await userEvent.type(
      screen.getByLabelText(/Địa chỉ trụ sở chính/i),
      "123 Nguyễn Văn Cừ, Quận 5, TP.HCM",
    );

    const emailInputs = screen.getAllByLabelText(/Email liên hệ trực tiếp/i);
    await userEvent.type(emailInputs[0], "leader.partner@hca.org.vn");
    await userEvent.type(emailInputs[1], "contact1.partner@hca.org.vn");

    const maleRadios = screen.getAllByRole("radio", { name: "Nam" });
    await userEvent.click(maleRadios[1]);

    await userEvent.click(
      screen.getByRole("button", { name: /Thêm người phụ trách/i }),
    );
    const updatedEmails = screen.getAllByLabelText(/Email liên hệ trực tiếp/i);
    expect(updatedEmails.length).toBe(3);
    await userEvent.type(updatedEmails[2], "contact2.partner@hca.org.vn");

    const updatedFemaleRadios = screen.getAllByRole("radio", { name: "Nữ" });
    await userEvent.click(updatedFemaleRadios[updatedFemaleRadios.length - 1]);

    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(await screen.findByRole("cell", { name: uniqueCode })).toBeVisible();
    expect(router.state.location.pathname).toBe("/customers/partners");
  });

  test("IT-PAR-02: Xem chi tiết đối tác và Chỉnh sửa thành công", async () => {
    const initialList = getMockPartners();
    const targetPartner = initialList[0];
    const isCompany =
      "nameVi" in targetPartner && Boolean(targetPartner.nameVi);

    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners"],
      fullPartnerUser,
    );

    expect(
      await screen.findByRole("cell", { name: targetPartner.loginCode }),
    ).toBeVisible();

    // 1. Mở ActionMenu -> bấm "Chi tiết"
    const targetRow = screen.getByRole("row", {
      name: new RegExp(targetPartner.loginCode, "i"),
    });
    await userEvent.click(
      within(targetRow).getByRole("button", { name: "Mở menu hành động" }),
    );
    await userEvent.click(await screen.findByText("Chi tiết"));

    expect(
      await screen.findByRole("heading", { name: "Chi tiết đối tác" }),
    ).toBeVisible();
    expect(await screen.findByLabelText(/Thông tin đăng nhập/i)).toBeVisible();

    // 2. Bấm "Chỉnh sửa" trên màn Chi tiết
    await userEvent.click(screen.getByRole("button", { name: "Chỉnh sửa" }));
    expect(
      await screen.findByRole("heading", { name: "Chỉnh sửa đối tác" }),
    ).toBeVisible();

    if (isCompany) {
      const nameViInput = await screen.findByLabelText(
        /Tên doanh nghiệp \(Tiếng Việt\)/i,
      );
      await userEvent.clear(nameViInput);
      await userEvent.type(nameViInput, "Đối Tác Doanh Nghiệp Đã Cập Nhật");

      const vnRadio = screen.getByRole("radio", {
        name: "Việt Nam",
      }) as HTMLInputElement;
      const intlRadio = screen.getByRole("radio", {
        name: "Quốc tế",
      }) as HTMLInputElement;
      if (!vnRadio.checked && !intlRadio.checked) {
        await userEvent.click(vnRadio);
      }

      const hqInput = screen.getByLabelText(
        /Địa chỉ trụ sở chính/i,
      ) as HTMLInputElement;
      if (!hqInput.value) {
        await userEvent.type(hqInput, "456 Lê Lợi, Quận 1, TP.HCM");
      }

      const emailInputs = screen.getAllByLabelText(
        /Email liên hệ trực tiếp/i,
      ) as HTMLInputElement[];
      if (!emailInputs[0].value) {
        await userEvent.type(emailInputs[0], "leader.updated@hca.org.vn");
      }
      if (emailInputs[1] && !emailInputs[1].value) {
        await userEvent.type(emailInputs[1], "contact.updated@hca.org.vn");
      }

      const maleRadios = screen.getAllByRole("radio", {
        name: "Nam",
      }) as HTMLInputElement[];
      const femaleRadios = screen.getAllByRole("radio", {
        name: "Nữ",
      }) as HTMLInputElement[];
      if (
        maleRadios[1] &&
        femaleRadios[1] &&
        !maleRadios[1].checked &&
        !femaleRadios[1].checked
      ) {
        await userEvent.click(maleRadios[1]);
      }
    } else {
      const fullNameInput = await screen.findByLabelText(/Họ và tên/i);
      await userEvent.clear(fullNameInput);
      await userEvent.type(fullNameInput, "Đối Tác Cá Nhân Đã Cập Nhật");
    }

    // 3. Bấm "Lưu" -> navigate(-1) quay về lại trang "Chi tiết đối tác"
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(
      await screen.findByRole("heading", { name: "Chi tiết đối tác" }),
    ).toBeVisible();

    // 4. Chờ dữ liệu chi tiết load xong rồi bấm "Đóng" -> quay về danh sách /customers/partners
    await userEvent.click(await screen.findByRole("button", { name: "Đóng" }));
    expect(
      await screen.findByRole("cell", { name: targetPartner.loginCode }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe("/customers/partners");
  });

  test("IT-PAR-02: Xóa đối tác qua ActionMenu và xác nhận ConfirmModal", async () => {
    const initialList = getMockPartners();
    const firstCode = initialList[0].loginCode;

    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners"],
      fullPartnerUser,
    );

    const firstCell = await screen.findByRole("cell", { name: firstCode });

    const rows = screen.getAllByRole("row");
    const firstDataRow = rows[1];
    await userEvent.click(
      within(firstDataRow).getByRole("button", { name: "Mở menu hành động" }),
    );

    await userEvent.click(await screen.findByText("Xóa"));
    await userEvent.click(
      await screen.findByRole("button", { name: "Đồng ý" }),
    );

    await waitForElementToBeRemoved(firstCell);
    expect(
      screen.queryByRole("cell", { name: firstCode }),
    ).not.toBeInTheDocument();
  });

  // =========================================================================
  // BỔ SUNG THEO CHECKLIST IT-PART-01 & IT-PART-02 (Nhãn, Lỗi API, Phân quyền)
  // =========================================================================
  test("IT-PART-01: Tạo đối tác doanh nghiệp Quốc tế -> hiển thị đúng nhãn Quốc tế và Đang hoạt động trên bảng", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners", "/customers/partners/create"],
      fullPartnerUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Thêm đối tác" }),
    ).toBeVisible();

    const uniqueCode = `DTQT${Date.now().toString().slice(-4)}`;
    await userEvent.type(screen.getByLabelText(/Mã đăng nhập/i), uniqueCode);
    await userEvent.type(
      screen.getByLabelText(/Tên doanh nghiệp \(Tiếng Việt\)/i),
      "Global Tech Partner Ltd",
    );
    await userEvent.click(screen.getByRole("radio", { name: "Quốc tế" }));
    await userEvent.type(
      screen.getByLabelText(/Địa chỉ trụ sở chính/i),
      "100 Orchard Road, Singapore",
    );

    const emailInputs = screen.getAllByLabelText(/Email liên hệ trực tiếp/i);
    await userEvent.type(emailInputs[0], "ceo@globaltech.sg");
    await userEvent.type(emailInputs[1], "contact@globaltech.sg");

    const maleRadios = screen.getAllByRole("radio", { name: "Nam" });
    await userEvent.click(maleRadios[1]);

    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

    expect(await screen.findByRole("cell", { name: uniqueCode })).toBeVisible();
    const newRow = screen.getByRole("row", {
      name: new RegExp(uniqueCode, "i"),
    });
    expect(within(newRow).getByText("Đối tác doanh nghiệp")).toBeVisible();
    expect(within(newRow).getByText("Quốc tế")).toBeVisible();
    expect(within(newRow).getByText("Đang hoạt động")).toBeVisible();
    expect(router.state.location.pathname).toBe("/customers/partners");
  });

  test("IT-PART-01: Chỉnh sửa đối tác cá nhân qua ActionMenu thành công", async () => {
    const individualPartner = getMockPartners().find(
      (p) => !("nameVi" in p && Boolean(p.nameVi)),
    );
    expect(individualPartner).toBeDefined();
    if (!individualPartner) throw new Error("Không tìm thấy đối tác cá nhân mẫu");

    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners"],
      fullPartnerUser,
    );

    await userEvent.click(await screen.findByLabelText("Loại đối tác"));
    await userEvent.click(
      await screen.findByRole("option", { name: "Đối tác cá nhân" }),
    );

    expect(
      await screen.findByRole("cell", { name: individualPartner.loginCode }),
    ).toBeVisible();
    const targetRow = screen.getByRole("row", {
      name: new RegExp(individualPartner.loginCode, "i"),
    });

    await userEvent.click(
      within(targetRow).getByRole("button", { name: "Mở menu hành động" }),
    );
    await userEvent.click(await screen.findByText("Chỉnh sửa"));

    expect(
      await screen.findByRole("heading", { name: "Chỉnh sửa đối tác" }),
    ).toBeVisible();

    const fullNameInput = await screen.findByLabelText(/Họ và tên/i);
    await userEvent.clear(fullNameInput);
    await userEvent.type(fullNameInput, "Cá Nhân Đã Cập Nhật");

    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(
      await screen.findByRole("cell", { name: "Cá Nhân Đã Cập Nhật" }),
    ).toBeVisible();
  });

  test("IT-PART-02 (Edge Case): Báo lỗi rõ khi tạo đối tác trùng Mã đăng nhập (API 400)", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      const existingCode = getMockPartners()[0].loginCode;

      const { router } = mountMainLayoutRoutes(
        customerPartnerRoutes,
        ["/customers/partners", "/customers/partners/create"],
        fullPartnerUser,
      );

      expect(
        await screen.findByRole("heading", { name: "Thêm đối tác" }),
      ).toBeVisible();

      await userEvent.type(screen.getByLabelText(/Mã đăng nhập/i), existingCode);
      await userEvent.type(
        screen.getByLabelText(/Tên doanh nghiệp \(Tiếng Việt\)/i),
        "Công ty Trùng Mã",
      );
      await userEvent.click(screen.getByRole("radio", { name: "Việt Nam" }));
      await userEvent.type(
        screen.getByLabelText(/Địa chỉ trụ sở chính/i),
        "123 Trần Hưng Đạo, TP.HCM",
      );

      const emailInputs = screen.getAllByLabelText(/Email liên hệ trực tiếp/i);
      await userEvent.type(emailInputs[0], "dup.leader@hca.org.vn");
      await userEvent.type(emailInputs[1], "dup.contact@hca.org.vn");

      const maleRadios = screen.getAllByRole("radio", { name: "Nam" });
      await userEvent.click(maleRadios[1]);

      await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

      expect(await screen.findByRole("status")).toBeVisible();
      expect(router.state.location.pathname).toBe("/customers/partners/create");
    } finally {
      logSpy.mockRestore();
    }
  });

  test("IT-PART-02 (Error Handling): Báo lỗi rõ khi API tạo đối tác gặp sự cố Server 500", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      server.use(
        http.post("/api/Partner/customer/partner", () => {
          return HttpResponse.json(
            { message: "Internal Server Error" },
            { status: 500 },
          );
        }),
      );

      const { router } = mountMainLayoutRoutes(
        customerPartnerRoutes,
        ["/customers/partners", "/customers/partners/create"],
        fullPartnerUser,
      );

      expect(
        await screen.findByRole("heading", { name: "Thêm đối tác" }),
      ).toBeVisible();

      await userEvent.type(screen.getByLabelText(/Mã đăng nhập/i), "DT500ERR");
      await userEvent.type(
        screen.getByLabelText(/Tên doanh nghiệp \(Tiếng Việt\)/i),
        "Công ty Test Lỗi 500",
      );
      await userEvent.click(screen.getByRole("radio", { name: "Việt Nam" }));
      await userEvent.type(
        screen.getByLabelText(/Địa chỉ trụ sở chính/i),
        "789 Hai Bà Trưng, TP.HCM",
      );

      const emailInputs = screen.getAllByLabelText(/Email liên hệ trực tiếp/i);
      await userEvent.type(emailInputs[0], "err500.leader@hca.org.vn");
      await userEvent.type(emailInputs[1], "err500.contact@hca.org.vn");

      const maleRadios = screen.getAllByRole("radio", { name: "Nam" });
      await userEvent.click(maleRadios[1]);

      await userEvent.click(screen.getByRole("button", { name: "Thêm" }));

      expect(await screen.findByRole("status")).toBeVisible();
      expect(router.state.location.pathname).toBe("/customers/partners/create");
    } finally {
      logSpy.mockRestore();
    }
  });

  test("IT-PART-01 (Phân quyền): User chỉ có quyền xem (6.1) bị ẩn nút Thêm mới", async () => {
    const viewOnlyPartnerUser = {
      username: "viewer.partner@hca.org.vn",
      fullName: "Nhân viên Xem Đối tác",
      permisions: ["6.1"],
    };

    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners"],
      viewOnlyPartnerUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Danh sách đối tác" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Thêm mới" }),
    ).not.toBeInTheDocument();
  });
});