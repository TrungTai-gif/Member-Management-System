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

      return HttpResponse.json(filtered);
    },
  ),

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

  // 3. Cập nhật lịch họp: PUT /api/Meeting/:meetingId
  http.put("/api/Meeting/:meetingId", async ({ params, request }) => {
    await delay(100);
    const meetingId = Number(params.meetingId);
    const index = meetings.findIndex((m) => m.meetingId === meetingId);
    if (index === -1) {
      return new HttpResponse("Không tìm thấy cuộc họp để cập nhật", {
        status: 404,
      });
    }
    const body = (await request.json()) as Partial<Meeting>;
    meetings[index] = {
      ...meetings[index],
      meetingTitle: body.meetingTitle?.trim() || meetings[index].meetingTitle,
      meetingStart: body.meetingStart || meetings[index].meetingStart,
      meetingDuration: body.meetingDuration || meetings[index].meetingDuration,
      meetingOrganizer:
        body.meetingOrganizer?.trim() || meetings[index].meetingOrganizer,
      meetingLocation:
        body.meetingLocation?.trim() || meetings[index].meetingLocation,
      meetingAbstraction:
        body.meetingAbstraction !== undefined
          ? body.meetingAbstraction
          : meetings[index].meetingAbstraction,
      meetingType: body.meetingType || meetings[index].meetingType,
      meetingOptions: body.meetingOptions || meetings[index].meetingOptions,
    };
    return HttpResponse.json(meetings[index], { status: 200 });
  }),

  // 4. Hủy (xóa) lịch họp: DELETE /api/Meeting/:meetingId
  http.delete("/api/Meeting/:meetingId", async ({ params }) => {
    await delay(100);
    const meetingId = Number(params.meetingId);
    const index = meetings.findIndex((m) => m.meetingId === meetingId);
    if (index !== -1) {
      meetings.splice(index, 1);
    }
    return HttpResponse.json(
      { success: true, message: "Deleted" },
      { status: 200 },
    );
  }),

  // 5. Đăng ký tham gia cuộc họp: POST /api/Meeting/joinmeeting
  http.post("/api/Meeting/joinmeeting", async ({ request }) => {
    await delay(100);
    const body = (await request.json()) as JoinMeeting;
    joinMeetings.push({
      memberCode: body.memberCode,
      meetingId: Number(body.meetingId),
      registerDate: body.registerDate || new Date().toISOString(),
    });
    return HttpResponse.json({ success: true, message: "Tham gia thành công" });
  }),
];
