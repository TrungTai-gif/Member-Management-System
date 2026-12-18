import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import ToastContainer from "../../../components/ToastContainer/ToastContainer";
import { AuthProvider } from "../../../context/AuthContext";
import { PageSizeProvider } from "../../../context/PageSizeContext";
import { server } from "../../../mocks/server";
import { appRoutes } from "../../../routers/main";
import { setupMswServer } from "../../../utils/testIntegration";

setupMswServer();
jest.setTimeout(25000);

const mountPublicRoute = (initialEntry: string) => {
  localStorage.clear();
  sessionStorage.clear();
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });
  return {
    router,
    ...render(
      <AuthProvider>
        <PageSizeProvider>
          <RouterProvider router={router} />
          <ToastContainer />
        </PageSizeProvider>
      </AuthProvider>,
    ),
  };
};

describe("Form Đăng ký Hội viên Online & Tra cứu tiến độ", () => {
  beforeAll(() => {
    Element.prototype.scrollTo = jest.fn();
  });

  test("mở route công khai /register, lấy danh mục từ API, validate LeaderName và gửi hồ sơ doanh nghiệp", async () => {
    const { router } = mountPublicRoute("/register");

    expect(
      await screen.findByRole("heading", {
        name: "Gia nhập Hội Tin học TP.HCM (HCA)",
      }),
    ).toBeVisible();
    expect((await screen.findAllByText(/3\.500\.000 đ/)).length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getByText(/Vui lòng chưa chuyển khoản; Văn phòng HCA/i),
    ).toBeVisible();

    // Bước 1: Chọn loại & hạng hội viên
    await userEvent.click(screen.getByText("Hội viên Cao cấp"));
    expect(
      (await screen.findAllByText(/11\.000\.000 đ/)).length,
    ).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục →" }));

    // Bước 2: Thông tin chung doanh nghiệp — kiểm tra các input đều có placeholder
    expect(
      await screen.findByRole("heading", {
        name: "Thông tin chung về Doanh nghiệp",
      }),
    ).toBeVisible();
    const step2Inputs = screen.getAllByRole("textbox");
    step2Inputs.forEach((input) => {
      expect(input).toHaveAttribute("placeholder");
      expect(input.getAttribute("placeholder")?.trim()).toBeTruthy();
    });

    await userEvent.type(
      screen.getByLabelText(/Tên doanh nghiệp \(Tiếng Việt\)/i),
      "Công ty Cổ phần Công nghệ ABC",
    );
    await userEvent.type(
      screen.getByLabelText(/Email liên hệ doanh nghiệp/i),
      "contact@abctech.vn",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Số điện thoại/i)[0],
      "02838221234",
    );
    await userEvent.type(
      screen.getByLabelText(/Địa chỉ trụ sở chính/i),
      "123 Nguyễn Thị Minh Khai, Q.1, TP.HCM",
    );
    await userEvent.type(
      screen.getByLabelText(/Vốn điều lệ/i),
      "5000000000",
    );

    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục →" }));

    // Bước 3: Kiểm tra validate bắt buộc Lãnh đạo & Phụ trách kết nối 1 trước khi qua Bước 4
    expect(
      await screen.findByRole("heading", { name: "1. Lãnh đạo đơn vị" }),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục →" }));
    expect(
      await screen.findByText("Vui lòng nhập họ và tên lãnh đạo đơn vị."),
    ).toBeVisible();
    expect(
      screen.getByText("Vui lòng nhập email lãnh đạo đơn vị."),
    ).toBeVisible();
    expect(
      screen.getByText("Vui lòng nhập họ và tên phụ trách kết nối 1."),
    ).toBeVisible();
    expect(
      screen.getByText("Vui lòng nhập chức vụ phụ trách kết nối 1."),
    ).toBeVisible();
    expect(
      screen.getByText("Vui lòng nhập số điện thoại phụ trách kết nối 1."),
    ).toBeVisible();
    expect(
      screen.getByText("Vui lòng nhập email phụ trách kết nối 1."),
    ).toBeVisible();

    await userEvent.type(
      screen.getByLabelText(/Họ và tên lãnh đạo đơn vị/i),
      "Nguyễn Văn A",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Email liên hệ trực tiếp/i)[0],
      "ceo@abctech.vn",
    );
    await userEvent.type(screen.getByLabelText(/Viber lãnh đạo/i), "0909111222");
    await userEvent.type(
      screen.getByLabelText(/Họ và tên phụ trách kết nối 1/i),
      "Trần Thị B",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Chức vụ/i)[1],
      "Trưởng phòng Đối ngoại",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Di động/i)[1],
      "0909333444",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Email liên hệ trực tiếp/i)[1],
      "ketnoi1@abctech.vn",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "+ Thêm người kết nối 2" }),
    );
    expect(
      screen.getByLabelText(/Họ và tên phụ trách kết nối 2/i),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Thu gọn" }));

    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục →" }));

    // Bước 4: Đảm bảo chuyển từ Bước 3 sang Bước 4 không tự động submit & bắt buộc GPKD
    expect(
      await screen.findByRole("heading", {
        name: /Sản phẩm chủ lực \(tối đa 03 sản phẩm\)/i,
      }),
    ).toBeVisible();
    expect(
      screen.queryByRole("heading", {
        name: "Đã tiếp nhận hồ sơ đăng ký thành công",
      }),
    ).not.toBeInTheDocument();
    await userEvent.type(
      screen.getByLabelText("Sản phẩm chủ lực 1"),
      "Nền tảng Quản trị HCA Cloud",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /Ngành chính/i }),
    );
    await userEvent.click(await screen.findByText("Công nghệ thông tin"));

    await userEvent.click(
      screen.getByRole("button", { name: "Gửi hồ sơ đăng ký" }),
    );
    expect(
      await screen.findByText("Vui lòng tải lên Giấy phép kinh doanh."),
    ).toBeVisible();

    const gpkdInput = screen.getByLabelText(/Giấy phép kinh doanh/i);
    await userEvent.upload(
      gpkdInput,
      new File(["pdf-content"], "giay-phep-abc.pdf", {
        type: "application/pdf",
      }),
    );
    expect(
      screen.queryByText("Vui lòng tải lên Giấy phép kinh doanh."),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Gửi hồ sơ đăng ký" }),
    );

    expect(
      await screen.findByText(/Mã hồ sơ: DK000001/i),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", {
        name: "Đã tiếp nhận hồ sơ đăng ký thành công",
      }),
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole("link", { name: "Xem tiến độ hồ sơ" }),
    );
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/register/status/DK000001");
    });
    expect(
      await screen.findByText("Chờ văn phòng HCA thẩm định"),
    ).toBeVisible();
    expect(screen.getByText("1. Tiếp nhận")).toBeVisible();
    expect(screen.getByText("2. Thẩm định")).toBeVisible();
    expect(screen.getByText("3. Thanh toán")).toBeVisible();
    expect(screen.getByText("4. Kết nạp")).toBeVisible();
  });

  test("chuyển tab Cá nhân (1 bước), tự động kiểm tra trùng email khi blur và nộp hồ sơ thành công", async () => {
    mountPublicRoute("/register");

    expect(
      await screen.findByRole("heading", {
        name: "Gia nhập Hội Tin học TP.HCM (HCA)",
      }),
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole("radio", { name: /Hội viên Cá nhân/i }),
    );

    expect(
      await screen.findByRole("heading", {
        name: "2. Mức hội phí Hội viên Cá nhân",
      }),
    ).toBeVisible();
    expect(
      screen.getByText(/Chưa bao gồm 1\.000\.000 đ lệ phí gia nhập/i),
    ).toBeVisible();
    expect(screen.getAllByText("500.000 đ").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("1.000.000 đ")).toBeVisible();
    expect(screen.getByText("1.500.000 đ")).toBeVisible();

    await userEvent.type(screen.getByLabelText(/Họ và tên/i), "Trần Thị Minh");
    await userEvent.type(screen.getByLabelText(/Số điện thoại/i), "0909777888");
    await userEvent.type(
      screen.getByLabelText(/Email liên hệ/i),
      "duplicate@hca.org.vn",
    );
    await userEvent.tab();

    expect(
      await screen.findByText(/Email đã được sử dụng\./i),
    ).toBeVisible();

    await userEvent.clear(screen.getByLabelText(/Email liên hệ/i));
    await userEvent.type(
      screen.getByLabelText(/Email liên hệ/i),
      "minh.tran@example.com",
    );
    await userEvent.tab();
    await userEvent.click(
      screen.getByRole("button", { name: "Gửi hồ sơ đăng ký" }),
    );
    expect(
      await screen.findByText("Vui lòng nhập ngày sinh."),
    ).toBeVisible();

    fireEvent.change(screen.getAllByLabelText(/Ngày sinh/i)[0], {
      target: { value: "1992-08-20" },
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Gửi hồ sơ đăng ký" }),
    );

    expect(
      await screen.findByText(/Mã hồ sơ: DK00000/i),
    ).toBeVisible();
  });

  test("nộp hồ sơ doanh nghiệp kèm file GPKD ở Bước 4 gọi endpoint enterprise-with-file", async () => {
    let calledWithFile = false;
    server.use(
      http.post("/api/Registration/enterprise-with-file", () => {
        calledWithFile = true;
        return HttpResponse.json({
          registrationCode: "DK000099",
          memberType: "Enterprise",
          status: "PendingReview",
          estimatedFirstYearAmount: 3500000,
          includesJoiningFee: true,
          memberTierName: "Hội viên Tiêu chuẩn",
        });
      }),
    );

    mountPublicRoute("/register");
    await screen.findByRole("heading", {
      name: "Gia nhập Hội Tin học TP.HCM (HCA)",
    });

    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục →" }));
    await screen.findByRole("heading", {
      name: "Thông tin chung về Doanh nghiệp",
    });

    await userEvent.type(
      screen.getByLabelText(/Tên doanh nghiệp \(Tiếng Việt\)/i),
      "Công ty Test File",
    );
    await userEvent.type(
      screen.getByLabelText(/Email liên hệ doanh nghiệp/i),
      "file@test.vn",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Số điện thoại/i)[0],
      "0901234567",
    );
    await userEvent.type(
      screen.getByLabelText(/Địa chỉ trụ sở chính/i),
      "123 Lê Lợi, Q.1",
    );

    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục →" }));
    await screen.findByRole("heading", { name: "1. Lãnh đạo đơn vị" });
    await userEvent.type(
      screen.getByLabelText(/Họ và tên lãnh đạo đơn vị/i),
      "Lê Văn Lãnh Đạo",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Email liên hệ trực tiếp/i)[0],
      "leader@test.vn",
    );
    await userEvent.type(
      screen.getByLabelText(/Họ và tên phụ trách kết nối 1/i),
      "Ngô Kết Nối",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Chức vụ/i)[1],
      "Trưởng nhóm Kết nối",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Di động/i)[1],
      "0908111222",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Email liên hệ trực tiếp/i)[1],
      "connector@test.vn",
    );
    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục →" }));

    const fileInput = await screen.findByLabelText(/Giấy phép kinh doanh/i);
    const pdf = new File(["pdf-content"], "gpkd.pdf", {
      type: "application/pdf",
    });
    await userEvent.upload(fileInput, pdf);
    expect(screen.getByText("gpkd.pdf")).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", { name: "Gửi hồ sơ đăng ký" }),
    );

    await waitFor(() => {
      expect(calledWithFile).toBe(true);
    });
    expect(await screen.findByText(/Mã hồ sơ: DK000099/i)).toBeVisible();
  });

  test("validate Bước 2 + auto-scroll, nút gỡ tệp × và /register/status", async () => {
    const scrollToSpy = jest
      .spyOn(window, "scrollTo")
      .mockImplementation(() => {});
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    const scrollIntoViewMock = jest.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    try {
      mountPublicRoute("/register");
      await screen.findByRole("heading", {
        name: "Gia nhập Hội Tin học TP.HCM (HCA)",
      });

      await userEvent.click(screen.getByRole("button", { name: "Tiếp tục →" }));
      await screen.findByRole("heading", {
        name: "Thông tin chung về Doanh nghiệp",
      });
      expect(scrollToSpy).toHaveBeenCalledWith({
        top: 0,
        behavior: "smooth",
      });

      await userEvent.click(screen.getByRole("button", { name: "Tiếp tục →" }));

      expect(
        await screen.findByText("Vui lòng nhập tên doanh nghiệp."),
      ).toBeVisible();
      expect(screen.getByText("Vui lòng nhập địa chỉ trụ sở.")).toBeVisible();
      expect(screen.getByText("Vui lòng nhập số điện thoại.")).toBeVisible();
      expect(screen.getByText("Vui lòng nhập email.")).toBeVisible();
      await waitFor(() => {
        expect(scrollIntoViewMock).toHaveBeenCalled();
      });
    } finally {
      scrollToSpy.mockRestore();
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }

    await userEvent.type(
      screen.getByLabelText(/Tên doanh nghiệp \(Tiếng Việt\)/i),
      "Công ty Kiểm Tra",
    );
    await userEvent.type(
      screen.getByLabelText(/Email liên hệ doanh nghiệp/i),
      "check@test.vn",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Số điện thoại/i)[0],
      "0901234567",
    );
    await userEvent.type(
      screen.getByLabelText(/Địa chỉ trụ sở chính/i),
      "123 Lê Lợi, Q.1",
    );
    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục →" }));
    await screen.findByRole("heading", { name: "1. Lãnh đạo đơn vị" });
    await userEvent.type(
      screen.getByLabelText(/Họ và tên lãnh đạo đơn vị/i),
      "Phạm Văn Lãnh Đạo",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Email liên hệ trực tiếp/i)[0],
      "leader.check@test.vn",
    );
    await userEvent.type(
      screen.getByLabelText(/Họ và tên phụ trách kết nối 1/i),
      "Đặng Kết Nối",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Chức vụ/i)[1],
      "Chuyên viên Đối ngoại",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Di động/i)[1],
      "0908555666",
    );
    await userEvent.type(
      screen.getAllByLabelText(/^Email liên hệ trực tiếp/i)[1],
      "connector.check@test.vn",
    );
    await userEvent.click(screen.getByRole("button", { name: "Tiếp tục →" }));

    const fileInput = await screen.findByLabelText(/Giấy phép kinh doanh/i);
    await userEvent.upload(
      fileInput,
      new File(["pdf"], "temp-gpkd.pdf", { type: "application/pdf" }),
    );
    expect(screen.getByText("temp-gpkd.pdf")).toBeVisible();
    const removeBtn = screen.getByRole("button", { name: "Gỡ tệp" });
    expect(removeBtn).toHaveTextContent("×");
    await userEvent.click(removeBtn);
    expect(screen.queryByText("temp-gpkd.pdf")).not.toBeInTheDocument();

    mountPublicRoute("/register/status");
    await screen.findByRole("button", { name: "Tra cứu" });
    expect(
      screen.queryByText(/Mã hồ sơ có dạng DK000001/i),
    ).not.toBeInTheDocument();
    expect(screen.getByText("*", { selector: "label span" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Tra cứu" }));
    expect(
      await screen.findByText(
        "Vui lòng nhập mã hồ sơ đăng ký (ví dụ: DK000001).",
      ),
    ).toBeVisible();
  });

  test("trang /register/status/:code hiển thị VietQR và bỏ dòng tự động kiểm tra mỗi 3 giây", async () => {
    server.use(
      http.get("/api/Registration/status/DK000088", () =>
        HttpResponse.json({
          id: 88,
          registrationCode: "DK000088",
          memberType: "Enterprise",
          status: "WaitingPayment",
          displayName: "Công ty VietQR",
          email: "qr@company.vn",
          memberTierName: "Hội viên Tiêu chuẩn",
          expectedFirstYearAmount: 3500000,
          qrOrderCode: "HCAPAY000088",
          qrImageUrl:
            "https://img.vietqr.io/image/970422-0372181221-compact2.png?amount=3500000&addInfo=HCAPAY000088",
          bankShortName: "MB",
          accountNumber: "0372181221",
          accountName: "NGUYEN TRUNG TAI",
        }),
      ),
    );

    mountPublicRoute("/register/status/DK000088");

    expect(
      await screen.findByText("Chờ đóng hội phí kỳ đầu (VietQR)"),
    ).toBeVisible();
    expect(screen.getByAltText("HCAPAY000088")).toBeVisible();
    expect(screen.getByText("0372181221")).toBeVisible();
    expect(
      screen.queryByText(/Hệ thống đang tự động kiểm tra giao dịch mỗi 3 giây/i),
    ).not.toBeInTheDocument();
  });

  test("hiển thị đầy đủ mọi hạng thành viên lấy từ GET /api/Registration/tiers kể cả hạng Test", async () => {
    server.use(
      http.get("/api/Registration/tiers", () =>
        HttpResponse.json({
          currentYear: 2026,
          currentQuarter: 4,
          firstYearRate: 0.5,
          enterpriseJoiningFee: 1000000,
          estimatedIndividualFee: 1000000,
          enterpriseTiers: [
            {
              id: 99,
              code: "Test",
              name: "Test",
              annualFee: 2000,
              estimatedFirstYearTotal: 1001000,
              description: "Test QR",
            },
            {
              id: 1,
              code: "Standard",
              name: "Hội viên Tiêu chuẩn",
              annualFee: 5000000,
              estimatedFirstYearTotal: 3500000,
              description: "Hạng Tiêu chuẩn",
            },
          ],
        }),
      ),
    );

    mountPublicRoute("/register");

    expect(await screen.findByText("Test")).toBeVisible();
    expect(screen.getByText("Test QR")).toBeVisible();
    expect(screen.getByText("1.000 đ")).toBeVisible();
    expect(screen.getAllByText("Hội viên Tiêu chuẩn").length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getByText(
        /Phù hợp startup, doanh nghiệp nhỏ mới tham gia cộng đồng/i,
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        /Được bảo vệ quyền lợi chính đáng khi tham gia hoạt động Hội/i,
      ),
    ).toBeVisible();

    await userEvent.click(screen.getByText("Test"));
    expect(screen.getByText("1.001.000 đ")).toBeVisible();
  });
});
