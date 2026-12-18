import { http, HttpResponse, passthrough } from "msw";
import { shouldPassthrough } from "../mockConfig";
import type {
  PublicRegistrationInfoResponse,
  RegistrationStatusResponse,
} from "../../services/generated";

const registrations = new Map<string, RegistrationStatusResponse>();

const defaultPublicInfo: PublicRegistrationInfoResponse = {
  currentYear: 2026,
  currentQuarter: 4,
  firstYearRate: 0.5,
  enterpriseJoiningFee: 1000000,
  individualJoiningFee: 1000000,
  individualAnnualFee: 1000000,
  estimatedIndividualFee: 1500000,
  policyNote:
    "Đăng ký trong Quý 4/2026: đóng 50% hội phí năm đầu + 1.000.000 đ lệ phí gia nhập.",
  enterpriseTiers: [
    {
      id: 1,
      code: "Standard",
      name: "Hội viên Tiêu chuẩn",
      annualFee: 5000000,
      estimatedFirstYearTotal: 3500000,
      description: "Hạng Tiêu chuẩn theo Quy chế 04/QĐ-HCA (5.000.000 đ/năm)",
    },
    {
      id: 2,
      code: "Premium",
      name: "Hội viên Cao cấp",
      annualFee: 20000000,
      estimatedFirstYearTotal: 11000000,
      description: "Hạng Cao cấp theo Quy chế 04/QĐ-HCA (20.000.000 đ/năm)",
    },
    {
      id: 3,
      code: "Platinum",
      name: "Hội viên Bạch kim",
      annualFee: 50000000,
      estimatedFirstYearTotal: 26000000,
      description: "Hạng Bạch kim theo Quy chế 04/QĐ-HCA (50.000.000 đ/năm)",
    },
  ],
  industries: [
    { code: "CNTT", name: "Công nghệ thông tin" },
    { code: "VT", name: "Viễn thông & Hạ tầng số" },
  ],
  fields: [
    { code: "PM", name: "Phát triển phần mềm & SaaS", industryCode: "CNTT" },
    { code: "AI", name: "Trí tuệ nhân tạo & Dữ liệu", industryCode: "CNTT" },
    { code: "NET", name: "Hạ tầng mạng & Cloud", industryCode: "VT" },
  ],
  markets: [
    { code: "VN", name: "Việt Nam (Nội địa)" },
    { code: "ASEAN", name: "Đông Nam Á (ASEAN)" },
    { code: "GLOBAL", name: "Quốc tế" },
  ],
  targetCustomers: [
    { code: "SME", name: "Doanh nghiệp vừa và nhỏ (SME)" },
    { code: "LARGE", name: "Tập đoàn & Doanh nghiệp lớn" },
    { code: "GOV", name: "Cơ quan, tổ chức nhà nước" },
  ],
};

