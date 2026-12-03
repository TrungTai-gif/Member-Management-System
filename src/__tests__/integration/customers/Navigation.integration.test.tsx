import { screen } from "@testing-library/react";
import { customerPartnerRoutes } from "../../../routers/customerPartnerRoutes";
import {
  mountMainLayoutRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";
jest.setTimeout(15000);

setupMswServer();

beforeAll(() => {
  // JSDOM không có sẵn scrollTo trên Element (TabNavigation.tsx gọi hàm này)
  Element.prototype.scrollTo = jest.fn();
});

const createMockUser = (permisions: string[]) => ({
  username: "tester@hca.org.vn",
  fullName: "Tester Người 2",
  permisions,
});

describe("Customer & Partner Navigation & Permissions (IT-CUST-01, IT-CUST-PERM)", () => {
  test("IT-CUST-01: User chỉ có quyền 4.1 (không có 3.1) mở /customers tự động redirect sang /customers/enterprise", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers"],
      createMockUser(["4.1"]),
    );

    expect(
        await screen.findByRole("cell", { name: "DN001" }, { timeout: 5000 }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe("/customers/enterprise");
  });

  test("IT-CUST-01: User có quyền 5.1 mở /customers tự động redirect sang /customers/individual", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers"],
      createMockUser(["5.1"]),
    );

    expect(await screen.findByRole("cell", { name: "CN001" })).toBeVisible();
    expect(router.state.location.pathname).toBe("/customers/individual");
  });

  test("IT-CUST-01: User có quyền 6.1 mở /customers tự động redirect sang /customers/partners", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers"],
      createMockUser(["6.1"]),
    );

    expect(await screen.findByRole("cell", { name: "DT001" })).toBeVisible();
    expect(router.state.location.pathname).toBe("/customers/partners");
  });

  test("IT-CUST-01: User không có quyền module Khách hàng/Đối tác mở /customers bị chuyển sang /403", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers"],
      createMockUser(["1.1"]),
    );

    expect(await screen.findByText("Trang không có quyền")).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });

  test("IT-CUST-PERM: User chỉ có quyền xem (3.1) không thấy nút Thêm mới trên trang BCH", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers"],
      createMockUser(["3.1"]),
    );

    expect(await screen.findByRole("cell", { name: "BCH01" })).toBeVisible();

    expect(
      screen.queryByRole("button", { name: /thêm mới/i }),
    ).not.toBeInTheDocument();
  });

  test("IT-CUST-PERM: User thiếu quyền thêm (chỉ có 3.1) truy cập trực tiếp /customers/committee-members/create bị chuyển sang /403", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/committee-members/create"],
      createMockUser(["3.1"]),
    );

    expect(await screen.findByText("Trang không có quyền")).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });
});