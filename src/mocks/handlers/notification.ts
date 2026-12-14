import { http, HttpResponse, passthrough } from "msw";
import { shouldPassthrough } from "../mockConfig";
import {
  initialNotifications,
  type NotificationBackendDto,
} from "../data/notification.mock";

let notifications: NotificationBackendDto[] = [...initialNotifications];

// Khởi tạo và thiết lập các bộ bắt HTTP request cho Quản lý Thông báo và Hàng đợi Gửi email
export const notificationHandlers = [
  // Lấy danh sách log người nhận và trạng thái xác nhận tham gia theo ID thông báo (đặt trước route phân trang)
  http.get("/api/Notification/:id/recipients", ({ params, request }) => {
    if (shouldPassthrough("notification")) return passthrough();
    const id = Number(params.id);
    const item = notifications.find((n) => n.id === id);
    if (!item) return HttpResponse.json([]);

    const statusFilter = new URL(request.url).searchParams
      .get("status")
      ?.trim()
      .toLowerCase();
    const logs = (item.recipientIds || []).map((code, index) => ({
      id: id * 1000 + index + 1,
      notificationId: id,
      recipientCode: code,
      recipientName: code,
      email: `${code.toLowerCase()}@example.test`,
      isExternal: false,
      status: item.status === "Sent" ? "Sent" : "Pending",
      errorMessage: null,
      attemptCount: item.status === "Sent" ? 1 : 0,
      provider: "Gmail",
      sentAt: item.sendAt || item.createdDate,
      participationStatus: "Unconfirmed",
      participationRespondedAt: null,
    }));

    if (!statusFilter) return HttpResponse.json(logs);
    return HttpResponse.json(
      logs.filter((log) => log.status.toLowerCase() === statusFilter),
    );
  }),

  // Gửi lại các email thất bại của thông báo
  http.post("/api/Notification/:id/retry-failed", () => {
    if (shouldPassthrough("notification")) return passthrough();
    return HttpResponse.json(true, { status: 200 });
  }),

  // Lấy danh sách thông báo phân trang và lọc theo khoảng ngày, từ khóa tìm kiếm
  http.get("/api/Notification/:pageNumber/:pageSize", ({ params, request }) => {
    if (shouldPassthrough("notification")) return passthrough();
    const pageNumber = Math.max(1, Number(params.pageNumber) || 1);
    const pageSize = Math.max(1, Number(params.pageSize) || 10);

    const url = new URL(request.url);
    const fromDate = url.searchParams.get("fromDate");
    const toDate = url.searchParams.get("toDate");
    const searchText = url.searchParams.get("searchText");

    let filtered = [...notifications];

    if (fromDate && !isNaN(Date.parse(fromDate))) {
      filtered = filtered.filter(
        (n) => new Date(n.createdDate) >= new Date(fromDate),
      );
    }
    if (toDate && !isNaN(Date.parse(toDate))) {
      filtered = filtered.filter(
        (n) => new Date(n.createdDate) <= new Date(toDate),
      );
    }

    if (searchText && searchText !== "__@_@__" && searchText.trim() !== "") {
      const query = searchText.trim().toLowerCase();
      filtered = filtered.filter(
        (n) =>
          n.title.toLowerCase().includes(query) ||
          n.content.toLowerCase().includes(query),
      );
    }

    filtered.sort(
      (a, b) =>
        new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime(),
    );

    const start = (pageNumber - 1) * pageSize;
    const paginated = filtered.slice(start, start + pageSize).map((n) => ({
      ...n,
      createdAt: n.createdAt || n.createdDate,
      createdDate: n.createdDate || n.createdAt,
      creator: n.creator || "Nguyễn Văn Admin",
      programCode: n.programCode ?? null,
    }));
    return HttpResponse.json(paginated);
  }),

  // Lấy chi tiết thông báo theo mã ID
  http.get("/api/Notification/:id", ({ params }) => {
    if (shouldPassthrough("notification")) return passthrough();
    const id = Number(params.id);
    const item = notifications.find((n) => n.id === id);
    if (!item)
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    return HttpResponse.json({
      ...item,
      createdAt: item.createdAt || item.createdDate,
      createdDate: item.createdDate || item.createdAt,
      creator: item.creator || "Nguyễn Văn Admin",
      programCode: item.programCode ?? null,
    });
  }),

  // Tạo mới thông báo và lập lịch gửi email
  http.post("/api/Notification", async ({ request }) => {
    if (shouldPassthrough("notification")) return passthrough();
    const body = (await request.json()) as any;
    const nextId =
      notifications.length > 0
        ? Math.max(...notifications.map((n) => n.id)) + 1
        : 1;
    const now = new Date().toISOString();

    const newNotification: NotificationBackendDto = {
      id: nextId,
      title: String(body.title || "").trim(),
      content: String(body.content || "").trim(),
      channel: (body.channel as any) || "email",
      status: body.status || "Pending",
      recipientIds: Array.isArray(body.recipientIds) ? body.recipientIds : [],
      externalEmails: Array.isArray(body.externalEmails)
        ? body.externalEmails
        : [],
      createdDate: body.createdAt || now,
      createdAt: body.createdAt || now,
      sendAt: body.sendAt || now,
      creator: body.creator || "Nguyễn Văn Admin",
      programCode: body.programCode || null,
    };

    notifications.unshift(newNotification);
    return HttpResponse.json(newNotification, { status: 200 });
  }),

  // Cập nhật thông tin thông báo theo mã ID (chỉ cho phép khi đang Pending)
  http.put("/api/Notification/:id", async ({ params, request }) => {
    if (shouldPassthrough("notification")) return passthrough();
    const id = Number(params.id);
    const body = (await request.json()) as Partial<NotificationBackendDto>;
    const index = notifications.findIndex((n) => n.id === id);
    if (index === -1)
      return HttpResponse.json(
        { message: `Không tìm thấy thông báo #${id}.` },
        { status: 404 },
      );

    const existing = notifications[index];
    if (existing.status.trim().toLowerCase() !== "pending") {
      return HttpResponse.json(
        { message: "Chỉ được phép chỉnh sửa thông báo ở trạng thái Chờ gửi (Pending)." },
        { status: 400 },
      );
    }

    notifications[index] = {
      ...existing,
      title: body.title !== undefined ? body.title : existing.title,
      content: body.content !== undefined ? body.content : existing.content,
      creator: body.creator !== undefined ? body.creator : existing.creator,
      programCode:
        body.programCode !== undefined ? body.programCode : existing.programCode,
      channel: body.channel || existing.channel,
      recipientIds: body.recipientIds || existing.recipientIds,
      externalEmails:
        body.externalEmails !== undefined
          ? body.externalEmails
          : existing.externalEmails,
      sendAt: body.sendAt || existing.sendAt,
    };

    return HttpResponse.json(notifications[index]);
  }),

  // Xóa thông báo theo mã ID (chỉ cho phép khi đang Pending)
  http.delete("/api/Notification/:id", ({ params }) => {
    if (shouldPassthrough("notification")) return passthrough();
    const id = Number(params.id);
    const index = notifications.findIndex((n) => n.id === id);
    if (index === -1)
      return HttpResponse.json(
        { message: `Không tìm thấy thông báo #${id}.` },
        { status: 404 },
      );
    if (notifications[index].status.trim().toLowerCase() !== "pending") {
      return HttpResponse.json(
        { message: "Chỉ được phép xóa thông báo ở trạng thái Chờ gửi (Pending)." },
        { status: 400 },
      );
    }
    notifications.splice(index, 1);
    return HttpResponse.json(true, { status: 200 });
  }),
];
