import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CsvImportResultModal from "../CsvImportResultModal";
import type { MemberCsvImportResult } from "../../../services/generated";

const sampleResult: MemberCsvImportResult = {
  totalRows: 1,
  waitingPaymentCount: 1,
  completedCount: 0,
  skippedCount: 0,
  items: [
    {
      rowNumber: 2,
      name: "Nguyễn Trung Tài",
      registrationCode: "DK4YZZAW5N4W",
      status: "WaitingPayment",
      qrOrderCode: "HCAPAY000068",
      amountDue: 1500000,
      email: "tai@example.com",
      emailSent: true,
    },
  ],
  errors: [],
};

describe("CsvImportResultModal", () => {
  test("hiển thị đầy đủ bảng desktop và thẻ mobile không cắt dữ liệu, đóng được bằng nút Đóng hoặc Escape", async () => {
    const onClose = jest.fn();
    render(
      <CsvImportResultModal
        result={sampleResult}
        title="Kết quả nhập CSV Hội viên Cá nhân"
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole("dialog", {
      name: "Kết quả nhập CSV Hội viên Cá nhân",
    });
    expect(within(dialog).getAllByText("Nguyễn Trung Tài")).toHaveLength(2);
    expect(within(dialog).getAllByText("HCAPAY000068")).toHaveLength(2);
    expect(within(dialog).getAllByText(/1\.500\.000 đ/)).toHaveLength(2);
    expect(within(dialog).getAllByText("Chờ đóng phí")).toHaveLength(2);

    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);

    await userEvent.click(within(dialog).getByRole("button", { name: "Đóng" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

