import {
  mapApiToMeeting,
  mapFormToMeetingDto,
  mapMemberToAttendee,
} from "../mapperMeeting";
import { Meeting as ApiMeeting } from "../../../services/generated";
import type { MeetingFormValues } from "../../../types/typesMeeting";

describe("Lịch Họp & Sự Kiện - mapperMeeting.ts (Kiểm thử tìm lỗi & Biên)", () => {
  test("1.1 mapApiToMeeting tính đúng thời gian kết thúc (end ISO) từ meetingDuration", () => {
    const mockApi: ApiMeeting = {
      meetingId: 101,
      meetingTitle: "Họp Chiến Lược",
      meetingStart: "2026-03-05T09:00:00.000Z",
      meetingDuration: 90, // 90 phút = 1h30
      meetingOrganizer: "Chủ tịch Hội",
      meetingLocation: "Phòng họp 1",
      meetingAbstraction: "Mô tả cuộc họp",
      meetingType: "meeting",
      meetingOptions: ["BCH01", "BCH02"],
    };

    const meeting = mapApiToMeeting(mockApi);
    expect(meeting.id).toBe("101");
    expect(meeting.title).toBe("Họp Chiến Lược");
    expect(meeting.host).toBe("Chủ tịch Hội");
    expect(meeting.attendeeIds).toEqual(["BCH01", "BCH02"]);
    expect(meeting.start).toBe("2026-03-05T09:00:00.000Z");
    expect(meeting.end).toBe("2026-03-05T10:30:00.000Z");
    expect(meeting.type).toBe("meeting");
  });

  test("1.2 mapApiToMeeting xử lý khi meetingDuration = undefined hoặc 0 -> fallback mặc định", () => {
    const mockApi: ApiMeeting = {
      meetingId: 102,
      meetingStart: "2026-03-05T09:00:00.000Z",
      meetingDuration: undefined,
      meetingOptions: null,
    };

    const meeting = mapApiToMeeting(mockApi);
    expect(meeting.attendeeIds).toEqual([]);
    expect(meeting.end).toBeDefined();
  });

  test("1.3 mapFormToMeetingDto chuyển đổi form và tính thời lượng phút", () => {
    const formValues: MeetingFormValues = {
      title: "Hội Thảo Công Nghệ",
      host: "Ban Công Nghệ",
      programCode: "PRG01",
      content: "Nội dung chi tiết",
      location: "Hội trường lớn",
      startDate: "2026-04-10",
      startHour: "08",
      startMinute: "30",
      endDate: "2026-04-10",
      endHour: "11",
      endMinute: "30",
      attendeeIds: ["BCH01"],
      extraEmails: [],
    };

    const dto = mapFormToMeetingDto(formValues, "event", 205);
    expect(dto.meetingId).toBe(205);
    expect(dto.meetingTitle).toBe("Hội Thảo Công Nghệ");
    expect(dto.meetingOrganizer).toBe("Ban Công Nghệ");
    expect(dto.meetingType).toBe("event");
    expect(dto.meetingDuration).toBe(180); // 3 tiếng = 180 phút
  });

  test("1.4 mapMemberToAttendee chuyển đổi dữ liệu tìm kiếm sang người tham dự modal", () => {
    const attendee = mapMemberToAttendee({
      loginCode: "DN01",
      memberName: "Tập đoàn FPT",
      email: "contact@fpt.com.vn",
      memberType: "Doanh nghiệp",
      field: "CNTT",
      market: "Toàn quốc",
      targetCustomers: "B2B",
      size: "1000+",
    });

    expect(attendee.id).toBe("DN01");
    expect(attendee.code).toBe("DN01");
    expect(attendee.name).toBe("Tập đoàn FPT");
    expect(attendee.email).toBe("contact@fpt.com.vn");
  });

  test("1.5 mapFormToMeetingDto gửi cả email ngoài danh sách vào meetingOptions", () => {
    const dto = mapFormToMeetingDto(
      {
        title: "Họp",
        host: "A",
        programCode: "",
        content: "",
        location: "B",
        startDate: "2030-01-01",
        startHour: "08",
        startMinute: "00",
        endDate: "2030-01-01",
        endHour: "09",
        endMinute: "00",
        attendeeIds: ["BCH01"],
        extraEmails: [
          { value: "a@gmail.com", checked: true },
          { value: "b@gmail.com", checked: false },
        ],
      },
      "meeting",
    );
    expect(dto.meetingOptions).toEqual(["BCH01", "a@gmail.com"]);
  });

  test("1.6 mapApiToMeeting ánh xạ đúng trạng thái Declined / Pending / Confirmed từ joinMeetings và participants", () => {
    const mockApi: ApiMeeting = {
      meetingId: 300,
      meetingStart: "2026-06-01T09:00:00.000Z",
      meetingDuration: 60,
      meetingOptions: ["BCH01", "BCH02", "BCH03"],
      joinMeetings: [
        { memberCode: "BCH01", meetingId: 300, status: "Confirmed" },
        { memberCode: "BCH02", meetingId: 300, status: "Declined" },
      ],
      participants: [
        {
          memberCode: "BCH01",
          memberName: "Nguyễn A",
          email: "a@hca.org.vn",
          status: "Confirmed",
        },
        {
          memberCode: "BCH02",
          memberName: "Trần B",
          email: "b@hca.org.vn",
          status: "Declined",
        },
        {
          memberCode: "BCH03",
          memberName: "Lê C",
          email: "c@hca.org.vn",
          status: "Pending",
        },
      ],
      attendanceSummary: {
        totalParticipants: 3,
        confirmedCount: 1,
        declinedCount: 1,
        unconfirmedCount: 1,
      },
    };

    const meeting = mapApiToMeeting(mockApi);
    expect(meeting.confirms).toEqual({
      BCH01: "joined",
      BCH02: "declined",
      BCH03: "pending",
    });
    expect(meeting.participantDetails?.BCH02?.name).toBe("Trần B");
    expect(meeting.attendanceSummary?.declinedCount).toBe(1);
  });

  test("1.7 mapApiToMeeting giữ thông tin hội viên đã xóa (isDeleted, isActive, memberTypeLabel) và tách khách ngoài (isExternal)", () => {
    const mockApi = {
      meetingId: 301,
      meetingStart: "2026-06-01T09:00:00.000Z",
      meetingDuration: 60,
      meetingOptions: ["CN275"],
      participants: [
        {
          memberCode: "CN275",
          memberName: "Nguyễn Văn Đã Xóa",
          memberType: "Individual",
          memberTypeLabel: "Khách hàng cá nhân",
          email: "cn275@example.test",
          status: "Confirmed",
          isDeleted: true,
          isActive: false,
          isExternal: false,
        },
        {
          memberCode: "ext@example.test",
          memberName: "Khách Ngoài",
          memberType: "Khách ngoài",
          email: "ext@example.test",
          status: "Invited",
          isExternal: true,
        },
      ],
    } as unknown as ApiMeeting;

    const meeting = mapApiToMeeting(mockApi);
    expect(meeting.attendeeIds).toEqual(["CN275"]);
    expect(meeting.extraEmails).toEqual(["ext@example.test"]);
    expect(meeting.participantDetails?.CN275).toMatchObject({
      code: "CN275",
      name: "Nguyễn Văn Đã Xóa",
      email: "cn275@example.test",
      memberType: "Khách hàng cá nhân",
      isDeleted: true,
      isActive: false,
    });
  });

  test("1.8 mapApiToMeeting ánh xạ trạng thái xác nhận của khách ngoài (isExternal) và attendanceSummary", () => {
    const mockApi = {
      meetingId: 302,
      meetingStart: "2026-06-01T09:00:00.000Z",
      meetingDuration: 60,
      externalEmails: ["guest3@example.test"],
      attendanceSummary: {
        totalParticipants: 3,
        confirmedCount: 1,
        declinedCount: 1,
        unconfirmedCount: 1,
        externalGuestCount: 3,
      },
      participants: [
        { email: "guest1@example.test", status: "Confirmed", isExternal: true },
        { email: "guest2@example.test", status: "Declined", isExternal: true },
        { email: "guest3@example.test", status: "Unconfirmed", isExternal: true },
      ],
    } as unknown as ApiMeeting;

    const meeting = mapApiToMeeting(mockApi);
    expect(meeting.extraEmails).toEqual([
      "guest3@example.test",
      "guest1@example.test",
      "guest2@example.test",
    ]);
    expect(meeting.externalGuestConfirms).toEqual({
      "guest1@example.test": "joined",
      "guest2@example.test": "declined",
      "guest3@example.test": "pending",
    });
    expect(meeting.attendanceSummary?.externalGuestCount).toBe(3);
  });
});
