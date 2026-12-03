import { http, HttpResponse, passthrough } from "msw";
import { shouldPassthrough } from "../mockConfig";
import {
  initialDocuments,
  type DocumentBackendDto,
} from "../data/document.mock";

let documents: DocumentBackendDto[] = [...initialDocuments];

// Giữ nội dung tệp đã upload để download trả đúng dữ liệu gốc trong phiên mock.
const uploadedFiles = new Map<string, File>();

// Tìm kiếm tài liệu theo tên gốc hoặc tên đầy đủ kèm phần mở rộng.
const findDocIndex = (name: string): number => {
  const query = name.toLowerCase().trim();
  return documents.findIndex((d) => {
    const dBase = d.fileName.toLowerCase().trim();
    const ext = d.fileExtension.toLowerCase().trim();
    const dFull = dBase.endsWith(ext) ? dBase : `${dBase}${ext}`;
    const dRaw = dBase.replace(/\.[^/.]+$/, "");
    return dBase === query || dFull === query || dRaw === query;
  });
};

// Khởi tạo và thiết lập các bộ bắt HTTP request cho Quản lý Tài liệu hệ thống
export const documentHandlers = [
  // Lấy danh sách tài liệu hệ thống hỗ trợ cả định dạng đối tượng và mảng tên file
  http.get("/api/Document", () => {
    if (shouldPassthrough("document")) return passthrough();
    return HttpResponse.json(
      documents.map((d) => {
        let name = d.fileName;
        const ext = d.fileExtension
          ? `.${d.fileExtension.replace(/^\.+/, "")}`
          : "";
        if (ext && name.toLowerCase().endsWith(ext.toLowerCase())) {
          name = name.slice(0, -ext.length);
        }
        return {
          fileName: name,
          filePath: d.filePath,
          fileUpload: null,
          fileExtension: ext,
        };
      }),
    );
  }),

  // Tải lên tệp tin tài liệu hệ thống qua multipart form-data
  http.post("/api/Document", async ({ request }) => {
    if (shouldPassthrough("document")) return passthrough();
    const formData = await request.formData();
    const file = formData.get("FileUpload") || formData.get("file");
    if (!(file instanceof File)) {
      return new HttpResponse("Missing FileUpload", { status: 400 });
    }

    const fullFileName = file.name;
    const dotIndex = fullFileName.lastIndexOf(".");
    const hasExtension = dotIndex > 0;
    const fileName = hasExtension
      ? fullFileName.slice(0, dotIndex)
      : fullFileName;
    const fileExtension = hasExtension ? fullFileName.slice(dotIndex) : "";
    const filePath = `/app/Documents/${fullFileName}`;

    const newDoc: DocumentBackendDto = {
      fileName,
      filePath,
      fileExtension,
      uploadDate: new Date().toISOString(),
      sizeBytes: file.size,
    };

    uploadedFiles.set(filePath, file);
    const existingIndex = documents.findIndex((doc) => doc.filePath === filePath);
    if (existingIndex !== -1) {
      documents[existingIndex] = newDoc;
    } else {
      documents.unshift(newDoc);
    }

    return new HttpResponse("Uploaded", {
      headers: { "Content-Type": "text/plain" },
      status: 200,
    });
  }),

  // Tải về tệp tin tài liệu hệ thống theo tham số tên file
  http.get("/api/Document/download", ({ request }) => {
    if (shouldPassthrough("document")) return passthrough();
    const url = new URL(request.url);
    const fileName = url.searchParams.get("fileName");
    if (!fileName) {
      return new HttpResponse("Missing fileName", { status: 400 });
    }
    const index = findDocIndex(fileName);
    if (index === -1) {
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    }
    const doc = documents[index];
    const content = uploadedFiles.get(doc.filePath);
    if (!content) {
      return new HttpResponse(
        "Không có nội dung tệp trong phiên mock. Vui lòng upload lại.",
        { status: 404 },
      );
    }

    return new HttpResponse(content, {
      headers: {
        "Content-Type": content.type || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(content.name)}"`,
      },
    });
  }),

  // Xóa tệp tin tài liệu hệ thống theo tên file
  http.delete("/api/Document", ({ request }) => {
    if (shouldPassthrough("document")) return passthrough();
    const url = new URL(request.url);
    const fileName = url.searchParams.get("fileName");
    if (!fileName) {
      return new HttpResponse("Missing fileName", { status: 400 });
    }
    const index = findDocIndex(fileName);
    if (index === -1) {
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    }
    uploadedFiles.delete(documents[index].filePath);
    documents.splice(index, 1);
    return new HttpResponse("true", {
      headers: { "Content-Type": "text/plain" },
    });
  }),
];
