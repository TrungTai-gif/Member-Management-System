import { screen, waitFor, within } from "@testing-library/react";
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

const fullCustomerCsvUser = {
  username: "admin.csv@hca.org.vn",
  fullName: "Quản trị CSV",
  permisions: ["3.1", "3.4", "4.1", "4.4", "6.1", "6.4"],
};

describe("Xuất & Nhập CSV Khách hàng Đối tác Integration (IT-CSV-01)", () => {
  test("IT-CSV-01: Xuất file CSV danh sách đối tác tạo đúng Blob CSV chứa dữ liệu hiện tại", async () => {
    const initialList = getMockPartners();
    let capturedBlob: Blob | null = null;

    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = jest.fn((obj: Blob | MediaSource) => {
      if (obj instanceof Blob) {
        capturedBlob = obj;
      }
      return "blob:mock-partner-csv";
    });
    URL.revokeObjectURL = jest.fn();

    try {
      mountMainLayoutRoutes(
        customerPartnerRoutes,
        ["/customers/partners"],
        fullCustomerCsvUser,
      );

      expect(
        await screen.findByRole("cell", { name: initialList[0].loginCode }),
      ).toBeVisible();

      await userEvent.click(
        screen.getByRole("button", { name: "Xuất file (.csv)" }),
      );

      await waitFor(() => {
        expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
      });
      expect(capturedBlob).not.toBeNull();
      expect(
        await screen.findByText("Xuất file CSV thành công!"),
      ).toBeVisible();

      const csvText = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(capturedBlob!);
      });

      expect(csvText).toContain("Mã Đối tác");
      expect(csvText).toContain("Tên đối tác");
      expect(csvText).toContain(initialList[0].loginCode);
    } finally {
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  test("IT-CSV-01: Xuất file CSV khi danh sách lọc rỗng hiển thị cảnh báo Không có dữ liệu để xuất", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners"],
      fullCustomerCsvUser,
    );

    const initialList = getMockPartners();
    expect(
      await screen.findByRole("cell", { name: initialList[0].loginCode }),
    ).toBeVisible();

    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(searchInput, "KHONG_TON_TAI_999{enter}");
    const emptyCells = await screen.findAllByText("Không có dữ liệu phù hợp");
    expect(emptyCells[0]).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", { name: "Xuất file (.csv)" }),
    );

    expect(
      await screen.findByText("Không có dữ liệu để xuất!"),
    ).toBeVisible();
  });

  test("IT-CSV-01: Upload file CSV trên trang Đối tác hiển thị thông báo trạng thái tính năng", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/partners"],
      fullCustomerCsvUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Danh sách đối tác" }),
    ).toBeVisible();
    await screen.findByRole("button", { name: "Tải file lên" });

    // eslint-disable-next-line testing-library/no-node-access
    const fileInput = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    expect(fileInput).not.toBeNull();

    const sampleCsv = new File(
      ["MaDoiTac,TenDoiTac\nDT999,Cong ty Test CSV"],
      "partners.csv",
      { type: "text/csv" },
    );

    await userEvent.upload(fileInput, sampleCsv);

    expect(
      await screen.findByText("Tính năng tạm thời tắt"),
    ).toBeVisible();
  });

  test("IT-CSV-01: Upload file CSV trên trang Khách hàng doanh nghiệp gửi API import-csv và hiển thị kết quả VietQR", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise"],
      fullCustomerCsvUser,
    );

    expect(
      await screen.findByRole("cell", { name: "DN001" }),
    ).toBeVisible();
    await screen.findByRole("button", { name: "Tải file lên" });

    // eslint-disable-next-line testing-library/no-node-access
    const fileInput = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    expect(fileInput).not.toBeNull();

    const sampleCsv = new File(
      ["MaKhachHang,TenKhachHang\nDN999,Cong ty Doanh Nghiep CSV"],
      "enterprises.csv",
      { type: "text/csv" },
    );

    await userEvent.upload(fileInput, sampleCsv);

    expect(
      await screen.findByText(/Đã gửi yêu cầu đóng phí qua VietQR cho 1 hồ sơ doanh nghiệp\./i),
    ).toBeVisible();
    const dialog = await screen.findByRole("dialog", {
      name: "Kết quả nhập CSV Doanh nghiệp",
    });
    expect(dialog).toBeVisible();
    expect(
      within(within(dialog).getByRole("table")).getByText("HCAPAY000009"),
    ).toBeVisible();
  });
});