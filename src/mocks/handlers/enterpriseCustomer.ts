import { http, HttpResponse, delay } from "msw";
import { initialEnterprises } from "../data/enterprise.mock";
import type { EnterpriseBackendDto } from "../../utils/mapper/mapperEnterprise";

let enterprises: EnterpriseBackendDto[] = [...initialEnterprises];

const memberTiers: Array<{
  id: number;
  code: string;
  name: string;
  annualFee: number;
  description: string | null;
  isActive: boolean;
}> = [
  {
    id: 1,
    code: "Standard",
    name: "Hội viên Tiêu chuẩn",
    annualFee: 5000000,
    description: "Hạng Tiêu chuẩn theo Quy chế 04/QĐ-HCA (5.000.000 đ/năm)",
    isActive: true,
  },
  {
    id: 2,
    code: "Premium",
    name: "Hội viên Cao cấp",
    annualFee: 20000000,
    description: "Hạng Cao cấp theo Quy chế 04/QĐ-HCA (20.000.000 đ/năm)",
    isActive: true,
  },
  {
    id: 3,
    code: "Platinum",
    name: "Hội viên Bạch kim",
    annualFee: 50000000,
    description: "Hạng Bạch kim theo Quy chế 04/QĐ-HCA (50.000.000 đ/năm)",
    isActive: true,
  },
];

export const getMockEnterprises = (): EnterpriseBackendDto[] => [...enterprises];

const isWildcard = (val?: string | null) => val === "___@_@___";

