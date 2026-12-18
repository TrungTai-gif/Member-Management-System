import { http, HttpResponse, passthrough } from "msw";
import { shouldPassthrough } from "../mockConfig";
import {
  initialMemberFees,
  initialPayments,
  initialPaymentSummaries,
  type MemberFeeBackendDto,
  type PaymentBackendDto,
  type PaymentStatusDto,
  type PaymentSummaryDto,
} from "../data/memberFee.mock";

let memberFees: MemberFeeBackendDto[] = [...initialMemberFees];
let payments: PaymentBackendDto[] = [...initialPayments];
let paymentSummaries: PaymentSummaryDto[] = [...initialPaymentSummaries];
const vietQrOrders = new Map<
  string,
  {
    orderCode: string;
    loginCode: string;
    memberName: string;
    targetYears: number[];
    expectedAmount: number;
    paidAmount: number;
    status: "Pending" | "PartialPaid" | "Paid" | "Expired";
    referenceCode?: string | null;
    expiresAt: string;
  }
>();

// Lọc danh sách tổng hợp hội phí cho endpoint phân trang và đếm
const filterPaymentSummaries = (request: Request): PaymentSummaryDto[] => {
  const url = new URL(request.url);
  const status = (url.searchParams.get("status") || "all").toLowerCase();
  const memberType = (url.searchParams.get("memberType") || "All").toLowerCase();
  const searchText = (url.searchParams.get("searchText") || "")
    .trim()
    .toLowerCase();
  const fromDate = url.searchParams.get("fromDate") || "";
  const toDate = url.searchParams.get("toDate") || "";
  const activeStatus = (url.searchParams.get("activeStatus") || "Active").toLowerCase();

  return paymentSummaries.filter((item) => {
    const isDeleted = Boolean((item as { isDeleted?: boolean }).isDeleted);
    const isActive = (item as { isActive?: boolean }).isActive ?? true;
    if (activeStatus === "active" && (isDeleted || !isActive)) return false;
    if (activeStatus === "inactive" && (isDeleted || isActive)) return false;
    if (activeStatus === "deleted" && !isDeleted) return false;
    if (activeStatus === "all" && isDeleted) return false;

    if (memberType !== "all") {
      const code = (item.loginCode || "").toLowerCase();
      if (memberType === "enterprise" && !code.startsWith("dn")) return false;
      if (memberType === "individual" && !code.startsWith("cn")) return false;
    }

    const debt = Number(item.haveToPay ?? 0);
    if (status === "paid" && debt > 0) return false;
    if (status === "unpaid" && debt <= 0) return false;

    if (fromDate && item.paymentDate && item.paymentDate < fromDate) return false;
    if (toDate && item.paymentDate && item.paymentDate > toDate) return false;

    if (searchText) {
      const target = `${item.loginCode} ${item.fullName} ${item.email} ${item.phoneNumber}`.toLowerCase();
      if (!target.includes(searchText)) return false;
    }
    return true;
  });
};

