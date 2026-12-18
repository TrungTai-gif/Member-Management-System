import { render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import MembershipFeeDetailModal from "../MembershipFeeDetailModal";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { usePermission } from "../../../hooks/usePermission";
import { server } from "../../../mocks/server";
import { setupMswServer } from "../../../utils/testIntegration";

jest.mock("../../../hooks/useIsMobile", () => ({
  useIsMobile: jest.fn(() => false),
}));
jest.mock("../../../hooks/usePermission", () => ({
  usePermission: jest.fn(() => ({
    hasPermission: () => true,
  })),
}));

setupMswServer();

const mockUseIsMobile = useIsMobile as jest.MockedFunction<typeof useIsMobile>;
const mockUsePermission = usePermission as jest.MockedFunction<
  typeof usePermission
>;

describe("MembershipFeeDetailModal", () => {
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
    mockUseIsMobile.mockReturnValue(false);
    mockUsePermission.mockReturnValue({
      hasPermission: (id: string) => id === "8.1" || id === "8.2",
      hasAnyPermission: () => true,
      hasAllPermissions: () => true,
      permisions: ["8.1", "8.2"],
      isLoading: false,
    });
    server.use(
      http.get("/api/Payment/paystatus/:loginCode", () =>
        HttpResponse.json([
          {
            year: 2025,
            amountOfMoney: 1500000,
            isPaid: false,
            paidAmount: 1000000,
            remainingAmount: 500000,
            isFirstYear: true,
            includesJoiningFee: true,
          },
          {
            year: 2026,
            amountOfMoney: 1000000,
            isPaid: true,
            paidAmount: 1000000,
            remainingAmount: 0,
            isFirstYear: false,
            includesJoiningFee: false,
          },
        ]),
      ),
    );
  });

  test("hiển thị rõ Phải đóng, Đã đóng, Còn thiếu và nhãn phí gia nhập trên card mobile khi đóng một phần", async () => {
    mockUseIsMobile.mockReturnValue(true);

    render(
      <MembershipFeeDetailModal
        open
        loginCode="CN012"
        memberName="Bà Cao Thị Thu Thảo"
        onClose={jest.fn()}
      />,
    );

    const dialog = await screen.findByRole("dialog", { hidden: true });
    expect(await within(dialog).findByText("Năm 2025")).toBeInTheDocument();

    const card2025 = within(dialog).getByRole("article", {
      name: "Năm 2025",
      hidden: true,
    });
    expect(
      within(card2025).getByText("Phải đóng (gồm phí gia nhập)"),
    ).toBeInTheDocument();
    expect(within(card2025).getByText("1.500.000đ")).toBeInTheDocument();
    expect(within(card2025).getByText("Đã đóng")).toBeInTheDocument();
    expect(within(card2025).getByText("1.000.000đ")).toBeInTheDocument();
    expect(within(card2025).getByText("Còn thiếu")).toBeInTheDocument();
    expect(within(card2025).getByText("500.000đ")).toBeInTheDocument();

    const card2026 = within(dialog).getByRole("article", {
      name: "Năm 2026",
      hidden: true,
    });
    expect(within(card2026).getByText("Hội phí (VNĐ)")).toBeInTheDocument();
    expect(within(card2026).queryByText("Đã đóng")).not.toBeInTheDocument();
    expect(within(card2026).queryByText("Còn thiếu")).not.toBeInTheDocument();
  });

  test("hiển thị chi tiết Đã đóng và Còn thiếu trên bảng desktop khi đóng một phần", async () => {
    mockUseIsMobile.mockReturnValue(false);

    render(
      <MembershipFeeDetailModal
        open
        loginCode="CN012"
        memberName="Bà Cao Thị Thu Thảo"
        onClose={jest.fn()}
      />,
    );

    const dialog = await screen.findByRole("dialog", { hidden: true });
    const table = await within(dialog).findByRole("table", { hidden: true });
    expect(await within(table).findByText("1.500.000đ")).toBeInTheDocument();
    expect(within(table).getByText("Gồm phí gia nhập")).toBeInTheDocument();
    expect(
      within(table).getByText(/Đã đóng: 1\.000\.000đ • Còn thiếu:/),
    ).toBeInTheDocument();
    expect(within(table).getByText("500.000đ")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Nhắc hội phí", hidden: true }),
    ).toBeInTheDocument();
  });

  test("ẩn nút Nhắc hội phí khi user chỉ có quyền xem (8.1) và không có quyền 8.2", async () => {
    mockUsePermission.mockReturnValue({
      hasPermission: (id: string) => id === "8.1",
      hasAnyPermission: () => true,
      hasAllPermissions: () => false,
      permisions: ["8.1"],
      isLoading: false,
    });

    render(
      <MembershipFeeDetailModal
        open
        loginCode="CN012"
        memberName="Bà Cao Thị Thu Thảo"
        onClose={jest.fn()}
      />,
    );

    const dialog = await screen.findByRole("dialog", { hidden: true });
    const table = await within(dialog).findByRole("table", { hidden: true });
    expect(await within(table).findByText("1.500.000đ")).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", {
        name: "Nhắc hội phí",
        hidden: true,
      }),
    ).not.toBeInTheDocument();
  });
});

