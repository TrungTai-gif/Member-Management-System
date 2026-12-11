import { http, HttpResponse, delay } from "msw";
import { initialIndividuals } from "../data/individual.mock";
import { Gender, type IndividualCustomer } from "../../services/generated";

let individuals: IndividualCustomer[] = [...initialIndividuals];

export const getMockIndividuals = (): IndividualCustomer[] => [...individuals];

const isWildcard = (val?: string | null) => val === "___@_@___";

export const individualCustomerHandlers = [
  // 1. Xem chi tiết theo mã: GET /api/Individual/bylogincode/:loginCode
  // Phải khai báo trước route danh sách vì MSW khớp handler theo thứ tự đăng ký:
  // "/api/Individual/:pageNumber/:pageSize" cũng khớp "bylogincode/CN001".
  http.get("/api/Individual/bylogincode/:loginCode", async ({ params }) => {
    const found = individuals.find(
      (item) => item.loginCode === params.loginCode,
    );
    if (!found) {
      return new HttpResponse("Không tìm thấy khách hàng cá nhân", {
        status: 404,
      });
    }
    return HttpResponse.json(found);
  }),

  // 2. Danh sách có phân trang và lọc: GET /api/Individual/:pageNumber/:pageSize
  http.get(
    "/api/Individual/:pageNumber/:pageSize",
    async ({ params, request }) => {
      await delay(100);
      const url = new URL(request.url);
      const searchText = url.searchParams
        .get("searchText")
        ?.trim()
        .toLowerCase();
      const industry = url.searchParams.get("industry");
      const field = url.searchParams.get("field");
      const boardTitle = url.searchParams.get("boardTitle");

      let filtered = [...individuals];

      if (!isWildcard(searchText)) {
        filtered = filtered.filter(
          (item) =>
            item.fullName?.toLowerCase().includes(searchText!) ||
            item.loginCode?.toLowerCase().includes(searchText!) ||
            item.phone?.toLowerCase().includes(searchText!),
        );
      }
      if (!isWildcard(industry)) {
        filtered = filtered.filter((item) => item.industry === industry);
      }
      if (!isWildcard(field)) {
        filtered = filtered.filter((item) => item.field === field);
      }
      if (!isWildcard(boardTitle)) {
        filtered = filtered.filter((item) => item.boardTitle === boardTitle);
      }

      const page = Number(params.pageNumber) || 1;
      const size = Number(params.pageSize) || 6;
      const start = (page - 1) * size;
      const result = filtered.slice(start, start + size);

      return HttpResponse.json(result);
    },
  ),

  // 3. Đếm số lượng khách hàng cá nhân: GET /api/Individual/count
  http.get("/api/Individual/count", async ({ request }) => {
    const url = new URL(request.url);
    const searchText = url.searchParams.get("searchText")?.trim().toLowerCase();
    const industry = url.searchParams.get("industry");
    const field = url.searchParams.get("field");
    const boardTitle = url.searchParams.get("boardTitle");

    let filtered = [...individuals];

    if (!isWildcard(searchText)) {
      filtered = filtered.filter(
        (item) =>
          item.fullName?.toLowerCase().includes(searchText!) ||
          item.loginCode?.toLowerCase().includes(searchText!) ||
          item.phone?.toLowerCase().includes(searchText!),
      );
    }
    if (!isWildcard(industry)) {
      filtered = filtered.filter((item) => item.industry === industry);
    }
    if (!isWildcard(field)) {
      filtered = filtered.filter((item) => item.field === field);
    }
    if (!isWildcard(boardTitle)) {
      filtered = filtered.filter((item) => item.boardTitle === boardTitle);
    }

    return HttpResponse.json({ count: filtered.length });
  }),

  // 4. Thêm mới: POST /api/Individual
  http.post("/api/Individual", async ({ request }) => {
    const body = (await request.json()) as any;
    if (individuals.some((item) => item.loginCode === body.loginCode)) {
      return new HttpResponse("Mã đăng nhập đã tồn tại", { status: 400 });
    }
    const newIndividual: IndividualCustomer = {
      ...body,
      isBoard:
        body.isBoard === "yes" ||
        body.isBoard === "true" ||
        body.isBoard === true,
      gender:
        body.gender === "female"
          ? Gender._1
          : body.gender === "male"
            ? Gender._0
            : undefined,
    };
    individuals.unshift(newIndividual);
    return new HttpResponse("Added", { status: 200 });
  }),

  // 5. Cập nhật: PUT /api/Individual/:loginCode
  http.put("/api/Individual/:loginCode", async ({ params, request }) => {
    const body = (await request.json()) as any;
    const index = individuals.findIndex(
      (item) => item.loginCode === params.loginCode,
    );
    if (index === -1) {
      return new HttpResponse("Không tìm thấy khách hàng cá nhân", {
        status: 404,
      });
    }
    individuals[index] = {
      ...individuals[index],
      ...body,
      isBoard:
        body.isBoard !== undefined
          ? body.isBoard === "yes" ||
            body.isBoard === "true" ||
            body.isBoard === true
          : individuals[index].isBoard,
      gender:
        body.gender !== undefined
          ? body.gender === "female"
            ? Gender._1
            : body.gender === "male"
              ? Gender._0
              : undefined
          : individuals[index].gender,
    };
    return HttpResponse.json({ msg: "Updated" });
  }),

  // 6. Xóa: DELETE /api/Individual/:loginCode
  http.delete("/api/Individual/:loginCode", async ({ params }) => {
    const index = individuals.findIndex(
      (item) => item.loginCode === params.loginCode,
    );
    if (index !== -1) {
      individuals.splice(index, 1);
    }
    return HttpResponse.json({ msg: "Deleted" });
  }),

  http.post("/api/Individual/import-csv", async ({ request }) => {
    const formData = await request.formData();
    const file = formData.get("File");
    const fileName = file instanceof File ? file.name : "individuals.csv";
    return HttpResponse.json({
      totalRows: 1,
      waitingPaymentCount: 1,
      completedCount: 0,
      skippedCount: 0,
      items: [
        {
          rowNumber: 2,
          registrationCode: "DK000002",
          loginCode: null,
          name: `Hồ sơ từ ${fileName}`,
          email: "individual@example.com",
          status: "WaitingPayment",
          qrOrderCode: "HCAPAY000010",
          amountDue: 1000000,
          emailSent: true,
        },
      ],
      errors: [],
    });
  }),
];