export const enterpriseCustomerHandlers = [
  // 1. Danh sách có phân trang và lọc: GET /api/EnterpriseCustomer/:pageNumber/:pageSize/:field/:market
  http.get(
    "/api/EnterpriseCustomer/:pageNumber/:pageSize/:field/:market",
    async ({ params, request }) => {
      await delay(100);
      const url = new URL(request.url);
      const searchText = url.searchParams
        .get("searchText")
        ?.trim()
        .toLowerCase();
      const targetCustomer = url.searchParams.get("targetCustomer");
      const address = url.searchParams.get("address");

      let filtered = [...enterprises];

      // Lọc từ khóa tìm kiếm
      if (!isWildcard(searchText)) {
        filtered = filtered.filter(
          (item) =>
            item.nameVi?.toLowerCase().includes(searchText!) ||
            item.loginCode?.toLowerCase().includes(searchText!) ||
            item.taxCode?.toLowerCase().includes(searchText!),
        );
      }

      // Lọc theo lĩnh vực
      if (!isWildcard(String(params.field))) {
        filtered = filtered.filter((item) => item.field === params.field);
      }

      // Lọc theo thị trường
      if (!isWildcard(String(params.market))) {
        filtered = filtered.filter((item) =>
          item.markets?.includes(String(params.market)),
        );
      }

      // Lọc theo khách hàng mục tiêu
      if (!isWildcard(targetCustomer)) {
        filtered = filtered.filter((item) =>
          item.targetCustomers?.includes(targetCustomer!),
        );
      }

      // Lọc theo địa chỉ
      if (!isWildcard(address)) {
        filtered = filtered.filter((item) =>
          item.headOffice?.toLowerCase().includes(address!.toLowerCase()),
        );
      }

      const page = Number(params.pageNumber) || 1;
      const size = Number(params.pageSize) || 6;
      const start = (page - 1) * size;
      const result = filtered.slice(start, start + size);

      return HttpResponse.json(result);
    },
  ),

  // 2. Lấy số lượng bản ghi: GET /api/EnterpriseCustomer/count/:field/:market
  http.get(
    "/api/EnterpriseCustomer/count/:field/:market",
    async ({ params, request }) => {
      const url = new URL(request.url);
      const searchText = url.searchParams
        .get("searchText")
        ?.trim()
        .toLowerCase();
      const targetCustomer = url.searchParams.get("targetCustomer");
      const address = url.searchParams.get("address");

      let filtered = [...enterprises];

      if (!isWildcard(searchText)) {
        filtered = filtered.filter(
          (item) =>
            item.nameVi?.toLowerCase().includes(searchText!) ||
            item.loginCode?.toLowerCase().includes(searchText!),
        );
      }
      if (!isWildcard(String(params.field))) {
        filtered = filtered.filter((item) => item.field === params.field);
      }
      if (!isWildcard(String(params.market))) {
        filtered = filtered.filter((item) =>
          item.markets?.includes(String(params.market)),
        );
      }
      if (!isWildcard(targetCustomer)) {
        filtered = filtered.filter((item) =>
          item.targetCustomers?.includes(targetCustomer!),
        );
      }
      if (!isWildcard(address)) {
        filtered = filtered.filter((item) =>
          item.headOffice?.toLowerCase().includes(address!.toLowerCase()),
        );
      }

      // Backend C# trả về object { count: number }
      return HttpResponse.json({ count: filtered.length });
    },
  ),

  // 3. Xem chi tiết theo loginCode: GET /api/EnterpriseCustomer/bylogincode/:loginCode
  http.get(
    "/api/EnterpriseCustomer/bylogincode/:loginCode",
    async ({ params }) => {
      const found = enterprises.find(
        (item) => item.loginCode === params.loginCode,
      );
      if (!found) {
        return new HttpResponse("Không tìm thấy khách hàng doanh nghiệp", {
          status: 404,
        });
      }
      return HttpResponse.json(found);
    },
  ),

  // 4. Thêm mới: POST /api/EnterpriseCustomer
  http.post("/api/EnterpriseCustomer", async ({ request }) => {
    const body = (await request.json()) as EnterpriseBackendDto;
    if (enterprises.some((item) => item.loginCode === body.loginCode)) {
      return new HttpResponse("Mã đăng nhập đã tồn tại", { status: 400 });
    }
    enterprises.unshift(body);
    return HttpResponse.json(body, { status: 201 });
  }),

  // 5. Cập nhật: PUT /api/EnterpriseCustomer/:loginCode
  http.put(
    "/api/EnterpriseCustomer/:loginCode",
    async ({ params, request }) => {
      const body = (await request.json()) as EnterpriseBackendDto;
      const index = enterprises.findIndex(
        (item) => item.loginCode === params.loginCode,
      );
      if (index === -1) {
        return new HttpResponse("Không tìm thấy khách hàng doanh nghiệp", {
          status: 404,
        });
      }
      enterprises[index] = { ...enterprises[index], ...body };
      return HttpResponse.json({ msg: "Updated" });
    },
  ),

  // 6. Xóa: DELETE /api/EnterpriseCustomer/:loginCode
  http.delete("/api/EnterpriseCustomer/:loginCode", async ({ params }) => {
    const index = enterprises.findIndex(
      (item) => item.loginCode === params.loginCode,
    );
    if (index !== -1) {
      enterprises.splice(index, 1);
    }
    return HttpResponse.json({ msg: "Deleted" });
  }),

  // 7. Hạng thành viên: GET/POST/PUT /api/MemberTier
  http.get("/api/MemberTier", ({ request }) => {
    const onlyActive =
      new URL(request.url).searchParams.get("onlyActive") !== "false";
    const list = onlyActive
      ? memberTiers.filter((tier) => tier.isActive !== false)
      : memberTiers;
    return HttpResponse.json(list);
  }),

  http.get("/api/MemberTier/:id", ({ params }) => {
    const id = Number(params.id);
    const found = memberTiers.find((tier) => tier.id === id);
    if (!found) {
      return new HttpResponse(null, { status: 404 });
    }
    return HttpResponse.json(found);
  }),

  http.post("/api/MemberTier", async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const nextId =
      memberTiers.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const created = {
      id: nextId,
      code: String(body.code ?? `TIER_${nextId}`),
      name: String(body.name ?? ""),
      annualFee: Number(body.annualFee ?? 0),
      description:
        body.description != null ? String(body.description) : null,
      isActive: body.isActive !== false,
    };
    memberTiers.push(created);
    return HttpResponse.json(created);
  }),

  http.put("/api/MemberTier/:id", async ({ params, request }) => {
    const id = Number(params.id);
    const index = memberTiers.findIndex((tier) => tier.id === id);
    if (index === -1) {
      return new HttpResponse(null, { status: 404 });
    }
    const body = (await request.json()) as Record<string, unknown>;
    const updated = {
      ...memberTiers[index],
      code:
        body.code !== undefined ? String(body.code) : memberTiers[index].code,
      name:
        body.name !== undefined ? String(body.name) : memberTiers[index].name,
      annualFee:
        body.annualFee !== undefined
          ? Number(body.annualFee)
          : memberTiers[index].annualFee,
      description:
        body.description !== undefined
          ? body.description == null
            ? null
            : String(body.description)
          : memberTiers[index].description,
      isActive:
        body.isActive !== undefined
          ? Boolean(body.isActive)
          : memberTiers[index].isActive,
    };
    memberTiers[index] = updated;
    return HttpResponse.json(updated);
  }),

  http.post("/api/EnterpriseCustomer/import-csv", async ({ request }) => {
    const formData = await request.formData();
    const file = formData.get("File");
    const fileName = file instanceof File ? file.name : "enterprises.csv";
    return HttpResponse.json({
      totalRows: 1,
      waitingPaymentCount: 1,
      completedCount: 0,
      skippedCount: 0,
      items: [
        {
          rowNumber: 2,
          registrationCode: "DK000001",
          loginCode: null,
          name: `Hồ sơ từ ${fileName}`,
          email: "contact@abctech.vn",
          status: "WaitingPayment",
          qrOrderCode: "HCAPAY000009",
          amountDue: 3500000,
          emailSent: true,
        },
      ],
      errors: [],
    });
  }),
];
