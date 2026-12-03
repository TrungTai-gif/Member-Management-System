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
      joinEvents: [],
    };
    activities.unshift(newActivity);
    return HttpResponse.json(newActivity, { status: 201 });
  }),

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
