import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
setupMswServer();

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
});

beforeEach(() => {
  resetMockPartners();
});

const readOnlyAllCustomerUser = {
  username: "viewer.all@hca.org.vn",
  fullName: "Nhân viên Chỉ Xem",
  permisions: ["3.1", "4.1", "5.1", "6.1"],
};

describe("Phân quyền Khách hàng & Đối tác Integration (IT-CUST-PERM)", () => {
  test("IT-CUST-PERM: User chỉ có quyền xem (*.1) bị ẩn Thêm mới, Tải file lên và Chỉnh sửa/Xóa trên bảng Đối tác", async () => {
    const firstCode = getMockPartners()[0].loginCode;

    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners"],
      readOnlyAllCustomerUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Danh sách đối tác" }),
    ).toBeVisible();
    expect(
      await screen.findByRole("cell", { name: firstCode }),
    ).toBeVisible();

    // 1. GlobalActionBar: ẩn "Thêm mới" & "Tải file lên", chỉ giữ "Xuất file (.csv)"
    expect(
      screen.queryByRole("button", { name: "Thêm mới" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Tải file lên" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Xuất file (.csv)" }),
    ).toBeVisible();

    // 2. ActionMenu: chỉ có "Chi tiết", "Lịch sử tài trợ" — ẩn "Lịch sử đóng hội phí", "Chỉnh sửa" & "Xóa"
    const firstRow = screen.getByRole("row", {
      name: new RegExp(firstCode, "i"),
    });
    await userEvent.click(
      within(firstRow).getByRole("button", { name: "Mở menu hành động" }),
    );
    expect(await screen.findByText("Chi tiết")).toBeVisible();
    expect(screen.getByText("Lịch sử tài trợ")).toBeVisible();
    expect(screen.queryByText("Lịch sử đóng hội phí")).not.toBeInTheDocument();
    expect(screen.queryByText("Chỉnh sửa")).not.toBeInTheDocument();
    expect(screen.queryByText("Xóa")).not.toBeInTheDocument();
  });

  test("IT-CUST-PERM: User chỉ có quyền xem (*.1) bị ẩn nút Chỉnh sửa trong trang Chi tiết", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise/DN001"],
      readOnlyAllCustomerUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Chi tiết Khách hàng" }),
    ).toBeVisible();
    expect((await screen.findAllByText("DN001")).length).toBeGreaterThanOrEqual(
      1,
    );

    expect(
      screen.queryByRole("button", { name: "Chỉnh sửa" }),
    ).not.toBeInTheDocument();
  });

  test.each([
    "/customers/enterprise/new",
    "/customers/partners/create",
    "/customers/committee-members/BCH01/edit",
  ])(
    "IT-CUST-PERM: Chặn truy cập trực tiếp %s khi thiếu quyền (*.3, *.4)",
    async (restrictedPath) => {
      mountMainLayoutRoutes(
        customerPartnerRoutes,
        [restrictedPath],
        readOnlyAllCustomerUser,
      );
      expect(await screen.findByText("Trang không có quyền")).toBeVisible();
      cleanup();
    },
  );

  test("IT-CUST-PERM: Vào /customers tự động chuyển sang tab đầu tiên user có quyền (chỉ có 6.1 -> /customers/partners)", async () => {
    const partnerOnlyViewer = {
      username: "viewer.partner@hca.org.vn",
      fullName: "Xem Đối Tác",
      permisions: ["6.1"],
    };

    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers"],
      partnerOnlyViewer,
    );

    expect(
      await screen.findByRole("heading", { name: "Danh sách đối tác" }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe("/customers/partners");
  });
});