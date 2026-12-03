import { http, HttpResponse, passthrough } from "msw";
import { shouldPassthrough } from "../mockConfig";
import {
  initialCertificates,
  initialFields,
  initialIndustries,
  initialMarkets,
  initialOrganizations,
  initialTargetCustomers,
  type CategoryBackendDto,
  type FieldBackendDto,
  type IndustryBackendDto,
} from "../data/category.mock";

let certificates: CategoryBackendDto[] = [...initialCertificates];
let organizations: CategoryBackendDto[] = [...initialOrganizations];
let industries: IndustryBackendDto[] = [...initialIndustries];
let fields: FieldBackendDto[] = [...initialFields];
let markets: CategoryBackendDto[] = [...initialMarkets];
let targetCustomers: CategoryBackendDto[] = [...initialTargetCustomers];
let businessCategories: CategoryBackendDto[] = [
  {
    code: "DN86",
    name: "Hãng công nghệ",
    description: "Doanh nghiệp cung cấp giải pháp công nghệ số và phần mềm",
  },
  {
    code: "DN66",
    name: "Doanh nghiệp tiềm năng",
    description: "Doanh nghiệp có tiềm năng tăng trưởng cao trong ngành",
  },
  {
    code: "DN83",
    name: "Hãng công nghệ",
    description: "Hãng sản xuất và phát triển phần cứng, thiết bị công nghệ",
  },
  {
    code: "DN94",
    name: "Doanh nghiệp tiềm năng",
    description: "Doanh nghiệp khởi nghiệp đổi mới sáng tạo tiềm năng",
  },
];

// Lọc mảng danh mục theo từ khóa tìm kiếm nếu có
const filterBySearch = <T extends { code: string; name: string }>(
  items: T[],
  searchText: string | null,
): T[] => {
  if (!searchText || searchText === "__@_@__" || searchText.trim() === "") {
    return items;
  }
  const query = searchText.trim().toLowerCase();
  return items.filter(
    (item) =>
      item.code.toLowerCase().includes(query) ||
      item.name.toLowerCase().includes(query),
  );
};

