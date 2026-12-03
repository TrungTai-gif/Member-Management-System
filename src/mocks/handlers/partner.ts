import { http, HttpResponse, delay } from "msw";
import type {
  CustomerPartner,
  IndividualPartner,
} from "../../services/generated";
import type { PartnerApi } from "../../types/typesPartner";
import { initialPartners, PartnerMockItem } from "../data/partner.mock";

let partners: PartnerMockItem[] = [...initialPartners];

export const getMockPartners = (): PartnerMockItem[] => {
  // Lấy bản sao danh sách đối tác trong bộ nhớ mock.
  return [...partners];
};

export const resetMockPartners = (): void => {
  // Đặt lại danh sách đối tác mock về trạng thái ban đầu.
  partners = [...initialPartners];
};

const isWildcard = (val?: string | null): boolean =>
  !val || val === "___@_@___" || val === "*";

const getPartnerName = (item: PartnerMockItem): string => {
  // Lấy tên đối tác tương ứng dù là doanh nghiệp hay cá nhân.
  return "nameVi" in item && item.nameVi
    ? item.nameVi
    : "fullName" in item && item.fullName
      ? item.fullName
      : "";
};

const isEnterprisePartner = (item: PartnerMockItem): boolean => {
  // Xác định đối tác có phải là loại doanh nghiệp hay không.
  return "nameVi" in item && Boolean(item.nameVi);
};

// DTO tóm tắt cho danh sách đối tác giống API thật.
const toPartnerListItem = (item: PartnerMockItem): PartnerApi => ({
  loginCode: item.loginCode,
  partnerName: getPartnerName(item),
  partnerType: isEnterprisePartner(item)
    ? "Đối tác doanh nghiệp"
    : "Đối tác cá nhân",
  isInternational: Boolean(item.isInternational),
  operationalStatus: item.isOperating !== false,
});

const emptyIndividualPartner = (): IndividualPartner => ({
  loginCode: "",
  cardCode: "",
  fullName: "",
  position: "",
  phone: "",
  email: "",
  unit: null,
  industry: "",
  field: "",
  createdDate: null,
  isInternational: null,
  isOperating: false,
  password: "",
});

const emptyCustomerPartner = (): CustomerPartner => ({
  loginCode: "",
  cardCode: null,
  nameVi: "",
  nameEn: null,
  shortName: null,
  isInternational: null,
  headOffice: "",
  transactionOffice: null,
  taxCode: null,
  phone: null,
  website: null,
  fanpage: null,
  password: "",
  leaderEmail: "",
  leaderName: null,
  leaderPhone: null,
  leaderPosition: null,
  leaderGender: null,
  isOperating: false,
  createdDate: null,
  contacts: null,
});

const filterPartners = (
  request: Request,
  entParam: unknown,
  intlParam: unknown,
): PartnerMockItem[] => {
  const url = new URL(request.url);
  const searchText = url.searchParams.get("searchText")?.trim().toLowerCase();
  const ent = Number(entParam) || 0; // 0: tất cả, 1: doanh nghiệp, 2: cá nhân
  const intl = Number(intlParam) || 0; // 0: tất cả, 1: quốc tế, 2: Việt Nam

  let filtered = [...partners];

  if (!isWildcard(searchText)) {
    filtered = filtered.filter(
      (item) =>
        getPartnerName(item).toLowerCase().includes(searchText!) ||
        item.loginCode?.toLowerCase().includes(searchText!),
    );
  }

  if (ent === 1) {
    filtered = filtered.filter(isEnterprisePartner);
  } else if (ent === 2) {
    filtered = filtered.filter((item) => !isEnterprisePartner(item));
  }

  if (intl === 1) {
    filtered = filtered.filter((item) => item.isInternational === true);
  } else if (intl === 2) {
    filtered = filtered.filter((item) => item.isInternational === false);
  }

  return filtered;
};

const validatePartnerBody = (
  body: Record<string, any>,
  isCompany: boolean,
): Record<string, string[]> | null => {
  const errors: Record<string, string[]> = {};
  if (!String(body.loginCode ?? "").trim()) {
    errors.loginCode = ["The LoginCode field is required."];
  }
  if (isCompany) {
    if (!String(body.nameVi ?? "").trim()) {
      errors.nameVi = ["The NameVi field is required."];
    }
    if (!String(body.headOffice ?? "").trim()) {
      errors.headOffice = ["The HeadOffice field is required."];
    }
    if (!String(body.leaderEmail ?? "").trim()) {
      errors.leaderEmail = ["The LeaderEmail field is required."];
    }
  } else {
    if (!String(body.fullName ?? "").trim()) {
      errors.fullName = ["The FullName field is required."];
    }
    if (!String(body.email ?? "").trim()) {
      errors.email = ["The Email field is required."];
    }
  }
  return Object.keys(errors).length > 0 ? errors : null;
};