export const registrationHandlers = [
  http.get("/api/Registration/tiers", () => {
    if (shouldPassthrough("enterprise")) return passthrough();
    return HttpResponse.json(defaultPublicInfo);
  }),

  http.get("/api/Registration/check-duplicate", ({ request }) => {
    if (shouldPassthrough("enterprise")) return passthrough();
    const url = new URL(request.url);
    const email = url.searchParams.get("email") || "";
    const taxCode = url.searchParams.get("taxCode") || "";
    const emailDuplicate = email.toLowerCase() === "duplicate@hca.org.vn";
    const taxCodeDuplicate = taxCode === "0399999999";
    const messages: string[] = [];
    if (emailDuplicate) messages.push("Email đã được sử dụng.");
    if (taxCodeDuplicate) messages.push("Mã số thuế đã được sử dụng.");
    return HttpResponse.json({
      isDuplicate: emailDuplicate || taxCodeDuplicate,
      emailDuplicate,
      taxCodeDuplicate,
      messages,
    });
  }),

  http.post("/api/Registration/enterprise", async ({ request }) => {
    if (shouldPassthrough("enterprise")) return passthrough();
    const body = (await request.json()) as {
      nameVi?: string;
      email?: string;
      leaderName?: string;
      leaderEmail?: string;
      memberTierId?: number;
      isAffiliate?: boolean;
    };
    if (!body.leaderName?.trim()) {
      return HttpResponse.json(
        { message: "Thiếu thông tin bắt buộc (LeaderName)." },
        { status: 400 },
      );
    }
    if (!body.leaderEmail?.trim()) {
      return HttpResponse.json(
        { message: "Thiếu thông tin bắt buộc (LeaderEmail)." },
        { status: 400 },
      );
    }
    const code = `DK${String(registrations.size + 1).padStart(6, "0")}`;
    const tier =
      defaultPublicInfo.enterpriseTiers?.find(
        (item) => item.id === Number(body.memberTierId ?? 1),
      ) ?? defaultPublicInfo.enterpriseTiers?.[0];
    registrations.set(code, {
      id: registrations.size + 1,
      registrationCode: code,
      memberType: "Enterprise",
      status: "PendingReview",
      displayName: body.nameVi || "Doanh nghiệp mới",
      email: body.email || "",
      memberTierName: tier?.name || "Hội viên Tiêu chuẩn",
      isAffiliate: Boolean(body.isAffiliate),
      expectedFirstYearAmount: tier?.estimatedFirstYearTotal ?? 3500000,
      createdAt: new Date().toISOString(),
    });
    return HttpResponse.json({
      registrationCode: code,
      memberType: "Enterprise",
      status: "PendingReview",
      estimatedFirstYearAmount: tier?.estimatedFirstYearTotal ?? 3500000,
      includesJoiningFee: true,
      memberTierName: tier?.name || "Hội viên Tiêu chuẩn",
      officeEmailSent: true,
      applicantEmailSent: true,
      message: `Đã tiếp nhận hồ sơ đăng ký ${code}. Văn phòng HCA sẽ liên hệ xác nhận trước khi gửi mã VietQR đóng phí.`,
    });
  }),

  http.post("/api/Registration/enterprise-with-file", async ({ request }) => {
    if (shouldPassthrough("enterprise")) return passthrough();
    const formData = await request.formData();
    const nameVi = String(formData.get("NameVi") || "Doanh nghiệp mới");
    const email = String(formData.get("Email") || "");
    const leaderName = String(formData.get("LeaderName") || "");
    const leaderEmail = String(formData.get("LeaderEmail") || "");
    if (!leaderName.trim()) {
      return HttpResponse.json(
        { message: "Thiếu thông tin bắt buộc (LeaderName)." },
        { status: 400 },
      );
    }
    if (!leaderEmail.trim()) {
      return HttpResponse.json(
        { message: "Thiếu thông tin bắt buộc (LeaderEmail)." },
        { status: 400 },
      );
    }
    const tierId = Number(formData.get("MemberTierId") || 1);
    const isAffiliate = String(formData.get("IsAffiliate") || "false") === "true";
    const code = `DK${String(registrations.size + 1).padStart(6, "0")}`;
    const tier =
      defaultPublicInfo.enterpriseTiers?.find((item) => item.id === tierId) ??
      defaultPublicInfo.enterpriseTiers?.[0];
    registrations.set(code, {
      id: registrations.size + 1,
      registrationCode: code,
      memberType: "Enterprise",
      status: "PendingReview",
      displayName: nameVi,
      email,
      memberTierName: tier?.name || "Hội viên Tiêu chuẩn",
      isAffiliate,
      expectedFirstYearAmount: tier?.estimatedFirstYearTotal ?? 3500000,
      createdAt: new Date().toISOString(),
    });
    return HttpResponse.json({
      registrationCode: code,
      memberType: "Enterprise",
      status: "PendingReview",
      estimatedFirstYearAmount: tier?.estimatedFirstYearTotal ?? 3500000,
      includesJoiningFee: true,
      memberTierName: tier?.name || "Hội viên Tiêu chuẩn",
      officeEmailSent: true,
      applicantEmailSent: true,
      message: `Đã tiếp nhận hồ sơ đăng ký ${code}. Văn phòng HCA sẽ liên hệ xác nhận trước khi gửi mã VietQR đóng phí.`,
    });
  }),

  http.post("/api/Registration/individual", async ({ request }) => {
    if (shouldPassthrough("individual")) return passthrough();
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
    };
    const code = `DK${String(registrations.size + 1).padStart(6, "0")}`;
    registrations.set(code, {
      id: registrations.size + 1,
      registrationCode: code,
      memberType: "Individual",
      status: "PendingReview",
      displayName: body.fullName || "Cá nhân mới",
      email: body.email || "",
      expectedFirstYearAmount: defaultPublicInfo.estimatedIndividualFee ?? 1500000,
      createdAt: new Date().toISOString(),
    });
    return HttpResponse.json({
      registrationCode: code,
      memberType: "Individual",
      status: "PendingReview",
      estimatedFirstYearAmount: defaultPublicInfo.estimatedIndividualFee ?? 1500000,
      includesJoiningFee: true,
      memberTierName: "Hội viên Cá nhân",
      officeEmailSent: true,
      applicantEmailSent: true,
      message: `Đã tiếp nhận hồ sơ đăng ký ${code}. Văn phòng HCA sẽ liên hệ xác nhận trước khi gửi mã VietQR đóng phí.`,
    });
  }),

  http.get("/api/Registration/status/:registrationCode", ({ params }) => {
    if (shouldPassthrough("enterprise")) return passthrough();
    const code = String(params.registrationCode || "").trim().toUpperCase();
    const record = registrations.get(code);
    if (!record) {
      return new HttpResponse(null, { status: 404 });
    }
    return HttpResponse.json(record);
  }),
];