// Khởi tạo và thiết lập các bộ bắt HTTP request cho Hội phí và Thanh toán
export const memberFeeHandlers = [
  // Lấy toàn bộ danh sách định mức hội phí thường niên
  http.get("/api/MemberFee", () => {
    if (shouldPassthrough("memberFee")) return passthrough();
    return HttpResponse.json(memberFees);
  }),

  // Lấy chi tiết định mức hội phí theo năm
  http.get("/api/MemberFee/:id", ({ params }) => {
    if (shouldPassthrough("memberFee")) return passthrough();
    const year = Number(params.id);
    const fee = memberFees.find((item) => item.year === year);
    if (!fee) {
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    }
    return HttpResponse.json(fee);
  }),

  // Thiết lập mức hội phí cho năm mới
  http.post("/api/MemberFee", async ({ request }) => {
    if (shouldPassthrough("memberFee")) return passthrough();
    const body = (await request.json()) as any;
    let year = Number(body.year);
    if (!year || isNaN(year)) {
      if (body.payingFeeDate) {
        year = new Date(body.payingFeeDate).getFullYear();
      } else {
        year = new Date().getFullYear();
      }
    }
    const newFee: MemberFeeBackendDto = {
      year,
      amountMoney: Number(body.amountMoney) || 0,
      userUpdate: String(body.userUpdate || body.memberCode || "admin"),
      memberLoginCode: String(body.memberLoginCode || body.memberCode || ""),
      createdDate: new Date().toISOString(),
      updatedDate: new Date().toISOString(),
    };
    const existingIndex = memberFees.findIndex((item) => item.year === year);
    if (existingIndex !== -1) {
      memberFees[existingIndex] = newFee;
    } else {
      memberFees.push(newFee);
    }
    return HttpResponse.json(newFee, { status: 200 });
  }),

  // Cập nhật mức hội phí thường niên theo năm hoặc ID
  http.put("/api/MemberFee/:id", async ({ params, request }) => {
    if (shouldPassthrough("memberFee")) return passthrough();
    const id = Number(params.id);
    const body = (await request.json()) as any;
    let index = memberFees.findIndex((item) => item.year === id);
    if (index === -1) {
      index = 0;
    }
    const existing = memberFees[index];
    const updated: MemberFeeBackendDto = {
      ...existing,
      amountMoney:
        body.amountMoney !== undefined
          ? Number(body.amountMoney)
          : existing.amountMoney,
      userUpdate: body.userUpdate || body.memberCode || existing.userUpdate,
      memberLoginCode:
        body.memberLoginCode || body.memberCode || existing.memberLoginCode,
      updatedDate: new Date().toISOString(),
    };
    memberFees[index] = updated;
    return HttpResponse.json(updated);
  }),

  // Xóa mức hội phí thường niên và xóa liên hoàn lịch sử thanh toán của năm đó
  http.delete("/api/MemberFee/:id", ({ params }) => {
    if (shouldPassthrough("memberFee")) return passthrough();
    const year = Number(params.id);
    const index = memberFees.findIndex((item) => item.year === year);
    if (index === -1) {
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    }
    memberFees.splice(index, 1);
    payments = payments.filter((item) => item.year !== year);
    return new HttpResponse("true", {
      headers: { "Content-Type": "text/plain" },
    });
  }),

  // Lấy danh sách hội phí phân trang cho quản trị viên
  http.get(
    "/api/MemberFee/admin/:memberCode/:pageNumber/:pageSize",
    ({ params }) => {
      if (shouldPassthrough("memberFee")) return passthrough();
      const memberCode = String(params.memberCode || "All");
      const pageNumber = Math.max(1, Number(params.pageNumber) || 1);
      const pageSize = Math.max(1, Number(params.pageSize) || 6);

      let filtered =
        memberCode === "All" || !memberCode
          ? payments
          : payments.filter(
              (item) =>
                item.loginCode.toLowerCase() === memberCode.toLowerCase(),
            );

      const start = (pageNumber - 1) * pageSize;
      const paginated = filtered.slice(start, start + pageSize);
      return HttpResponse.json(paginated);
    },
  ),

  // Ghi nhận nộp tiền hội phí thường niên của thành viên Ban Chấp Hành
  http.post("/api/Payment", async ({ request }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const body = (await request.json()) as any;
    const year = Number(body.year);
    const loginCode = String(body.loginCode || "").trim();
    const paymentAmount = Number(
      body.paymentAmount || body.amountMoney || 2000000,
    );
    const paymentDate = body.paymentDate || new Date().toISOString();
    const paymentNote = body.paymentNote || body.note || "";
    const billNumber =
      body.billNumber ||
      `HD-HCA-${year || 2026}-${Date.now().toString().slice(-4)}`;

    if (!loginCode) {
      return HttpResponse.json(
        { message: "Thiếu mã hội viên" },
        { status: 400 },
      );
    }

    const newPayment: PaymentBackendDto = {
      year: year || 2026,
      loginCode,
      paymentDate,
      amountMoney: paymentAmount,
      billNumber,
      note: paymentNote,
      memberName: body.memberName || loginCode,
      receivedBy: body.receivedBy || "Quản trị viên",
      receivedByUserName: body.receivedByUserName || "admin@gmail.com",
    };
    payments.unshift(newPayment);

    const summaryIndex = paymentSummaries.findIndex(
      (s) => s.loginCode.toLowerCase() === loginCode.toLowerCase(),
    );
    if (summaryIndex !== -1) {
      paymentSummaries[summaryIndex] = {
        ...paymentSummaries[summaryIndex],
        haveToPay: Math.max(
          0,
          paymentSummaries[summaryIndex].haveToPay - paymentAmount,
        ),
        amountMoney: paymentAmount,
        paymentDate,
        billNumber,
        note: paymentNote,
      };
    } else {
      paymentSummaries.unshift({
        loginCode,
        fullName: body.memberName || loginCode,
        email: `${loginCode.toLowerCase()}@example.com`,
        phoneNumber: "0901234567",
        haveToPay: 0,
        year: year || 2026,
        amountMoney: paymentAmount,
        paymentDate,
        billNumber,
        note: paymentNote,
        memberName: body.memberName || loginCode,
      });
    }

    return HttpResponse.json(newPayment, { status: 200 });
  }),

  // Đóng trước hội phí nhiều năm tương lai
  http.post("/api/Payment/advance", async ({ request }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const body = (await request.json()) as {
      loginCode?: string;
      years?: number[];
      numberOfYears?: number;
      paymentDate?: string;
      paymentNote?: string;
      amountPerYear?: number;
    };
    const loginCode = body.loginCode ?? "";
    const years = Array.isArray(body.years) ? body.years : [];
    const paymentDate = body.paymentDate || new Date().toISOString();
    const created = years.map((year) => {
      const feeConfig =
        memberFees.find((f) => f.year === year) ?? memberFees[0];
      const amount = Number(
        body.amountPerYear ?? feeConfig?.amountMoney ?? 1500000,
      );
      const record: PaymentBackendDto = {
        year,
        loginCode,
        amountMoney: amount,
        paymentDate,
        billNumber: `BILL-${year}-${payments.length + 1}`,
        note: body.paymentNote || `Đóng trước hội phí năm ${year}`,
        memberName: loginCode,
        receivedBy: "Quản trị viên",
        receivedByUserName: "admin@gmail.com",
      };
      payments.push(record);
      return record;
    });
    return HttpResponse.json(created, { status: 200 });
  }),

  // Tạo đơn thanh toán hội phí qua VietQR
  http.post("/api/Payment/vietqr", async ({ request }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const body = (await request.json()) as {
      loginCode?: string;
      years?: number[];
      overrideAmount?: number | null;
    };
    const loginCode = String(body.loginCode || "").trim();
    const targetYears = Array.isArray(body.years)
      ? [...body.years].sort((a, b) => a - b)
      : [];
    const computedAmount =
      body.overrideAmount ??
      targetYears.reduce((sum, y) => {
        const feeConfig =
          memberFees.find((f) => f.year === y) ?? memberFees[0];
        return sum + Number(feeConfig?.amountMoney ?? 1500000);
      }, 0);
    const orderCode = `HCAPAY${String(vietQrOrders.size + 1).padStart(6, "0")}`;
    const summary = paymentSummaries.find(
      (s) => s.loginCode.toLowerCase() === loginCode.toLowerCase(),
    );
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + 30 * 60 * 1000).toISOString();
    vietQrOrders.set(orderCode, {
      orderCode,
      loginCode,
      memberName: summary?.fullName || loginCode,
      targetYears,
      expectedAmount: computedAmount,
      paidAmount: 0,
      status: "Pending",
      expiresAt,
    });
    return HttpResponse.json({
      orderCode,
      loginCode,
      memberName: summary?.fullName || loginCode,
      targetYears,
      amount: computedAmount,
      bankBin: "970422",
      bankShortName: "MB",
      accountNumber: "0372181221",
      accountName: "NGUYEN TRUNG TAI",
      transferContent: orderCode,
      qrImageUrl: `https://img.vietqr.io/image/970422-0372181221-compact2.png?amount=${computedAmount}&addInfo=${orderCode}&accountName=NGUYEN%20TRUNG%20TAI`,
      status: "Pending",
      createdAt: createdAt.toISOString(),
      expiresAt,
    });
  }),

  // Kiểm tra trạng thái đơn thanh toán VietQR
  http.get("/api/Payment/vietqr/:orderCode/status", ({ params }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const orderCode = String(params.orderCode || "");
    const order = vietQrOrders.get(orderCode);
    if (!order) {
      return HttpResponse.json(
        { message: "Không tìm thấy đơn thanh toán VietQR." },
        { status: 404 },
      );
    }
    return HttpResponse.json({
      orderCode: order.orderCode,
      loginCode: order.loginCode,
      memberName: order.memberName,
      targetYears: order.targetYears,
      expectedAmount: order.expectedAmount,
      paidAmount: order.paidAmount,
      remainingAmount: Math.max(0, order.expectedAmount - order.paidAmount),
      status: order.status,
      referenceCode: order.referenceCode ?? null,
      gateway: "MB",
      expiresAt: order.expiresAt,
    });
  }),

  // Giả lập đã nhận thanh toán VietQR cho môi trường demo/test
  http.post("/api/Payment/vietqr/:orderCode/simulate-paid", ({ params }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const orderCode = String(params.orderCode || "");
    const order = vietQrOrders.get(orderCode);
    if (!order) {
      return HttpResponse.json(
        { success: false, message: "Không tìm thấy đơn thanh toán VietQR." },
        { status: 404 },
      );
    }
    order.paidAmount = order.expectedAmount;
    order.status = "Paid";
    order.referenceCode = `FT${Date.now().toString().slice(-8)}`;
    return HttpResponse.json({
      success: true,
      status: "Paid",
      message: "Đã ghi nhận thanh toán VietQR.",
      orderCode,
      appliedAmount: order.expectedAmount,
      createdPaymentsCount: order.targetYears.length,
    });
  }),

  // Lấy danh sách công nợ hội phí phân trang: GET /api/Payment/paged
  http.get("/api/Payment/paged", ({ request }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const url = new URL(request.url);
    const pageNumber = Math.max(1, Number(url.searchParams.get("pageNumber")) || 1);
    const pageSize = Math.max(1, Number(url.searchParams.get("pageSize")) || 20);
    const filtered = filterPaymentSummaries(request);
    const start = (pageNumber - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);
    const totalHaveToPay = filtered.reduce(
      (sum, item) => sum + Number(item.haveToPay ?? 0),
      0,
    );
    const totalCollectedAmount = filtered.reduce(
      (sum, item) => sum + Number(item.amountMoney ?? 0),
      0,
    );
    return HttpResponse.json({
      items,
      totalCount: filtered.length,
      pageNumber,
      pageSize,
      totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
      totalHaveToPay,
      totalAdvancePaidAmount: 0,
      totalCollectedAmount,
    });
  }),

  // Đếm & tính tổng công nợ hội phí: GET /api/Payment/paged/count
  http.get("/api/Payment/paged/count", ({ request }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const filtered = filterPaymentSummaries(request);
    const sum = filtered.reduce(
      (acc, item) => acc + Number(item.haveToPay ?? 0),
      0,
    );
    return HttpResponse.json({
      count: filtered.length,
      sum,
    });
  }),

  // Lấy toàn bộ lịch sử nộp tiền hội phí và bảng tổng hợp theo hội viên
  http.get("/api/Payment", () => {
    if (shouldPassthrough("payment")) return passthrough();
    return HttpResponse.json(paymentSummaries);
  }),

  // Lấy lịch sử giao dịch hội phí có phân trang
  http.get("/api/Payment/history", ({ request }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const url = new URL(request.url);
    const pageNumber = Math.max(1, Number(url.searchParams.get("pageNumber")) || 1);
    const pageSize = Math.max(1, Number(url.searchParams.get("pageSize")) || 20);
    const start = (pageNumber - 1) * pageSize;
    const items = payments.slice(start, start + pageSize).map((p, idx) => ({
      id: start + idx + 1,
      year: p.year,
      loginCode: p.loginCode,
      fullName: p.memberName || p.loginCode,
      paymentAmount: p.amountMoney,
      paymentDate: p.paymentDate,
      paymentNote: p.note,
      isAdvancePayment: false,
      receivedBy: p.receivedBy || "Quản trị viên",
      receivedByUserName: p.receivedByUserName || "admin@gmail.com",
    }));
    const sum = payments.reduce((acc, p) => acc + (p.amountMoney || 0), 0);
    return HttpResponse.json({
      items,
      totalCount: payments.length,
      pageNumber,
      pageSize,
      totalPages: Math.max(1, Math.ceil(payments.length / pageSize)),
      sum,
      totalAdvanceAmount: 0,
    });
  }),

  // Tra cứu các năm chưa đóng hội phí của một thành viên Ban Chấp Hành
  http.get("/api/Payment/yearnotpay/:loginCode", ({ params }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const loginCode = String(params.loginCode || "").toLowerCase();
    const paidYears = new Set(
      payments
        .filter((item) => item.loginCode.toLowerCase() === loginCode)
        .map((item) => item.year),
    );
    const unpaidFeeTiers = memberFees
      .filter((fee) => !paidYears.has(fee.year))
      .map((fee) => ({
        year: fee.year,
        amountMoney: fee.amountMoney,
        userUpdate: fee.userUpdate,
        updatedDate: fee.updatedDate || new Date().toISOString(),
        payments: null,
      }));
    return HttpResponse.json(unpaidFeeTiers);
  }),

  // Tra cứu bảng trạng thái đóng hội phí tổng hợp của một hội viên
  http.get("/api/Payment/paystatus/:loginCode", ({ params }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const loginCode = String(params.loginCode || "").toLowerCase();
    const paidYears = new Set(
      payments
        .filter((item) => item.loginCode.toLowerCase() === loginCode)
        .map((item) => item.year),
    );
    const statuses: PaymentStatusDto[] = memberFees.map((fee) => ({
      year: fee.year,
      amountOfMoney: fee.amountMoney,
      isPaid: paidYears.has(fee.year),
    }));
    return HttpResponse.json(statuses);
  }),

  // Tra cứu thanh toán hội phí trên ứng dụng di động theo mã hội viên và năm
  http.get("/api/Payment/mobile/:loginCode/:year", ({ params }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const loginCode = String(params.loginCode || "").toLowerCase();
    const year = Number(params.year);
    const matched = payments
      .filter(
        (item) =>
          item.loginCode.toLowerCase() === loginCode && item.year === year,
      )
      .map((item) => ({
        year: item.year,
        loginCode: item.loginCode,
        paymentAmount: item.amountMoney,
        paymentDate: item.paymentDate,
        paymentNote: item.note,
        ...(item.receivedBy ? { receivedBy: item.receivedBy } : {}),
        ...(item.receivedByUserName
          ? { receivedByUserName: item.receivedByUserName }
          : {}),
      }));
    return HttpResponse.json(matched);
  }),

  // Gửi email nhắc hội phí riêng cho một hội viên đang nợ
  http.post("/api/MemberFee/send-reminder/:loginCode", ({ params }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const loginCode = String(params.loginCode || "").trim();
    const summary = paymentSummaries.find(
      (item) => item.loginCode.toLowerCase() === loginCode.toLowerCase(),
    );
    if (!summary) {
      return HttpResponse.json(
        {
          found: false,
          sent: false,
          statusCode: 404,
          loginCode,
          message: "Không tìm thấy hội viên.",
        },
        { status: 404 },
      );
    }
    if ((summary.haveToPay ?? 0) <= 0) {
      return HttpResponse.json(
        {
          found: true,
          sent: false,
          statusCode: 400,
          loginCode: summary.loginCode,
          memberName: summary.fullName,
          message: "Hội viên không còn công nợ hội phí chưa đóng.",
        },
        { status: 400 },
      );
    }
    return HttpResponse.json({
      found: true,
      sent: true,
      statusCode: 200,
      loginCode: summary.loginCode,
      memberName: summary.fullName,
      email: summary.email,
      amountDue: summary.haveToPay,
      unpaidYears: [2025, 2026],
      qrOrderCode: "HCAPAY000001",
      status: "Sent",
      message: `Đã gửi email nhắc hội phí tới ${summary.fullName} (${summary.email}).`,
      sentAt: new Date().toISOString(),
    });
  }),

  // Kiểm tra công nợ & lịch sử đóng phí trước khi xóa hội viên
  http.get("/api/Payment/delete-check/:loginCode", ({ params }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const loginCode = String(params.loginCode || "");
    const summary = paymentSummaries.find(
      (item) => item.loginCode.toLowerCase() === loginCode.toLowerCase(),
    );
    const unpaidAmount = Number(summary?.haveToPay ?? 0);
    return HttpResponse.json({
      loginCode,
      memberType: null,
      fullName: summary?.fullName ?? null,
      isActive: true,
      isDeleted: false,
      unpaidAmount,
      paidAmount: 0,
      paymentCount: 0,
      sponsorCount: 0,
      hasDebtOrHistory: false,
      warningMessage: null,
    });
  }),

  // Xóa bản ghi nộp tiền hội phí theo năm và mã hội viên
  http.delete("/api/Payment/:year/:loginCode", ({ params }) => {
    if (shouldPassthrough("payment")) return passthrough();
    const year = Number(params.year);
    const loginCode = String(params.loginCode || "").toLowerCase();
    const index = payments.findIndex(
      (item) =>
        item.year === year && item.loginCode.toLowerCase() === loginCode,
    );
    if (index === -1) {
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    }
    payments.splice(index, 1);
    return new HttpResponse("true", {
      headers: { "Content-Type": "text/plain" },
    });
  }),
];
