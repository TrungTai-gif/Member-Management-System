import { http, HttpResponse, delay } from "msw";
import { initialActivities } from "../data/activity.mock";
import type {
  ActivityBackendDto,
  ActivityMutationDto,
} from "../../utils/mapper/mapperActivity";

let activities: ActivityBackendDto[] = [...initialActivities];

const isWildcard = (val?: string | null) =>
  !val ||
  val === "*" ||
  val === "___@_@___" ||
  val === "__@_@__" ||
  val === "__@@__" ||
  val === "all" ||
  val === "All" ||
  val === "Tất cả";

const pad = (n: number) => String(n).padStart(2, "0");

// Đổi ISO sang ngày theo giờ máy (yyyy-mm-dd), cùng cách giao diện hiển thị
const toLocalDateKey = (value?: string): string => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

// Lọc theo khoảng ngày (giao nhau với [from, to]) và từ khóa tìm kiếm
const filterActivities = (
  list: ActivityBackendDto[],
  from: string,
  to: string,
  searchText?: string,
): ActivityBackendDto[] => {
  let filtered = [...list];

  if (!isWildcard(from) || !isWildcard(to)) {
    filtered = filtered.filter((item) => {
      const start = toLocalDateKey(item.eventStart || item.eventEnd);
      const end = toLocalDateKey(item.eventEnd || item.eventStart);
      if (!start) return false;
      return (!from || end >= from) && (!to || start <= to);
    });
  }

  if (!isWildcard(searchText)) {
    filtered = filtered.filter(
      (item) =>
        item.eventTitle?.toLowerCase().includes(searchText!) ||
        item.eventLocation?.toLowerCase().includes(searchText!) ||
        item.eventOrganizer?.toLowerCase().includes(searchText!),
    );
  }
  return filtered;
};