const buildMockPartnerItem = (
  body: Record<string, any>,
  loginCode: string,
  isCompany: boolean,
  original?: PartnerMockItem,
): PartnerMockItem => {
  const defaultOperating =
    original?.isOperating !== undefined ? Boolean(original.isOperating) : true;
  const isOperating =
    body.isOperating !== undefined
      ? Boolean(body.isOperating)
      : body.operationalStatus !== undefined
        ? Boolean(body.operationalStatus)
        : body.isActive !== undefined
          ? Boolean(body.isActive)
          : defaultOperating;

  if (isCompany) {
    const prevLeaderGender =
      original && "leaderGender" in original ? original.leaderGender : undefined;
    return {
      loginCode,
      cardCode: body.cardCode ?? original?.cardCode ?? loginCode,
      nameVi: body.nameVi || body.partnerName || body.name || "",
      nameEn: body.nameEn ?? "",
      shortName: body.shortName ?? "",
      headOffice: body.headOffice ?? "",
      transactionOffice: body.transactionOffice ?? "",
      taxCode: body.taxCode ?? "",
      phone: body.phone ?? "",
      website: body.website ?? "",
      fanpage: body.fanpage ?? "",
      leaderEmail: body.leaderEmail ?? "",
      leaderName: body.leaderName ?? "",
      leaderPhone: body.leaderPhone ?? "",
      leaderPosition: body.leaderPosition ?? "",
      leaderGender:
        body.leaderGender !== undefined
          ? body.leaderGender
          : prevLeaderGender !== undefined
            ? prevLeaderGender
            : true,
      isInternational: Boolean(body.isInternational),
      isOperating,
      contacts: body.contacts || [],
      additionalContacts: body.additionalContacts || [],
    };
  }

  return {
    loginCode,
    cardCode: body.cardCode ?? original?.cardCode ?? loginCode,
    fullName: body.fullName || body.partnerName || body.name || "",
    position: body.position ?? "",
    phone: body.phone ?? "",
    email: body.email ?? "",
    unit: body.unit ?? "",
    industry: body.industry ?? "",
    field: body.field ?? "",
    isInternational: Boolean(body.isInternational),
    isOperating,
  };
};

// Thêm đối tác theo đúng endpoint cá nhân hoặc doanh nghiệp.
const handlePartnerPost = async (request: Request, isCompany: boolean) => {
  const body = (await request.json()) as Record<string, any>;
  const validationErrors = validatePartnerBody(body, isCompany);
  if (validationErrors) {
    return HttpResponse.json(
      {
        title: "One or more validation errors occurred.",
        status: 400,
        errors: validationErrors,
      },
      { status: 400 },
    );
  }

  const loginCode = String(body.loginCode).trim();
  if (partners.some((p) => p.loginCode?.toLowerCase() === loginCode.toLowerCase())) {
    return new HttpResponse("A customer or member with this login code already exists.", {
      status: 400,
    });
  }

  const newPartner = buildMockPartnerItem(body, loginCode, isCompany);
  partners.unshift(newPartner);
  return HttpResponse.json(newPartner, { status: 200 });
};

// Cập nhật đối tác theo đúng loại cá nhân hoặc doanh nghiệp.
const handlePartnerPut = async (
  rawCode: unknown,
  request: Request,
  isCompany: boolean,
) => {
  const loginCode = String(rawCode || "").toLowerCase();
  const body = (await request.json()) as Record<string, any>;
  const validationErrors = validatePartnerBody(
    { ...body, loginCode: body.loginCode || rawCode },
    isCompany,
  );
  if (validationErrors) {
    return HttpResponse.json(
      {
        title: "One or more validation errors occurred.",
        status: 400,
        errors: validationErrors,
      },
      { status: 400 },
    );
  }

  const index = partners.findIndex(
    (p) =>
      p.loginCode?.toLowerCase() === loginCode &&
      isEnterprisePartner(p) === isCompany,
  );
  if (index === -1) {
    return HttpResponse.json(
      isCompany ? emptyCustomerPartner() : emptyIndividualPartner(),
      { status: 200 },
    );
  }

  const original = partners[index];
  const targetLoginCode = String(body.loginCode || original.loginCode).trim();
  const updatedPartner = buildMockPartnerItem(
    body,
    targetLoginCode,
    isCompany,
    original,
  );
  partners[index] = updatedPartner;
  return HttpResponse.json(updatedPartner, { status: 200 });
};

