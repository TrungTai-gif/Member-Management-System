import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { customerPartnerRoutes } from "../../../routers/customerPartnerRoutes";
import {
  mountMainLayoutRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";
import { initialSponsors } from "../../../mocks/data/sponsor.mock";
import {
  initialMemberFees,
  initialPayments,
} from "../../../mocks/data/memberFee.mock";

jest.setTimeout(15000);
const server = setupMswServer();

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
});

const fullCustomerHistoryUser = {
  username: "admin.history@hca.org.vn",
  fullName: "Quản trị Lịch sử",
  permisions: ["3.1", "4.1", "5.1", "6.1"],
};

const formatVnd = (amount: number) =>
  new Intl.NumberFormat("vi-VN").format(amount);

describe("Lịch sử Tài trợ & Đóng hội phí Integration (IT-HIST-01)", () => {
  // =========================================================================
  // 1. LỊCH SỬ TÀI TRỢ (SponsorHistory)
  // =========================================================================
  test("IT-HIST-01: Chuyển từ danh sách sang Lịch sử tài trợ của DN001, tính đúng tổng đóng góp và tìm kiếm", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise"],
      fullCustomerHistoryUser,
    );

    expect(await screen.findByRole("cell", { name: "DN001" })).toBeVisible();
    const dn001Row = screen.getByRole("row", { name: /DN001/i });

    // Mở ActionMenu -> bấm "Lịch sử tài trợ"
    await userEvent.click(
      within(dn001Row).getByRole("button", { name: "Mở menu hành động" }),
    );
    await userEvent.click(await screen.findByText("Lịch sử tài trợ"));

    expect(router.state.location.pathname).toBe(
      "/customers/enterprise/DN001/sponsor-history",
    );
    expect(
      await screen.findByRole("heading", { name: "Lịch sử tài trợ" }),
    ).toBeVisible();

    const dn001Sponsors = initialSponsors.filter(
      (s) => s.memberCode.toLowerCase() === "dn001",
    );
    expect(dn001Sponsors.length).toBeGreaterThan(0);

    const expectedTotal = dn001Sponsors.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );

    // Chờ load xong và kiểm tra card "Tổng đóng góp"
    const summarySection = await screen.findByLabelText("Tổng đóng góp");
    expect(
      within(summarySection).getByText(`${formatVnd(expectedTotal)} VNĐ`),
    ).toBeVisible();

    const firstSponsor = dn001Sponsors[0];
    expect(
      screen.getByRole("cell", { name: firstSponsor.sponsorContent }),
    ).toBeVisible();

    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(
      searchInput,
      `${firstSponsor.sponsorContent}{enter}`,
    );

    expect(
      await screen.findByRole("cell", { name: firstSponsor.sponsorContent }),
    ).toBeVisible();
  });

  test("IT-HIST-01: Hiển thị đúng Lịch sử tài trợ của Đối tác (Partner)", async () => {
    const partnerSponsor =
      initialSponsors.find((s) =>
        s.memberCode.toUpperCase().startsWith("DT"),
      ) ?? initialSponsors[0];

    mountMainLayoutRoutes(
      customerPartnerRoutes,
      [`/customers/partners/${partnerSponsor.memberCode}/sponsor-history`],
      fullCustomerHistoryUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Lịch sử tài trợ" }),
    ).toBeVisible();

    const matchedSponsors = initialSponsors.filter(
      (s) =>
        s.memberCode.toLowerCase() === partnerSponsor.memberCode.toLowerCase(),
    );
    const expectedTotal = matchedSponsors.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );

    const summarySection = await screen.findByLabelText("Tổng đóng góp");
    expect(
      within(summarySection).getByText(`${formatVnd(expectedTotal)} VNĐ`),
    ).toBeVisible();
  });

  test("IT-HIST-01 (Error Handling): Báo lỗi khi API Lịch sử tài trợ lỗi 500 và bấm Thử lại thành công", async () => {
    server.use(
      http.get(
        "/api/Sponsor/admin/count/:from/:to/:memberCode",
        () =>
          HttpResponse.json(
            { message: "Lỗi máy chủ tài trợ" },
            { status: 500 },
          ),
        { once: true },
      ),
    );

    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise/DN001/sponsor-history"],
      fullCustomerHistoryUser,
    );

    expect(await screen.findByRole("alert")).toBeVisible();
    const retryBtn = screen.getByRole("button", { name: "Thử lại" });
    await userEvent.click(retryBtn);

    expect(await screen.findByLabelText("Tổng đóng góp")).toBeVisible();
  });

  // =========================================================================
  // 2. LỊCH SỬ ĐÓNG HỘI PHÍ (FeeHistory)
  // =========================================================================
  test("IT-HIST-01: Hiển thị Lịch sử đóng hội phí của Ban chấp hành (BCH01), lọc theo Năm và tính tổng đã đóng", async () => {
    mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/committee-members/BCH01/fee-history"],
      fullCustomerHistoryUser,
    );

    expect(
      await screen.findByRole("heading", { name: "Lịch sử đóng hội phí" }),
    ).toBeVisible();

    const memberSection = await screen.findByLabelText("Thông tin hội viên");
    expect(
      within(memberSection).getByText("TS. Nguyễn Anh Tuấn"),
    ).toBeVisible();

    const paidYears = new Set(
      initialPayments
        .filter((p) => p.loginCode.toLowerCase() === "bch01")
        .map((p) => p.year),
    );
    const expectedTotalPaid = initialMemberFees
      .filter((fee) => paidYears.has(fee.year))
      .reduce((sum, fee) => sum + fee.amountMoney, 0);

    expect(
      within(memberSection).getByText(
        `${expectedTotalPaid.toLocaleString("vi-VN")} VNĐ`,
      ),
    ).toBeVisible();

    expect(initialMemberFees.length).toBeGreaterThan(0);
    const targetYear = String(initialMemberFees[0].year);
    await userEvent.click(screen.getByLabelText("Năm"));
    await userEvent.click(
      await screen.findByRole("option", { name: targetYear }),
    );

    expect(
      await screen.findByRole("cell", { name: targetYear }),
    ).toBeVisible();
  });

  test("IT-HIST-01: Chuyển từ ActionMenu sang Lịch sử đóng hội phí của DN001", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/enterprise"],
      fullCustomerHistoryUser,
    );

    expect(await screen.findByRole("cell", { name: "DN001" })).toBeVisible();
    const dn001Row = screen.getByRole("row", { name: /DN001/i });

    await userEvent.click(
      within(dn001Row).getByRole("button", { name: "Mở menu hành động" }),
    );
    await userEvent.click(await screen.findByText("Lịch sử đóng hội phí"));

    expect(router.state.location.pathname).toBe(
      "/customers/enterprise/DN001/fee-history",
    );
    expect(
      await screen.findByLabelText("Thông tin hội viên"),
    ).toBeVisible();
    expect(await screen.findByRole("table")).toBeVisible();
  });

  test("IT-HIST-01 (Edge Case): Báo lỗi rõ và cho phép quay lại danh sách khi mã đối tượng không tồn tại", async () => {
    const { router } = mountMainLayoutRoutes(
      customerPartnerRoutes,
      ["/customers/committee-members/BCH_NOT_EXIST_999/fee-history"],
      fullCustomerHistoryUser,
    );

    expect(
      await screen.findByText(/Không tìm thấy hội viên\./i),
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", { name: "Quay lại danh sách" }),
    );
    expect(router.state.location.pathname).toBe("/customers");
  });
});