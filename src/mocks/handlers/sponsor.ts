import { http, HttpResponse, passthrough } from "msw";
import { shouldPassthrough } from "../mockConfig";
import {
  initialSponsors,
  sampleSponsorPdf,
  type SponsorBackendDto,
} from "../data/sponsor.mock";

let sponsors: SponsorBackendDto[] = initialSponsors.map((sponsor) => ({
  ...sponsor,
  receivedBy: sponsor.receivedBy ?? sponsor.recipient,
  fileNames: sponsor.files.map((path) => path.substring(path.lastIndexOf("/") + 1)),
}));
const sponsorFiles = new Map<number, Map<string, File>>();

// Khởi tạo và thiết lập các bộ bắt HTTP request cho Quản lý Tài trợ
export const sponsorHandlers = [
  // Thêm mới khoản tài trợ hỗ trợ cả form-data và JSON payload
  http.post("/api/Sponsor", async ({ request }) => {
    if (shouldPassthrough("sponsor")) return passthrough();
    const contentType = request.headers.get("content-type") || "";
    let memberCode = "";
    let memberName = "";
    let quantity = 1;
    let unitPrice = 0;
    let sponsorContent = "";
    let productName = "Hiện kim";
    let unitCalculation = "VNĐ";
    let sponsorDate = new Date().toISOString();
    const files: string[] = [];
    const uploadedFiles = new Map<string, File>();

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      memberCode = String(
        formData.get("MemberCode") || formData.get("memberCode") || "",
      );
      memberName = String(
        formData.get("MemberName") || formData.get("memberName") || "",
      );
      quantity =
        Number(formData.get("Quantity") || formData.get("quantity")) || 1;
      unitPrice =
        Number(formData.get("UnitPrice") || formData.get("unitPrice")) || 0;
      sponsorContent = String(
        formData.get("SponsorContent") || formData.get("sponsorContent") || "",
      );
      productName = String(
        formData.get("ProductName") ||
          formData.get("productName") ||
          "Hiện kim",
      );
      unitCalculation = String(
        formData.get("UnitCalculation") ||
          formData.get("unitCalculation") ||
          "VNĐ",
      );
      const dateVal =
        formData.get("SponsorDate") || formData.get("sponsorDate");
      if (dateVal) sponsorDate = String(dateVal);

      const filesToUpload = [
        ...formData.getAll("Files"),
        ...formData.getAll("files"),
      ];
      filesToUpload.forEach((file, index) => {
        if (file instanceof File) {
          const fileName = `${index + 1}-${file.name}`;
          uploadedFiles.set(fileName, file);
          files.push(`/app/Uploads/Sponsors/${Date.now()}/${fileName}`);
        } else {
          files.push(
            `/app/Uploads/Sponsors/${Date.now()}/attachment_${index + 1}.pdf`,
          );
        }
      });
    } else {
      const body = (await request.json()) as any;
      memberCode = String(body.MemberCode || body.memberCode || "");
      memberName = String(body.MemberName || body.memberName || "");
      quantity =
        Number(body.Quantity !== undefined ? body.Quantity : body.quantity) ||
        1;
      unitPrice =
        Number(
          body.UnitPrice !== undefined ? body.UnitPrice : body.unitPrice,
        ) || 0;
      sponsorContent = String(body.SponsorContent || body.sponsorContent || "");
      productName = String(body.ProductName || body.productName || "Hiện kim");
      unitCalculation = String(
        body.UnitCalculation || body.unitCalculation || "VNĐ",
      );
      if (body.SponsorDate || body.sponsorDate)
        sponsorDate = String(body.SponsorDate || body.sponsorDate);
      if (Array.isArray(body.Files)) files.push(...body.Files);
      if (Array.isArray(body.files)) files.push(...body.files);
    }

    const nextId =
      sponsors.length > 0 ? Math.max(...sponsors.map((s) => s.id)) + 1 : 1;
    const newSponsor: SponsorBackendDto = {
      id: nextId,
      memberCode,
      memberName: memberName || memberCode,
      quantity,
      unitPrice,
      sponsorContent,
      productName,
      unitCalculation,
      sponsorDate,
      files,
      fileNames: files.map((path) => path.substring(path.lastIndexOf("/") + 1)),
      recipient: "Ban Thư ký HCA",
      receivedBy: "Quản trị viên",
      createdDate: new Date().toISOString(),
      updatedDate: new Date().toISOString(),
    };

    sponsors.unshift(newSponsor);
    if (uploadedFiles.size) {
      sponsorFiles.set(nextId, uploadedFiles);
    }
    return HttpResponse.json(newSponsor, { status: 200 });
  }),

  // Cập nhật thông tin khoản tài trợ theo mã ID
  http.put("/api/Sponsor/:id", async ({ params, request }) => {
    if (shouldPassthrough("sponsor")) return passthrough();
    const id = Number(params.id);
    const body = (await request.json()) as Partial<SponsorBackendDto>;
    const index = sponsors.findIndex((s) => s.id === id);
    if (index === -1) {
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    }
    const existing = sponsors[index];
    const updated: SponsorBackendDto = {
      ...existing,
      memberCode: body.memberCode || existing.memberCode,
      memberName: body.memberName || existing.memberName,
      quantity:
        body.quantity !== undefined ? Number(body.quantity) : existing.quantity,
      unitPrice:
        body.unitPrice !== undefined
          ? Number(body.unitPrice)
          : existing.unitPrice,
      sponsorContent: body.sponsorContent || existing.sponsorContent,
      productName: body.productName || existing.productName,
      unitCalculation: body.unitCalculation || existing.unitCalculation,
      sponsorDate: body.sponsorDate || existing.sponsorDate,
      files: body.files || existing.files,
      updatedDate: new Date().toISOString(),
    };
    sponsors[index] = updated;
    return HttpResponse.json(updated);
  }),

  // Xóa khoản tài trợ theo mã ID
  http.delete("/api/Sponsor/:id", ({ params }) => {
    if (shouldPassthrough("sponsor")) return passthrough();
    const id = Number(params.id);
    const index = sponsors.findIndex((s) => s.id === id);
    if (index === -1) {
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    }
    sponsors.splice(index, 1);
    sponsorFiles.delete(id);
    return HttpResponse.json(true, { status: 200 });
  }),

  // Route tệp phải đứng trước route lịch sử có cùng số đoạn đường dẫn.
  http.get("/api/Sponsor/download/:id/:fileName", ({ params }) => {
    if (shouldPassthrough("sponsor")) return passthrough();
    const id = Number(params.id);
    const fileName = String(params.fileName);
    const sponsor = sponsors.find((record) => record.id === id);
    if (!sponsor?.fileNames?.includes(fileName)) {
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    }
    const file = sponsorFiles.get(id)?.get(fileName);
    return new HttpResponse(file ?? sampleSponsorPdf, {
      headers: {
        "Content-Type": file
          ? file.type || "application/octet-stream"
          : "application/pdf",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(fileName)}"`,
      },
    });
  }),

  // Lấy danh sách tài trợ phân trang cho quản trị viên theo khoảng ngày và mã hội viên
  http.get(
    "/api/Sponsor/admin/:from/:to/:memberCode/:pageNumber/:pageSize",
    ({ params, request }) => {
      if (shouldPassthrough("sponsor")) return passthrough();
      const from = String(params.from || "");
      const to = String(params.to || "");
      const memberCode = String(params.memberCode || "All");
      const pageNumber = Math.max(1, Number(params.pageNumber) || 1);
      const pageSize = Math.max(1, Number(params.pageSize) || 6);

      const url = new URL(request.url);
      const searchText = url.searchParams.get("searchText") || "";

      let filtered = [...sponsors];

      if (memberCode !== "All" && memberCode !== "__@_@__" && memberCode) {
        filtered = filtered.filter(
          (s) => s.memberCode.toLowerCase() === memberCode.toLowerCase(),
        );
      }

      if (from && from !== "__@_@__" && !isNaN(Date.parse(from))) {
        filtered = filtered.filter(
          (s) => new Date(s.sponsorDate) >= new Date(from),
        );
      }

      if (to && to !== "__@_@__" && !isNaN(Date.parse(to))) {
        filtered = filtered.filter(
          (s) => new Date(s.sponsorDate) <= new Date(to),
        );
      }

      if (searchText && searchText !== "__@_@__") {
        const query = searchText.toLowerCase();
        filtered = filtered.filter(
          (s) =>
            s.memberName.toLowerCase().includes(query) ||
            s.sponsorContent.toLowerCase().includes(query) ||
            s.productName.toLowerCase().includes(query),
        );
      }

      const start = (pageNumber - 1) * pageSize;
      return HttpResponse.json(filtered.slice(start, start + pageSize));
    },
  ),

  // Đếm tổng số khoản tài trợ admin theo bộ lọc ngày và mã hội viên
  http.get(
    "/api/Sponsor/admin/count/:from/:to/:memberCode",
    ({ params, request }) => {
      if (shouldPassthrough("sponsor")) return passthrough();
      const from = String(params.from || "");
      const to = String(params.to || "");
      const memberCode = String(params.memberCode || "All");
      const url = new URL(request.url);
      const searchText = url.searchParams.get("searchText") || "";

      let filtered = [...sponsors];
      if (memberCode !== "All" && memberCode !== "__@_@__" && memberCode) {
        filtered = filtered.filter(
          (s) => s.memberCode.toLowerCase() === memberCode.toLowerCase(),
        );
      }
      if (from && from !== "__@_@__" && !isNaN(Date.parse(from))) {
        filtered = filtered.filter(
          (s) => new Date(s.sponsorDate) >= new Date(from),
        );
      }
      if (to && to !== "__@_@__" && !isNaN(Date.parse(to))) {
        filtered = filtered.filter(
          (s) => new Date(s.sponsorDate) <= new Date(to),
        );
      }
      if (searchText && searchText !== "__@_@__") {
        const query = searchText.toLowerCase();
        filtered = filtered.filter(
          (s) =>
            s.memberName.toLowerCase().includes(query) ||
            s.sponsorContent.toLowerCase().includes(query) ||
            s.productName.toLowerCase().includes(query),
        );
      }

      return HttpResponse.json({
        count: filtered.length,
        sum: filtered.reduce((total, sponsor) => total + sponsor.quantity * sponsor.unitPrice, 0),
      });
    },
  ),

  // Lấy danh sách tài trợ phân trang cho quản trị viên theo mã hội viên trực tiếp
  http.get(
    "/api/Sponsor/admin/:memberCode/:pageNumber/:pageSize",
    ({ params }) => {
      if (shouldPassthrough("sponsor")) return passthrough();
      const memberCode = String(params.memberCode || "All");
      const pageNumber = Math.max(1, Number(params.pageNumber) || 1);
      const pageSize = Math.max(1, Number(params.pageSize) || 6);

      let filtered = [...sponsors];
      if (memberCode !== "All" && memberCode !== "__@_@__" && memberCode) {
        filtered = filtered.filter(
          (s) => s.memberCode.toLowerCase() === memberCode.toLowerCase(),
        );
      }
      const start = (pageNumber - 1) * pageSize;
      return HttpResponse.json(filtered.slice(start, start + pageSize));
    },
  ),

  // Lấy danh sách tài trợ theo mã hội viên, quý và năm
  http.get("/api/Sponsor/:memberCode/:quarter/:year", ({ params }) => {
    if (shouldPassthrough("sponsor")) return passthrough();
    const memberCode = String(params.memberCode || "All");
    const quarter = Number(params.quarter);
    const year = Number(params.year);

    let filtered = [...sponsors];
    if (memberCode !== "All" && memberCode) {
      filtered = filtered.filter(
        (s) =>
          s.memberCode.toLowerCase() === memberCode.toLowerCase() ||
          String(s.id) === memberCode,
      );
    }

    if (year && !isNaN(year) && year > 0) {
      filtered = filtered.filter(
        (s) => new Date(s.sponsorDate).getFullYear() === year,
      );
    }

    if (quarter >= 1 && quarter <= 4) {
      const startMonth = (quarter - 1) * 3;
      const endMonth = startMonth + 2;
      filtered = filtered.filter((s) => {
        const month = new Date(s.sponsorDate).getMonth();
        return month >= startMonth && month <= endMonth;
      });
    }

    return HttpResponse.json(filtered);
  }),

  // Lấy danh sách tài trợ theo mã hội viên và năm
  http.get("/api/Sponsor/:memberCode/:year", ({ params }) => {
    if (shouldPassthrough("sponsor")) return passthrough();
    const memberCode = String(params.memberCode || "All");
    const year = Number(params.year);

    let filtered = [...sponsors];
    if (memberCode !== "All" && memberCode) {
      filtered = filtered.filter(
        (s) =>
          s.memberCode.toLowerCase() === memberCode.toLowerCase() ||
          String(s.id) === memberCode,
      );
    }

    if (year && !isNaN(year) && year > 0) {
      filtered = filtered.filter(
        (s) => new Date(s.sponsorDate).getFullYear() === year,
      );
    }

    return HttpResponse.json(filtered);
  }),

  // Lấy chi tiết một khoản tài trợ theo mã ID hoặc mã thành viên
  http.get("/api/Sponsor/:id", ({ params }) => {
    if (shouldPassthrough("sponsor")) return passthrough();
    const rawId = String(params.id || "");
    const id = Number(rawId);
    if (!isNaN(id)) {
      const sponsor = sponsors.find((s) => s.id === id);
      if (sponsor) return HttpResponse.json(sponsor);
    }
    const filtered = sponsors.filter(
      (s) =>
        s.memberCode.toLowerCase() === rawId.toLowerCase() ||
        String(s.id) === rawId,
    );
    if (filtered.length > 0) {
      return HttpResponse.json(filtered);
    }
    return new HttpResponse(null, { status: 404, statusText: "Not Found" });
  }),
];