// Khởi tạo và thiết lập các bộ bắt HTTP request cho Danh mục Master Data và Câu lạc bộ
export const categoryHandlers = [
  // Lấy danh sách chứng nhận chất lượng và tiêu chuẩn
  http.get("/api/Certificate", ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const url = new URL(request.url);
    const searchText = url.searchParams.get("searchText");
    return HttpResponse.json(filterBySearch(certificates, searchText));
  }),

  // Lấy chi tiết chứng nhận theo mã
  http.get("/api/Certificate/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const item = certificates.find(
      (c) => c.code.toLowerCase() === code.toLowerCase(),
    );
    if (!item)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    return HttpResponse.json(item);
  }),

  // Tạo mới chứng nhận chất lượng
  http.post("/api/Certificate", async ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const body = (await request.json()) as CategoryBackendDto;
    if (
      certificates.some((c) => c.code.toLowerCase() === body.code.toLowerCase())
    ) {
      return HttpResponse.json(
        { message: "Mã chứng nhận đã tồn tại" },
        { status: 400 },
      );
    }
    const newItem: CategoryBackendDto = {
      code: body.code.trim(),
      name: body.name.trim(),
      description: body.description || null,
    };
    certificates.push(newItem);
    return HttpResponse.json(newItem, { status: 200 });
  }),

  // Cập nhật chứng nhận theo mã
  http.put("/api/Certificate/:code", async ({ params, request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const body = (await request.json()) as Partial<CategoryBackendDto>;
    const index = certificates.findIndex(
      (c) => c.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    certificates[index] = {
      ...certificates[index],
      name:
        body.name !== undefined ? body.name.trim() : certificates[index].name,
      description:
        body.description !== undefined
          ? body.description
          : certificates[index].description,
    };
    return HttpResponse.json(certificates[index]);
  }),

  // Xóa chứng nhận theo mã
  http.delete("/api/Certificate/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const index = certificates.findIndex(
      (c) => c.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    certificates.splice(index, 1);
    return new HttpResponse("true", {
      headers: { "Content-Type": "text/plain" },
    });
  }),

  // Lấy danh sách cơ quan và tổ chức liên kết
  http.get("/api/Organization", ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const url = new URL(request.url);
    const searchText = url.searchParams.get("searchText");
    return HttpResponse.json(filterBySearch(organizations, searchText));
  }),

  // Lấy chi tiết tổ chức liên kết theo mã
  http.get("/api/Organization/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const item = organizations.find(
      (o) => o.code.toLowerCase() === code.toLowerCase(),
    );
    if (!item)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    return HttpResponse.json(item);
  }),

  // Tạo mới tổ chức liên kết
  http.post("/api/Organization", async ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const body = (await request.json()) as CategoryBackendDto;
    if (
      organizations.some(
        (o) => o.code.toLowerCase() === body.code.toLowerCase(),
      )
    ) {
      return HttpResponse.json(
        { message: "Mã tổ chức đã tồn tại" },
        { status: 400 },
      );
    }
    const newItem: CategoryBackendDto = {
      code: body.code.trim(),
      name: body.name.trim(),
      description: body.description || null,
    };
    organizations.push(newItem);
    return HttpResponse.json(newItem, { status: 200 });
  }),

  // Cập nhật tổ chức liên kết theo mã
  http.put("/api/Organization/:code", async ({ params, request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const body = (await request.json()) as Partial<CategoryBackendDto>;
    const index = organizations.findIndex(
      (o) => o.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    organizations[index] = {
      ...organizations[index],
      name:
        body.name !== undefined ? body.name.trim() : organizations[index].name,
      description:
        body.description !== undefined
          ? body.description
          : organizations[index].description,
    };
    return HttpResponse.json(organizations[index]);
  }),

  // Xóa tổ chức liên kết theo mã
  http.delete("/api/Organization/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const index = organizations.findIndex(
      (o) => o.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    organizations.splice(index, 1);
    return new HttpResponse("true", {
      headers: { "Content-Type": "text/plain" },
    });
  }),

  // Lấy danh sách nhóm ngành nghề chính
  http.get("/api/Industry", ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const url = new URL(request.url);
    const searchText = url.searchParams.get("searchText");
    return HttpResponse.json(filterBySearch(industries, searchText));
  }),

  // Lấy chi tiết ngành nghề theo mã
  http.get("/api/Industry/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const item = industries.find(
      (i) => i.code.toLowerCase() === code.toLowerCase(),
    );
    if (!item)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    return HttpResponse.json(item);
  }),

  // Tạo mới ngành nghề
  http.post("/api/Industry", async ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const body = (await request.json()) as IndustryBackendDto;
    if (
      industries.some((i) => i.code.toLowerCase() === body.code.toLowerCase())
    ) {
      return HttpResponse.json(
        { message: "Mã ngành nghề đã tồn tại" },
        { status: 400 },
      );
    }
    const newItem: IndustryBackendDto = {
      code: body.code.trim(),
      name: body.name.trim(),
      description: body.description || null,
    };
    industries.push(newItem);
    return HttpResponse.json(newItem, { status: 200 });
  }),

  // Cập nhật ngành nghề theo mã
  http.put("/api/Industry/:code", async ({ params, request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const body = (await request.json()) as Partial<IndustryBackendDto>;
    const index = industries.findIndex(
      (i) => i.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    industries[index] = {
      ...industries[index],
      name: body.name !== undefined ? body.name.trim() : industries[index].name,
      description:
        body.description !== undefined
          ? body.description
          : industries[index].description,
    };
    return HttpResponse.json(industries[index]);
  }),

  // Xóa ngành nghề theo mã với kiểm tra ràng buộc khóa ngoại RESTRICT
  http.delete("/api/Industry/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const index = industries.findIndex(
      (i) => i.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    const isUsed = fields.some(
      (f) => f.industryCode.toLowerCase() === code.toLowerCase(),
    );
    if (isUsed) {
      return HttpResponse.json(
        {
          message: "Không thể xóa ngành nghề đang chứa các lĩnh vực trực thuộc",
        },
        { status: 400 },
      );
    }
    industries.splice(index, 1);
    return new HttpResponse("true", {
      headers: { "Content-Type": "text/plain" },
    });
  }),

  // Lấy danh sách lĩnh vực hoạt động kèm ngành nghề cha và lọc theo query
  http.get("/api/Field", ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const url = new URL(request.url);
    const industryCode = url.searchParams.get("industryCode");
    const searchText = url.searchParams.get("searchText");

    let result = [...fields];
    if (industryCode && industryCode !== "__@_@__") {
      result = result.filter(
        (f) => f.industryCode.toLowerCase() === industryCode.toLowerCase(),
      );
    }
    return HttpResponse.json(filterBySearch(result, searchText));
  }),

  // Lấy chi tiết lĩnh vực hoạt động theo mã
  http.get("/api/Field/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const item = fields.find(
      (f) => f.code.toLowerCase() === code.toLowerCase(),
    );
    if (!item)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    return HttpResponse.json(item);
  }),

  // Tạo mới lĩnh vực hoạt động trực thuộc ngành nghề
  http.post("/api/Field", async ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const body = (await request.json()) as FieldBackendDto;
    if (fields.some((f) => f.code.toLowerCase() === body.code.toLowerCase())) {
      return HttpResponse.json(
        { message: "Mã lĩnh vực đã tồn tại" },
        { status: 400 },
      );
    }
    const industry = industries.find(
      (i) => i.code.toLowerCase() === body.industryCode.toLowerCase(),
    );
    const newItem: FieldBackendDto = {
      code: body.code.trim(),
      name: body.name.trim(),
      description: body.description || null,
      industryCode: body.industryCode,
      industry: industry || {
        code: body.industryCode,
        name: body.industryCode,
      },
      groups: [],
    };
    fields.push(newItem);
    return HttpResponse.json(newItem, { status: 200 });
  }),

  // Cập nhật lĩnh vực hoạt động theo mã
  http.put("/api/Field/:code", async ({ params, request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const body = (await request.json()) as Partial<FieldBackendDto>;
    const index = fields.findIndex(
      (f) => f.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    fields[index] = {
      ...fields[index],
      name: body.name !== undefined ? body.name.trim() : fields[index].name,
      description:
        body.description !== undefined
          ? body.description
          : fields[index].description,
      industryCode: body.industryCode || fields[index].industryCode,
    };
    return HttpResponse.json(fields[index]);
  }),

  // Xóa lĩnh vực hoạt động theo mã
  http.delete("/api/Field/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const index = fields.findIndex(
      (f) => f.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    fields.splice(index, 1);
    return new HttpResponse("true", {
      headers: { "Content-Type": "text/plain" },
    });
  }),

  // Lấy danh sách thị trường kinh doanh
  http.get("/api/Market", ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const url = new URL(request.url);
    const searchText = url.searchParams.get("searchText");
    return HttpResponse.json(filterBySearch(markets, searchText));
  }),

  // Lấy chi tiết thị trường theo mã
  http.get("/api/Market/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const item = markets.find(
      (m) => m.code.toLowerCase() === code.toLowerCase(),
    );
    if (!item)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    return HttpResponse.json(item);
  }),

  // Tạo mới thị trường kinh doanh
  http.post("/api/Market", async ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const body = (await request.json()) as CategoryBackendDto;
    if (markets.some((m) => m.code.toLowerCase() === body.code.toLowerCase())) {
      return HttpResponse.json(
        { message: "Mã thị trường đã tồn tại" },
        { status: 400 },
      );
    }
    const newItem: CategoryBackendDto = {
      code: body.code.trim(),
      name: body.name.trim(),
      description: body.description || null,
    };
    markets.push(newItem);
    return HttpResponse.json(newItem, { status: 200 });
  }),

  // Cập nhật thị trường kinh doanh theo mã
  http.put("/api/Market/:code", async ({ params, request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const body = (await request.json()) as Partial<CategoryBackendDto>;
    const index = markets.findIndex(
      (m) => m.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    markets[index] = {
      ...markets[index],
      name: body.name !== undefined ? body.name.trim() : markets[index].name,
      description:
        body.description !== undefined
          ? body.description
          : markets[index].description,
    };
    return HttpResponse.json(markets[index]);
  }),

  // Xóa thị trường kinh doanh theo mã
  http.delete("/api/Market/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const index = markets.findIndex(
      (m) => m.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    markets.splice(index, 1);
    return new HttpResponse("true", {
      headers: { "Content-Type": "text/plain" },
    });
  }),

  // Lấy danh sách khách hàng mục tiêu
  http.get("/api/TargetCustomer", ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const url = new URL(request.url);
    const searchText = url.searchParams.get("searchText");
    return HttpResponse.json(filterBySearch(targetCustomers, searchText));
  }),

  // Lấy chi tiết khách hàng mục tiêu theo mã
  http.get("/api/TargetCustomer/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const item = targetCustomers.find(
      (t) => t.code.toLowerCase() === code.toLowerCase(),
    );
    if (!item)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    return HttpResponse.json(item);
  }),

  // Tạo mới khách hàng mục tiêu
  http.post("/api/TargetCustomer", async ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const body = (await request.json()) as CategoryBackendDto;
    if (
      targetCustomers.some(
        (t) => t.code.toLowerCase() === body.code.toLowerCase(),
      )
    ) {
      return HttpResponse.json(
        { message: "Mã khách hàng mục tiêu đã tồn tại" },
        { status: 400 },
      );
    }
    const newItem: CategoryBackendDto = {
      code: body.code.trim(),
      name: body.name.trim(),
      description: body.description || null,
    };
    targetCustomers.push(newItem);
    return HttpResponse.json(newItem, { status: 200 });
  }),

  // Cập nhật khách hàng mục tiêu theo mã
  http.put("/api/TargetCustomer/:code", async ({ params, request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const body = (await request.json()) as Partial<CategoryBackendDto>;
    const index = targetCustomers.findIndex(
      (t) => t.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    targetCustomers[index] = {
      ...targetCustomers[index],
      name:
        body.name !== undefined
          ? body.name.trim()
          : targetCustomers[index].name,
      description:
        body.description !== undefined
          ? body.description
          : targetCustomers[index].description,
    };
    return HttpResponse.json(targetCustomers[index]);
  }),

  // Xóa khách hàng mục tiêu theo mã
  http.delete("/api/TargetCustomer/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const index = targetCustomers.findIndex(
      (t) => t.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    targetCustomers.splice(index, 1);
    return new HttpResponse("true", {
      headers: { "Content-Type": "text/plain" },
    });
  }),

  // Lấy danh sách phân loại doanh nghiệp
  http.get("/api/BusinessCategory", ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const url = new URL(request.url);
    const searchText = url.searchParams.get("searchText");
    return HttpResponse.json(filterBySearch(businessCategories, searchText));
  }),

  // Tạo mới phân loại doanh nghiệp
  http.post("/api/BusinessCategory", async ({ request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const body = (await request.json()) as CategoryBackendDto;
    if (
      businessCategories.some(
        (b) => b.code.toLowerCase() === body.code.toLowerCase(),
      )
    ) {
      return HttpResponse.json(
        { message: "Mã doanh nghiệp đã tồn tại" },
        { status: 400 },
      );
    }
    const newItem: CategoryBackendDto = {
      code: body.code.trim(),
      name: body.name.trim(),
      description: body.description || null,
    };
    businessCategories.push(newItem);
    return HttpResponse.json(newItem, { status: 200 });
  }),

  // Cập nhật phân loại doanh nghiệp theo mã
  http.put("/api/BusinessCategory/:code", async ({ params, request }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const body = (await request.json()) as Partial<CategoryBackendDto>;
    const index = businessCategories.findIndex(
      (b) => b.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    businessCategories[index] = {
      ...businessCategories[index],
      name:
        body.name !== undefined
          ? body.name.trim()
          : businessCategories[index].name,
      description:
        body.description !== undefined
          ? body.description
          : businessCategories[index].description,
    };
    return HttpResponse.json(businessCategories[index]);
  }),

  // Xóa phân loại doanh nghiệp theo mã
  http.delete("/api/BusinessCategory/:code", ({ params }) => {
    if (shouldPassthrough("category")) return passthrough();
    const code = String(params.code);
    const index = businessCategories.findIndex(
      (b) => b.code.toLowerCase() === code.toLowerCase(),
    );
    if (index === -1)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    businessCategories.splice(index, 1);
    return new HttpResponse("true", {
      headers: { "Content-Type": "text/plain" },
    });
  }),
];