// Xóa đối tác và trả boolean true/false giống API thật.
const handlePartnerDelete = (rawCode: unknown, isCompany: boolean) => {
  const loginCode = String(rawCode || "").toLowerCase();
  const index = partners.findIndex(
    (p) =>
      p.loginCode?.toLowerCase() === loginCode &&
      isEnterprisePartner(p) === isCompany,
  );
  if (index !== -1) {
    partners.splice(index, 1);
    return HttpResponse.json(true, { status: 200 });
  }
  return HttpResponse.json(false, { status: 200 });
};

export const partnerHandlers = [
  // 1. Danh sách đối tác phân trang: GET /api/Partner/partners/:pageNumber/:pageSize/:ent/:intl
  http.get(
    "/api/Partner/partners/:pageNumber/:pageSize/:ent/:intl",
    async ({ params, request }) => {
      await delay(100);
      const filtered = filterPartners(request, params.ent, params.intl);
      const page = Number(params.pageNumber) || 1;
      const size = Number(params.pageSize) || 6;
      const start = (page - 1) * size;

      return HttpResponse.json(
        filtered.slice(start, start + size).map(toPartnerListItem),
      );
    },
  ),

  // 2. Đếm số lượng đối tác: GET /api/Partner/partners/count/:ent/:intl
  http.get(
    "/api/Partner/partners/count/:ent/:intl",
    async ({ params, request }) => {
      const filtered = filterPartners(request, params.ent, params.intl);
      return HttpResponse.json({ count: filtered.length });
    },
  ),

  // 3. Thêm mới đối tác cá nhân: POST /api/Partner
  http.post("/api/Partner", async ({ request }) =>
    handlePartnerPost(request, false),
  ),

  // 4. Chi tiết đối tác cá nhân: GET /api/Partner/partner/:loginCode
  http.get("/api/Partner/partner/:loginCode", ({ params }) => {
    const loginCode = String(params.loginCode || "").toLowerCase();
    const found = partners.find(
      (partner) =>
        partner.loginCode?.toLowerCase() === loginCode &&
        !isEnterprisePartner(partner),
    );
    return HttpResponse.json(found ?? emptyIndividualPartner(), { status: 200 });
  }),

  // 5. Chi tiết đối tác doanh nghiệp: GET /api/Partner/customer/:loginCode
  http.get("/api/Partner/customer/:loginCode", ({ params }) => {
    const loginCode = String(params.loginCode || "").toLowerCase();
    const found = partners.find(
      (partner) =>
        partner.loginCode?.toLowerCase() === loginCode &&
        isEnterprisePartner(partner),
    );
    return HttpResponse.json(found ?? emptyCustomerPartner(), { status: 200 });
  }),

  // 6. Cập nhật đối tác cá nhân: PUT /api/Partner/:loginCode
  http.put("/api/Partner/:loginCode", async ({ params, request }) =>
    handlePartnerPut(params.loginCode, request, false),
  ),

  // 7. Xóa đối tác cá nhân: DELETE /api/Partner/:loginCode
  http.delete("/api/Partner/:loginCode", ({ params }) =>
    handlePartnerDelete(params.loginCode, false),
  ),

  // 8. Thêm mới đối tác doanh nghiệp: POST /api/Partner/customer/partner
  http.post("/api/Partner/customer/partner", async ({ request }) =>
    handlePartnerPost(request, true),
  ),

  // 9. Cập nhật đối tác doanh nghiệp: PUT /api/Partner/customer/partner/:loginCode
  http.put(
    "/api/Partner/customer/partner/:loginCode",
    async ({ params, request }) =>
      handlePartnerPut(params.loginCode, request, true),
  ),

  // 10. Xóa đối tác doanh nghiệp: DELETE /api/Partner/customer/partner/:loginCode
  http.delete("/api/Partner/customer/partner/:loginCode", ({ params }) =>
    handlePartnerDelete(params.loginCode, true),
  ),
];
