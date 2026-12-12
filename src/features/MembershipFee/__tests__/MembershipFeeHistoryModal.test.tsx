import { render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import MembershipFeeHistoryModal from "../MembershipFeeHistoryModal";
import { server } from "../../../mocks/server";
import { setupMswServer } from "../../../utils/testIntegration";

setupMswServer();

describe("MembershipFeeHistoryModal", () => {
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

  test("hiển thị cột Người nhận từ receivedBy trên lịch sử đóng hội phí", async () => {
    server.use(
      http.get("/api/Payment/history", () =>
        HttpResponse.json({
          items: [
            {
              id: 10,
              loginCode: "DN056",
              fullName: "Công ty Cổ phần Công nghệ Hoàng Lâm",
              year: 2026,
              paymentAmount: 5000000,
              paymentDate: "2026-03-10T00:00:00Z",
              paymentNote: "Thu tiền mặt",
              isAdvancePayment: false,
              receivedBy: "Nguyễn Văn Tài",
              receivedByUserName: "HCA001",
            },
            {
              id: 11,
              loginCode: "CN012",
              fullName: "Bà Cao Thị Thu Thảo",
              year: 2025,
              paymentAmount: 1000000,
              paymentDate: "2026-03-11T00:00:00Z",
              paymentNote: "Chuyển khoản VietQR (HCAPAY000001)",
              isAdvancePayment: false,
              receivedBy: "VietQR · MB 0372181221 (NGUYEN TRUNG TAI)",
              receivedByUserName: "VIETQR_MB",
            },
          ],
          totalCount: 2,
          pageNumber: 1,
          pageSize: 10,
          sum: 6000000,
          totalAdvanceAmount: 0,
        }),
      ),
    );

    render(<MembershipFeeHistoryModal open onClose={jest.fn()} />);

    const dialog = await screen.findByRole("dialog", { hidden: true });
    expect(await within(dialog).findByText("Người nhận")).toBeInTheDocument();
    expect(
      await within(dialog).findByText("Nguyễn Văn Tài"),
    ).toBeInTheDocument();
    expect(
      await within(dialog).findByText(
        "VietQR · MB 0372181221 (NGUYEN TRUNG TAI)",
      ),
    ).toBeInTheDocument();
  });

  test("hiển thị tag Đã xóa và Ngưng hoạt động bên cạnh tên thành viên nhưng vẫn giữ nguyên dòng", async () => {
    server.use(
      http.get("/api/Payment/history", () =>
        HttpResponse.json({
          items: [
            {
              id: 2,
              loginCode: "DN002",
              fullName: "Công ty Đã Xóa",
              year: 2025,
              paymentDate: "2025-05-01T00:00:00Z",
              paymentAmount: 5000000,
              isAdvancePayment: false,
              isDeleted: true,
              isActive: false,
            },
            {
              id: 3,
              loginCode: "DN003",
              fullName: "Công ty Ngưng Hoạt Động",
              year: 2025,
              paymentDate: "2025-05-02T00:00:00Z",
              paymentAmount: 5000000,
              isAdvancePayment: false,
              isDeleted: false,
              isActive: false,
            },
          ],
          totalCount: 2,
          pageNumber: 1,
          pageSize: 10,
          totalPages: 1,
          sum: 10000000,
          totalAdvanceAmount: 0,
        }),
      ),
    );

    render(<MembershipFeeHistoryModal open onClose={jest.fn()} />);

    const dialog = await screen.findByRole("dialog", { hidden: true });
    expect(await within(dialog).findByText("Công ty Đã Xóa")).toBeInTheDocument();
    expect(within(dialog).getByText("Đã xóa")).toBeInTheDocument();
    expect(within(dialog).getByText("Công ty Ngưng Hoạt Động")).toBeInTheDocument();
    expect(within(dialog).getByText("Ngưng hoạt động")).toBeInTheDocument();
  });
});