export const activityHandlers = [
  // 1. Lấy danh sách sự kiện phân trang và lọc theo ngày: GET /api/Event/events/:from/:to/:pageNumber/:pageSize
  http.get(
    "/api/Event/events/:from/:to/:pageNumber/:pageSize",
    async ({ params, request }) => {
      await delay(100);
      const url = new URL(request.url);
      const searchText = url.searchParams
        .get("searchText")
        ?.trim()
        .toLowerCase();
      const pageNumber = Math.max(1, Number(params.pageNumber) || 1);
      const pageSize = Math.max(1, Number(params.pageSize) || 6);

      const filtered = filterActivities(
        activities,
        String(params.from ?? ""),
        String(params.to ?? ""),
        searchText,
      );

      const start = (pageNumber - 1) * pageSize;
      const paginated = filtered.slice(start, start + pageSize);

      return HttpResponse.json(paginated);
    },
  ),

  // 2. Đếm số lượng sự kiện: GET /api/Event/count/:from/:to
  http.get("/api/Event/count/:from/:to", async ({ params, request }) => {
    await delay(50);
    const url = new URL(request.url);
    const searchText = url.searchParams.get("searchText")?.trim().toLowerCase();

    const filtered = filterActivities(
      activities,
      String(params.from ?? ""),
      String(params.to ?? ""),
      searchText,
    );

    return HttpResponse.json({ count: filtered.length });
  }),

  // 3. Đăng ký tham gia hoạt động: POST /api/Event/joinevent
  http.post("/api/Event/joinevent", async ({ request }) => {
    await delay(100);
    const body = (await request.json()) as any;
    const eventId = Number(body.eventId);
    const event = activities.find((e) => e.eventId === eventId);
    if (event) {
      if (!event.joinEvents) event.joinEvents = [];
      event.joinEvents.push({
        memberCode: body.memberCode || "GUEST",
        eventId,
        registerDate: new Date().toISOString(),
      });
    }
    return HttpResponse.json({ success: true, message: "Tham gia thành công" });
  }),

  // 4. Lấy hoạt động theo loại thành viên: GET /api/Event/eventbymembertype/:memberType
  http.get("/api/Event/eventbymembertype/:memberType", async () => {
    await delay(100);
    return HttpResponse.json(activities);
  }),

  // 5. Lấy chi tiết hoạt động theo ID: GET /api/Event/:id
  http.get("/api/Event/:id", async ({ params }) => {
    await delay(100);
    const id = Number(params.id);
    const found = activities.find((item) => item.eventId === id);
    if (!found) {
      return new HttpResponse("Không tìm thấy hoạt động", { status: 404 });
    }
    return HttpResponse.json(found);
  }),

  // 6. Thêm hoạt động mới: POST /api/Event
  http.post("/api/Event", async ({ request }) => {
    await delay(100);
    const body = (await request.json()) as Partial<ActivityMutationDto>;
    const nextId = Math.max(0, ...activities.map((a) => a.eventId ?? 0)) + 1;
    const newActivity: ActivityBackendDto = {
      eventId: nextId,
      eventTitle: body.eventTitle?.trim() || "Hoạt động mới",
      eventStart: body.eventStart || new Date().toISOString(),
      eventEnd: body.eventEnd || new Date().toISOString(),
      eventOrganizer: body.eventOrganizer?.trim() || "HCA",
      eventLocation: body.eventLocation?.trim() || "Văn phòng HCA",
      eventAbstraction: body.eventAbstraction?.trim() || "",
      eventOptions: body.eventOptions || [],
      externalEmails: body.externalEmails || [],
      joinEvents: [],
      fileNames: body.fileNames || [],
    };
    activities.unshift(newActivity);
    return HttpResponse.json(newActivity, { status: 201 });
  }),

  // 7. Lấy danh sách file đính kèm: GET /api/Event/:eventId/files
  http.get("/api/Event/:eventId/files", async ({ params }) => {
    await delay(50);
    const id = Number(params.eventId);
    const found = activities.find((item) => item.eventId === id);
    if (!found) {
      return new HttpResponse("Không tìm thấy hoạt động", { status: 404 });
    }
    return HttpResponse.json(found.fileNames ?? []);
  }),

  // 8. Upload file đính kèm: POST /api/Event/:eventId/files
  http.post("/api/Event/:eventId/files", async ({ params, request }) => {
    await delay(50);
    const id = Number(params.eventId);
    const found = activities.find((item) => item.eventId === id);
    if (!found) {
      return new HttpResponse("Không tìm thấy hoạt động", { status: 404 });
    }
    const formData = await request.formData();
    const uploadedNames: string[] = [];
    formData.forEach((value) => {
      if (
        typeof value === "object" &&
        value !== null &&
        "name" in value &&
        typeof (value as File).name === "string" &&
        (value as File).name
      ) {
        uploadedNames.push((value as File).name);
      }
    });
    found.fileNames = Array.from(
      new Set([...(found.fileNames ?? []), ...uploadedNames]),
    );
    return HttpResponse.json(found.fileNames, { status: 200 });
  }),

  // 9. Tải file đính kèm: GET /api/Event/download/:eventId/:fileName
  http.get("/api/Event/download/:eventId/:fileName", async ({ params }) => {
    await delay(50);
    const id = Number(params.eventId);
    const fileName = decodeURIComponent(String(params.fileName ?? ""));
    const found = activities.find((item) => item.eventId === id);
    if (!found || !found.fileNames?.includes(fileName)) {
      return new HttpResponse("Không tìm thấy tệp", { status: 404 });
    }
    return new HttpResponse(new Blob([`Mock file: ${fileName}`]), {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  }),

  // 10. Xóa file đính kèm: DELETE /api/Event/:eventId/files/:fileName
  http.delete("/api/Event/:eventId/files/:fileName", async ({ params }) => {
    await delay(50);
    const id = Number(params.eventId);
    const fileName = decodeURIComponent(String(params.fileName ?? ""));
    const found = activities.find((item) => item.eventId === id);
    if (!found) {
      return new HttpResponse("Không tìm thấy hoạt động", { status: 404 });
    }
    found.fileNames = (found.fileNames ?? []).filter((name) => name !== fileName);
    return HttpResponse.json(found.fileNames, { status: 200 });
  }),

  // 11. Check-in thành viên: POST /api/Event/:eventId/check-in/:memberCode
  http.post(
    "/api/Event/:eventId/check-in/:memberCode",
    async ({ params, request }) => {
      await delay(50);
      const id = Number(params.eventId);
      const memberCode = String(params.memberCode ?? "");
      const status =
        new URL(request.url).searchParams.get("status") || "Attended";
      const found = activities.find((item) => item.eventId === id);
      if (!found) {
        return new HttpResponse("Không tìm thấy hoạt động", { status: 404 });
      }
      const now = new Date().toISOString();
      if (!found.joinEvents) found.joinEvents = [];
      const existing = found.joinEvents.find((j) => j.memberCode === memberCode);
      if (existing) {
        existing.status = status;
        if (status.toLowerCase() === "attended") {
          existing.checkedInAt = now;
        }
      } else {
        found.joinEvents.push({
          memberCode,
          eventId: id,
          registerDate: now,
          status,
          checkedInAt: status.toLowerCase() === "attended" ? now : null,
        });
      }
      return HttpResponse.json({
        memberCode,
        status,
        checkedInAt: status.toLowerCase() === "attended" ? now : null,
      });
    },
  ),

  // 12. Gửi thư mời sự kiện: POST /api/Event/:eventId/send-invitations
  http.post(
    "/api/Event/:eventId/send-invitations",
    async ({ params, request }) => {
      await delay(50);
      const id = Number(params.eventId);
      const found = activities.find((item) => item.eventId === id);
      if (!found) {
        return new HttpResponse("Không tìm thấy hoạt động", { status: 404 });
      }
      const body = (await request.json().catch(() => ({}))) as {
        externalEmails?: string[];
      };
      const emails = Array.isArray(body.externalEmails)
        ? body.externalEmails
        : [];
      found.externalEmails = Array.from(
        new Set([...(found.externalEmails ?? []), ...emails]),
      );
      found.externalEmailsNotified = Array.from(
        new Set([...(found.externalEmailsNotified ?? []), ...emails]),
      );
      return HttpResponse.json({
        targetId: id,
        targetType: "Event",
        totalTargeted: emails.length,
        sentCount: emails.length,
        skippedOrFailedCount: 0,
        details: emails.map((email) => ({
          email,
          success: true,
          message: "Đã gửi thư mời",
        })),
      });
    },
  ),

  // 13. Điểm danh bằng mã QR: POST /api/Event/:eventId/check-in-qr
  http.post("/api/Event/:eventId/check-in-qr", async ({ params, request }) => {
    await delay(50);
    const id = Number(params.eventId);
    const found = activities.find((item) => item.eventId === id);
    if (!found) {
      return HttpResponse.json(
        { message: "Không tìm thấy hoạt động." },
        { status: 404 },
      );
    }
    const body = (await request.json().catch(() => ({}))) as {
      qrToken?: string;
    };
    const token = String(body.qrToken || "").trim();
    if (!token || token.toUpperCase() === "INVALID") {
      return HttpResponse.json(
        { message: "Mã QR không hợp lệ hoặc không thuộc sự kiện này." },
        { status: 400 },
      );
    }
    const now = new Date().toISOString();
    if (!found.joinEvents) found.joinEvents = [];
    const existing = found.joinEvents.find(
      (j) => j.memberCode?.toLowerCase() === token.toLowerCase(),
    );
    if (existing && existing.checkedInAt) {
      return HttpResponse.json({
        success: true,
        alreadyCheckedIn: true,
        eventId: id,
        eventTitle: found.eventTitle,
        participantKey: existing.memberCode,
        participantName: existing.memberCode,
        memberTypeLabel: "Hội viên",
        checkedInAt: existing.checkedInAt,
        checkedInBy: "Ban chấp hành",
        message: "Người tham dự đã được điểm danh trước đó.",
      });
    }
    if (existing) {
      existing.status = "Attended";
      existing.checkedInAt = now;
    } else {
      found.joinEvents.push({
        memberCode: token,
        eventId: id,
        registerDate: now,
        status: "Attended",
        checkedInAt: now,
      });
    }
    return HttpResponse.json({
      success: true,
      alreadyCheckedIn: false,
      eventId: id,
      eventTitle: found.eventTitle,
      participantKey: token,
      participantName: `Hội viên ${token}`,
      memberTypeLabel: "Khách hàng doanh nghiệp",
      checkedInAt: now,
      checkedInBy: "Admin",
      message: "Điểm danh thành công.",
    });
  }),

  // 14. Điểm danh khách ngoài theo email: POST /api/Event/:eventId/external-guests/check-in
  http.post(
    "/api/Event/:eventId/external-guests/check-in",
    async ({ params, request }) => {
      await delay(50);
      const id = Number(params.eventId);
      const found = activities.find((item) => item.eventId === id);
      if (!found) {
        return HttpResponse.json(
          { message: "Không tìm thấy hoạt động." },
          { status: 404 },
        );
      }
      const body = (await request.json().catch(() => ({}))) as {
        email?: string;
        fullName?: string;
        phone?: string;
      };
      const now = new Date().toISOString();
      return HttpResponse.json({
        memberCode: body.email || "GUEST",
        memberName: body.fullName || body.email || "Khách ngoài",
        memberType: "Khách ngoài",
        email: body.email || "",
        phone: body.phone || "",
        status: "Attended",
        checkedInAt: now,
        checkedInBy: "Admin",
        isExternal: true,
      });
    },
  ),

  // 7. Cập nhật hoạt động: PUT /api/Event/:id
  http.put("/api/Event/:id", async ({ params, request }) => {
    await delay(100);
    const id = Number(params.id);
    const index = activities.findIndex((item) => item.eventId === id);
    if (index === -1) {
      return new HttpResponse("Không tìm thấy hoạt động để cập nhật", {
        status: 404,
      });
    }
    const body = (await request.json()) as Partial<ActivityMutationDto>;
    activities[index] = {
      ...activities[index],
      eventTitle: body.eventTitle?.trim() || activities[index].eventTitle,
      eventStart: body.eventStart || activities[index].eventStart,
      eventEnd: body.eventEnd || activities[index].eventEnd,
      eventOrganizer:
        body.eventOrganizer?.trim() || activities[index].eventOrganizer,
      eventLocation:
        body.eventLocation?.trim() || activities[index].eventLocation,
      eventAbstraction:
        body.eventAbstraction !== undefined
          ? body.eventAbstraction
          : activities[index].eventAbstraction,
      eventOptions: body.eventOptions || activities[index].eventOptions,
      externalEmails:
        body.externalEmails !== undefined
          ? body.externalEmails
          : activities[index].externalEmails,
    };
    return HttpResponse.json(activities[index], { status: 200 });
  }),

  // 8. Xóa hoạt động: DELETE /api/Event/:id
  http.delete("/api/Event/:id", async ({ params }) => {
    await delay(100);
    const id = Number(params.id);
    const index = activities.findIndex((item) => item.eventId === id);
    if (index !== -1) {
      activities.splice(index, 1);
    }
    return HttpResponse.json(
      { success: true, message: "Deleted" },
      { status: 200 },
    );
  }),
];
