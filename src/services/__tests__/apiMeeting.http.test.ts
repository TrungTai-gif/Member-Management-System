import {
  cancelMeeting, createMeeting, getAttendees, getCountMember, getListMember,
  getListMeeting, getMeetingDetail, getMeetings, joinMeeting, updateMeeting, updateMeetingAttendance,
} from "../apiMeeting";
import type { Meeting, MeetingFormValues } from "../../types/typesMeeting";
import { createMockResponse } from "../../utils/testHelpers";
import { toast } from "../../utils/toast";

jest.mock("../../utils/toast", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const dto = { meetingId: 1, meetingTitle: "Họp định kỳ", meetingStart: "2026-11-29T03:00:00.000Z", meetingDuration: 60, meetingOrganizer: "Nguyễn An", meetingLocation: "Hội trường", meetingAbstraction: "Nội dung", meetingType: "meeting", meetingOptions: ["DV001", "outside@example.test"], joinMeetings: [] };
const values: MeetingFormValues = { host: " Nguyễn An ", title: " Họp định kỳ ", programCode: "CT001", content: " Nội dung ", location: " Hội trường ", startHour: "10", startMinute: "00", startDate: "2026-11-29", endHour: "11", endMinute: "00", endDate: "2026-11-29", attendeeIds: ["DV001"], extraEmails: [{ checked: true, value: " outside@example.test " }, { checked: false, value: "unchecked@example.test" }] };
const previous: Meeting = { id: "7", type: "event", host: "Nguyễn An", title: "Họp", content: "Nội dung", location: "Hội trường", start: dto.meetingStart, end: "2026-11-29T04:00:00Z", attendeeIds: ["DV001"], extraEmails: [] };
const member = { loginCode: "DV001", memberName: "Công ty Việt An", email: "an@example.test", memberType: "Enterprise", field: "LV01", market: null, targetCustomers: "", size: "50-100" };
const originalFetch = global.fetch;
beforeEach(() => { jest.clearAllMocks(); global.fetch = jest.fn().mockRejectedValue(new Error("Unexpected fetch")); });
afterEach(() => { global.fetch = originalFetch; jest.restoreAllMocks(); });

test("lịch tháng lấy cả hai loại, map đúng ID/type và thời lượng", async () => {
  const fetchMock = jest.fn().mockImplementation((url: string) => Promise.resolve(createMockResponse({ body: url.endsWith("/event") ? [{ ...dto, meetingId: 2, meetingType: "event" }] : [dto] })));
  global.fetch = fetchMock;
  const items = await getMeetings(11, 2026);
  expect(items).toHaveLength(2);
  expect(items).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: "1", type: "meeting", title: "Họp định kỳ", start: dto.meetingStart, end: "2026-11-29T04:00:00.000Z", attendeeIds: ["DV001"], extraEmails: ["outside@example.test"] }),
    expect.objectContaining({ id: "2", type: "event" }),
  ]));
  expect(fetchMock.mock.calls.map(([url]) => url).sort()).toEqual(["/api/Meeting/11/2026/All/event", "/api/Meeting/11/2026/All/meeting"]);
});

test("lọc một loại chỉ gọi đúng loại đó", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: [{ ...dto, meetingType: "event" }] }));
  global.fetch = fetchMock;
  await expect(getMeetings(11, 2026, "event")).resolves.toMatchObject([{ type: "event" }]);
  expect(fetchMock).toHaveBeenCalledWith("/api/Meeting/11/2026/All/event", expect.objectContaining({ method: "GET" }));
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test.each([{ items: [] }, "invalid-list", false])("month list rejects a non-array response %j", async body => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getListMeeting({ month: 11, year: 2026, type: "meeting" })).rejects.toThrow(/không hợp lệ/);
});

test.each([{ body: null }, { status: 204 }])("month list preserves the empty response convention %j", async response => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse(response));
  await expect(getListMeeting({ month: 11, year: 2026, type: "meeting" })).resolves.toEqual([]);
});

test("lịch theo mã thành viên encode mã đúng trong route", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: [] }));
  global.fetch = fetchMock;
  await expect(getListMeeting({ month: 11, year: 2026, type: "meeting", memberCode: "DV/01" })).resolves.toEqual([]);
  expect(fetchMock.mock.calls[0][0]).toBe("/api/Meeting/11/2026/DV%2F01/meeting");
});

