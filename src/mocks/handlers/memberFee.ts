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

  // Lấy toàn bộ lịch sử nộp tiền hội phí và bảng tổng hợp theo hội viên
  http.get("/api/Payment", () => {
    if (shouldPassthrough("payment")) return passthrough();
    return HttpResponse.json(paymentSummaries);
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
      }));
    return HttpResponse.json(matched);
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
