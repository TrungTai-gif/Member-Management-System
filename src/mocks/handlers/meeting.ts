import { http, HttpResponse, delay } from "msw";
import { initialMeetings, initialJoinMeetings } from "../data/meeting.mock";
import type { Meeting, JoinMeeting } from "../../services/generated";

let meetings: Meeting[] = [...initialMeetings];
let joinMeetings: JoinMeeting[] = [...initialJoinMeetings];

export const meetingHandlers = [
  // 1. Lấy danh sách cuộc họp theo tháng/năm/loại: GET /api/Meeting/:month/:year/:memberCode/:type
  http.get(
    "/api/Meeting/:month/:year/:memberCode/:type",
    async ({ params }) => {
      await delay(100);
      const month = Number(params.month);
      const year = Number(params.year);
      const type = String(params.type);

      let filtered = [...meetings];

      if (type && type !== "All" && type !== "all") {
        filtered = filtered.filter((m) => m.meetingType === type);
      }

      if (month && year) {
        filtered = filtered.filter((m) => {
          if (!m.meetingStart) return false;
          const d = new Date(m.meetingStart);
          return d.getFullYear() === year && d.getMonth() + 1 === month;
        });
      }

      return HttpResponse.json(
        filtered.map((m) => ({
          ...m,
          joinMeetings:
            m.joinMeetings ??
            joinMeetings.filter((j) => j.meetingId === m.meetingId),
        })),
      );
    },
  ),

  // 2. Đăng ký tham gia cuộc họp: POST /api/Meeting/joinmeeting
  http.post("/api/Meeting/joinmeeting", async ({ request }) => {
    await delay(100);
    const body = (await request.json()) as JoinMeeting;
    const meetingId = Number(body.meetingId);
    const existing = joinMeetings.find(
      (j) => j.meetingId === meetingId && j.memberCode === body.memberCode,
    );
    const nextStatus = body.status || "Confirmed";
    if (existing) {
      existing.status = nextStatus;
      existing.registerDate = body.registerDate || existing.registerDate;
    } else {
      joinMeetings.push({
        memberCode: body.memberCode,
        meetingId,
        registerDate: body.registerDate || new Date().toISOString(),
        status: nextStatus,
      });
    }
    return HttpResponse.json({ success: true, message: "Tham gia thành công" });
  }),

  // 3. Cập nhật trạng thái tham dự: PUT /api/Meeting/:meetingId/attendance/:memberCode
  http.put(
    "/api/Meeting/:meetingId/attendance/:memberCode",
    async ({ params, request }) => {
      await delay(50);
      const meetingId = Number(params.meetingId);
      const memberCode = String(params.memberCode ?? "");
      const status =
        new URL(request.url).searchParams.get("status") || "Confirmed";
      const existing = joinMeetings.find(
        (j) => j.meetingId === meetingId && j.memberCode === memberCode,
      );
      if (existing) {
        existing.status = status;
      } else {
        joinMeetings.push({
          memberCode,
          meetingId,
          registerDate: new Date().toISOString(),
          status,
        });
      }
      return HttpResponse.json({
        memberCode,
        status,
      });
    },
  ),

  // 4. Lấy chi tiết cuộc họp theo ID: GET /api/Meeting/:meetingId
  http.get("/api/Meeting/:meetingId", async ({ params }) => {
    await delay(50);
    const meetingId = Number(params.meetingId);
    const found = meetings.find((m) => m.meetingId === meetingId);
    if (!found) {
      return new HttpResponse("Không tìm thấy lịch", { status: 404 });
    }
    return HttpResponse.json({
      ...found,
      joinMeetings:
        found.joinMeetings ??
        joinMeetings.filter((j) => j.meetingId === found.meetingId),
    });
  }),

  // 2. Thêm mới lịch họp: POST /api/Meeting
  http.post("/api/Meeting", async ({ request }) => {
    await delay(100);
    const body = (await request.json()) as Partial<Meeting>;
    const nextId =
      Math.max(0, ...meetings.map((m) => m.meetingId || 0)) + 1;
    const newMeeting: Meeting = {
      meetingId: nextId,
      meetingTitle: body.meetingTitle?.trim() || "Cuộc họp mới",
      meetingStart: body.meetingStart || new Date().toISOString(),
      meetingDuration: body.meetingDuration || 60,
      meetingOrganizer: body.meetingOrganizer?.trim() || "Ban Thư ký HCA",
      meetingLocation: body.meetingLocation?.trim() || "Văn phòng HCA",
      meetingAbstraction: body.meetingAbstraction?.trim() || "",
      meetingType: body.meetingType || "meeting",
      meetingOptions: body.meetingOptions || [],
    };
    meetings.unshift(newMeeting);
    return HttpResponse.json(newMeeting, { status: 201 });
  }),

  // 3. Cập nhật lịch họp: PUT /api/Meeting/:meetingId (chỉ cho phép khi Chưa diễn ra)
  http.put("/api/Meeting/:meetingId", async ({ params, request }) => {
    await delay(100);
    const meetingId = Number(params.meetingId);
    const index = meetings.findIndex((m) => m.meetingId === meetingId);
    if (index === -1) {
      return HttpResponse.json(
        { message: `Không tìm thấy lịch #${meetingId}.` },
        { status: 404 },
      );
    }
    const existing = meetings[index];
    if (existing.meetingStart && new Date(existing.meetingStart) <= new Date()) {
      return HttpResponse.json(
        { message: "Lịch đã bắt đầu hoặc đã kết thúc, không thể chỉnh sửa." },
        { status: 400 },
      );
    }
    const body = (await request.json()) as Partial<Meeting>;
    const mergedOptions = Array.from(
      new Set([...(existing.meetingOptions ?? []), ...(body.meetingOptions ?? [])]),
    );
    meetings[index] = {
      ...existing,
      meetingTitle: body.meetingTitle?.trim() || existing.meetingTitle,
      meetingStart: body.meetingStart || existing.meetingStart,
      meetingDuration: body.meetingDuration || existing.meetingDuration,
      meetingOrganizer:
        body.meetingOrganizer?.trim() || existing.meetingOrganizer,
      meetingLocation:
        body.meetingLocation?.trim() || existing.meetingLocation,
      meetingAbstraction:
        body.meetingAbstraction !== undefined
          ? body.meetingAbstraction
          : existing.meetingAbstraction,
      meetingType: body.meetingType || existing.meetingType,
      meetingOptions: mergedOptions,
      scheduleUpdatedAt: new Date().toISOString(),
    };
    return HttpResponse.json(meetings[index], { status: 200 });
  }),

  // 8. Hủy (xóa) lịch họp: DELETE /api/Meeting/:meetingId (chỉ cho phép khi Chưa diễn ra)
  http.delete("/api/Meeting/:meetingId", async ({ params }) => {
    await delay(100);
    const meetingId = Number(params.meetingId);
    const index = meetings.findIndex((m) => m.meetingId === meetingId);
    if (index === -1) {
      return HttpResponse.json(
        { message: `Không tìm thấy lịch #${meetingId}.` },
        { status: 404 },
      );
    }
    const existing = meetings[index];
    if (existing.meetingStart && new Date(existing.meetingStart) <= new Date()) {
      return HttpResponse.json(
        { message: "Lịch đã bắt đầu hoặc đã kết thúc, không thể hủy." },
        { status: 400 },
      );
    }
    meetings.splice(index, 1);
    return HttpResponse.json(
      {
        msg: "Deleted",
        meetingId,
        meetingTitle: existing.meetingTitle,
        meetingType: existing.meetingType,
        appNotifiedCount: (existing.meetingOptions ?? []).filter((x) => !x.includes("@")).length,
        externalEmailSentCount: (existing.meetingOptions ?? []).filter((x) => x.includes("@")).length,
        externalEmailFailedCount: 0,
        externalEmailsNotified: (existing.meetingOptions ?? []).filter((x) => x.includes("@")),
      },
      { status: 200 },
    );
  }),
];