test("một loại lịch lỗi không trả loại còn lại như lịch đầy đủ", async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce(createMockResponse({ body: [dto] }))
    .mockResolvedValueOnce(createMockResponse({ status: 500 }));
  await expect(getMeetings(11, 2026)).rejects.toMatchObject({ status: 500 });
});

test("DTO không có ngày không được tự dựng lịch với ngày hôm nay", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [{ ...dto, meetingStart: undefined }] }));
  await expect(getMeetings(11, 2026, "meeting")).rejects.toThrow();
});

test("member list/count dùng cùng điều kiện, count không bị giới hạn bởi trang", async () => {
  const fetchMock = jest.fn().mockImplementation((url: string) => Promise.resolve(createMockResponse({ body: url.includes("/count/") ? { count: 42 } : [member] })));
  global.fetch = fetchMock;
  const query = { memberType: 2, field: " LV01 ", searchText: " Việt & An ", pageNumber: 3, pageSize: 6 };
  await expect(getListMember(query)).resolves.toEqual([member]);
  await expect(getCountMember(query)).resolves.toBe(42);
  const urls = fetchMock.mock.calls.map(([url]) => new URL(url, window.location.origin));
  expect(urls.map((url) => decodeURIComponent(url.pathname))).toEqual([
    "/api/Search/2/LV01/___@_@___/___@_@___/___@_@___/3/6",
    "/api/Search/count/2/LV01/___@_@___/___@_@___/___@_@___/3/6",
  ]);
  expect(urls.map((url) => url.searchParams.get("searchText"))).toEqual(["Việt & An", "Việt & An"]);
});

test.each([
  { body: 0, expected: 0 }, { body: 42, expected: 42 },
  { body: { count: 0 }, expected: 0 }, { body: { count: 42 }, expected: 42 },
])("member count nhận đúng $body", async ({ body, expected }) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getCountMember()).resolves.toBe(expected);
});

test.each([null, {}, { count: "42" }])("member count sai dạng %j không được thành tổng giả", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(getCountMember()).rejects.toThrow();
});

test("getAttendees giữ giới hạn hiện có và map mã/tên/email với field nullable", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: [member] }));
  global.fetch = fetchMock;
  await expect(getAttendees()).resolves.toEqual([{
    id: "DV001", code: "DV001", name: "Công ty Việt An", email: "an@example.test", memberType: "Enterprise", field: "LV01", market: "", targetCustomer: "", scale: "50-100",
  }]);
  const url = new URL(fetchMock.mock.calls[0][0], window.location.origin);
  expect(url.pathname).toMatch(/\/1\/1000$/);
  expect(url.searchParams.get("searchText")).toBe("___@_@___");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test.each([
  { name: "month", call: (signal: AbortSignal) => getMeetings(11, 2026, undefined, signal) },
  { name: "list", call: (signal: AbortSignal) => getListMeeting({ month: 11, year: 2026, type: "meeting", signal }) },
  { name: "members", call: (signal: AbortSignal) => getListMember({ signal }) },
  { name: "count", call: (signal: AbortSignal) => getCountMember({ signal }) },
  { name: "attendees", call: (signal: AbortSignal) => getAttendees(signal) },
])("$name đã hủy không gửi request hoặc phát Toast lỗi", async ({ call }) => {
  const controller = new AbortController();
  controller.abort();
  await expect(call(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect(global.fetch).not.toHaveBeenCalled();
  expect(toast.error).not.toHaveBeenCalled();
});

const mutations = [
  { name: "create", call: () => createMeeting(values, "meeting"), path: "/api/Meeting", method: "POST" },
  { name: "update", call: () => updateMeeting("7", values, previous), path: "/api/Meeting/7", method: "PUT" },
  { name: "cancel", call: () => cancelMeeting("7", "Họp"), path: "/api/Meeting/7", method: "DELETE" },
];

describe.each(mutations)("Meeting $name", ({ call, path, method }) => {
  test("false không được phát Toast thành công", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
    await expect(call()).rejects.toThrow();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  test("204 gửi đúng method/URL và vẫn thành công", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
    global.fetch = fetchMock;
    await expect(call()).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(path, expect.objectContaining({ method }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  test("HTTP 500 được trả về nơi gọi", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 500 }));
    await expect(call()).rejects.toMatchObject({ status: 500 });
    expect(toast.success).not.toHaveBeenCalled();
  });
});

test("POST gửi đúng thời lượng, ngày và những người thực sự được chọn", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: dto }));
  global.fetch = fetchMock;
  await createMeeting(values, "meeting");
  const body = JSON.parse(fetchMock.mock.calls[0][1].body);
  expect(body).toMatchObject({ meetingId: 0, meetingTitle: "Họp định kỳ", meetingDuration: 60, meetingOrganizer: "Nguyễn An", meetingLocation: "Hội trường", meetingAbstraction: "Nội dung", meetingType: "meeting", meetingOptions: ["DV001", "outside@example.test"] });
  expect(new Date(body.meetingStart).getHours()).toBe(10);
  expect(new Date(body.meetingStart).getDate()).toBe(29);
});

test("PUT giữ đúng ID và loại lịch cũ", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: dto }));
  global.fetch = fetchMock;
  await updateMeeting("7", values, previous);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ meetingId: 7, meetingType: "event", meetingOptions: ["DV001", "outside@example.test"] });
});

test("đăng ký tham gia gửi đúng payload qua endpoint joinmeeting", async () => {
  const join = { memberCode: "DV001", meetingId: 7, registerDate: "2026-11-29T03:00:00Z" };
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: true }));
  global.fetch = fetchMock;
  await expect(joinMeeting(join)).resolves.toBe(true);
  expect(fetchMock).toHaveBeenCalledWith("/api/Meeting/joinmeeting", expect.objectContaining({ method: "POST", body: JSON.stringify(join) }));
});

test("đăng ký tham gia giữ lỗi HTTP thay vì trả thành công", async () => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 400 }));
  await expect(joinMeeting({ memberCode: "DV001", meetingId: 7 })).rejects.toMatchObject({ status: 400 });
});

test("getMeetingDetail gọi GET /api/Meeting/{id} và map JoinMeeting.status (Declined / Pending / Confirmed)", async () => {
  global.fetch = jest.fn().mockResolvedValueOnce(
    createMockResponse({
      body: {
        ...dto,
        meetingId: 42,
        meetingOptions: ["DV001", "DV002", "DV003"],
        joinMeetings: [
          { memberCode: "DV001", meetingId: 42, status: "Confirmed" },
          { memberCode: "DV002", meetingId: 42, status: "Declined" },
          { memberCode: "DV003", meetingId: 42, status: "Pending" },
        ],
      },
    }),
  );
  const detail = await getMeetingDetail("42");
  expect(detail?.confirms).toEqual({
    DV001: "joined",
    DV002: "declined",
    DV003: "pending",
  });

  global.fetch = jest.fn().mockResolvedValueOnce(createMockResponse({ status: 404 }));
  await expect(getMeetingDetail("999")).resolves.toBeNull();
});

test("updateMeetingAttendance gửi PUT /api/Meeting/{id}/attendance/{memberCode}?status=...", async () => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: { memberCode: "DV001", status: "Declined" } }));
  global.fetch = fetchMock;
  await updateMeetingAttendance("7", "DV001", "declined");
  const url = new URL(fetchMock.mock.calls[0][0], window.location.origin);
  expect(url.pathname).toBe("/api/Meeting/7/attendance/DV001");
  expect(url.searchParams.get("status")).toBe("Declined");
  expect(fetchMock.mock.calls[0][1].method).toBe("PUT");
});

test.each([
  { status: 400, msg: "Lịch đã diễn ra hoặc kết thúc, không thể chỉnh sửa." },
  { status: 404, msg: "Không tìm thấy lịch họp #999." },
])("PUT lỗi $status hiển thị nguyên văn error.message từ BE", async ({ status, msg }) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status, body: { message: msg } }));
  await expect(updateMeeting("7", values, previous)).rejects.toMatchObject({ status, message: msg });
  expect(toast.error).toHaveBeenCalledWith(msg);
});

test.each([
  { status: 400, msg: "Lịch đã bắt đầu, không thể hủy." },
  { status: 404, msg: "Không tìm thấy lịch họp #999." },
])("DELETE lỗi $status hiển thị nguyên văn error.message từ BE", async ({ status, msg }) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status, body: { message: msg } }));
  await expect(cancelMeeting("7", "Họp")).rejects.toMatchObject({ status, message: msg });
  expect(toast.error).toHaveBeenCalledWith(msg);
});

test("DELETE nhận MeetingDeleteResult vẫn thành công", async () => {
  global.fetch = jest.fn().mockResolvedValue(
    createMockResponse({ status: 200, body: { msg: "Deleted", meetingId: 7, appNotifiedCount: 2, externalEmailSentCount: 1 } }),
  );
  await expect(cancelMeeting("7", "Họp")).resolves.toBeUndefined();
  expect(toast.success).toHaveBeenCalledWith("Đã hủy Họp");
});
