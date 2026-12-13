import {
  mapFormToApiActivity,
  mapApiToActivity,
  enrichActivityParticipants,
} from "../mapperActivity";
import { Event as ApiEvent } from "../../../services/generated";
import type { ActivityValues } from "../../../types/typesActivity";

describe("Hoạt Động - mapperActivity.ts (Kiểm thử tìm lỗi & Biên)", () => {
  test("1.1 mapFormToApiActivity chuyển đổi form thành payload Event Swagger", () => {
    const values: ActivityValues = {
      name: "Diễn đàn AI 2026",
      startsAt: "2026-04-10T13:30",
      endsAt: "2026-04-10T17:30",
      location: "Khách sạn Rex",
      content: "Nội dung diễn đàn",
      audience: ["individual", "business-partner"],
      attachment: null,
      guests: [],
    };

    const payload = mapFormToApiActivity(values, 12, "Ban Công nghệ HCA");
    expect(payload.eventId).toBe(12);
    expect(payload.eventTitle).toBe("Diễn đàn AI 2026");
    expect(payload.eventOrganizer).toBe("Ban Công nghệ HCA");
    expect(payload.eventLocation).toBe("Khách sạn Rex");
    expect(payload.eventOptions).toEqual(["individual", "business-partner"]);
    expect(payload.joinEvents).toEqual([]);
  });

  test("1.2 mapApiToActivity & enrichActivityParticipants ánh xạ joinEvents và bổ sung thông tin thành viên", () => {
    const apiEvent: ApiEvent = {
      eventId: 5,
      eventTitle: "Workshop Cloud",
      eventStart: "2026-05-15T08:30:00.000Z",
      eventEnd: "2026-05-15T11:30:00.000Z",
      eventOrganizer: "Ban Đào Tạo",
      eventLocation: "Zoom",
      eventAbstraction: "Mô tả workshop",
      eventOptions: ["Hội viên"],
      joinEvents: [
        {
          memberCode: "CN01",
          eventId: 5,
          registerDate: "2026-05-01T09:00:00.000Z",
        },
        {
          memberCode: "DN01",
          eventId: 5,
          registerDate: "2026-05-02T10:00:00.000Z",
        },
      ],
    };

    const record = mapApiToActivity(apiEvent);
    expect(record.id).toBe("5");
    expect(record.name).toBe("Workshop Cloud");
    expect(record.participants.length).toBe(2);
    expect(record.participants[0].code).toBe("CN01");
    expect(record.participants[0].attended).toBe(true);

    const enriched = enrichActivityParticipants(record, [
      {
        code: "cn01",
        name: "Lê Văn C",
        email: "c@gmail.com",
        memberType: "Khách hàng cá nhân",
      },
      {
        code: "DN01",
        name: "Công ty Cổ phần VNG",
        email: "contact@vng.com.vn",
        memberType: "Khách hàng doanh nghiệp",
      },
    ]);

    expect(enriched.participants[0].name).toBe("Lê Văn C");
    expect(enriched.participants[0].email).toBe("c@gmail.com");
    expect(enriched.participants[0].audience).toBe("individual");

    expect(enriched.participants[1].name).toBe("Công ty Cổ phần VNG");
    expect(enriched.participants[1].email).toBe("contact@vng.com.vn");
    expect(enriched.participants[1].audience).toBe("unit");
  });

  test("1.3 CHỐT CHẶN NGÀY THÁNG LỖI HOẶC 0001-01-01: Không crash khi Backend trả ngày bất thường", () => {
    const apiEvent: ApiEvent = {
      eventId: 6,
      eventStart: "0001-01-01T00:00:00",
      eventEnd: "sai-dinh-dang",
    };

    const record = mapApiToActivity(apiEvent);
    expect(record.startsAt).toBe("");
    expect(record.endsAt).toBe("");
  });

  test("1.4 Ánh xạ fileNames, trạng thái Registered (chưa check-in) và participants đầy đủ người được mời", () => {
    const apiEvent: ApiEvent = {
      eventId: 7,
      eventTitle: "Đại hội HCA",
      eventStart: "2026-06-15T08:00:00.000Z",
      eventEnd: "2026-06-15T12:00:00.000Z",
      fileNames: ["tai-lieu-dai-hoi.pdf"],
      participants: [
        {
          memberCode: "DN01",
          memberName: "Công ty A",
          memberType: "Enterprise",
          email: "a@co.vn",
          status: "Attended",
          checkedInAt: "2026-06-15T08:05:00.000Z",
          registerDate: "2026-06-10T09:00:00.000Z",
        },
        {
          memberCode: "DN02",
          memberName: "Công ty B",
          memberType: "Enterprise",
          email: "b@co.vn",
          status: "Registered",
          registerDate: "2026-06-11T09:00:00.000Z",
          checkedInAt: null,
        },
        {
          memberCode: "DN03",
          memberName: "Công ty C",
          memberType: "Enterprise",
          email: "c@co.vn",
          status: "Invited",
          isInvited: true,
        },
      ],
      attendanceSummary: {
        totalParticipants: 3,
        invitedCount: 1,
        registeredCount: 1,
        attendedCount: 1,
      },
    };

    const record = mapApiToActivity(apiEvent);
    expect(record.attachment).toEqual({ name: "tai-lieu-dai-hoi.pdf" });
    expect(record.fileNames).toEqual(["tai-lieu-dai-hoi.pdf"]);
    expect(record.participants[0].attended).toBe(true);
    expect(record.participants[0].checkedInAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(record.participants[1].attended).toBe(false);
    expect(record.participants[1].status).toBe("registered");
    expect(record.participants[2].attended).toBe(false);
    expect(record.participants[2].status).toBe("invited");
    expect(record.attendanceSummary?.totalParticipants).toBe(3);
    expect(record.attendanceSummary?.attendedCount).toBe(1);
  });

  test("1.5 Không hiển thị email hoặc mã tạm vào Mã Khách hàng đối với người ngoài hệ thống", () => {
    const apiEvent: ApiEvent = {
      eventId: 8,
      eventTitle: "Diễn đàn mở",
      participants: [
        {
          memberCode: "nganxi7402@gmail.com",
          memberName: "Ngân Trần",
          memberType: "Khách ngoài",
          email: "nganxi7402@gmail.com",
          isExternal: true,
          status: "Attended",
          checkedInAt: "2026-12-13T07:19:00.000Z",
        },
        {
          memberCode: "GUEST",
          memberName: "Khách mời",
          memberType: "External",
          email: "guest@example.com",
          isExternal: true,
          status: "Invited",
        },
        {
          memberCode: "BCH01",
          memberName: "Lâm Nguyễn Hải Long",
          memberType: "Ban chấp hành",
          email: "long.lam@qtsc.com.vn",
          isExternal: false,
          status: "Declined",
        },
      ],
    };

    const record = mapApiToActivity(apiEvent);
    expect(record.participants[0].code).toBe("");
    expect(record.participants[0].email).toBe("nganxi7402@gmail.com");
    expect(record.participants[1].code).toBe("");
    expect(record.participants[1].email).toBe("guest@example.com");
    expect(record.participants[0].id).not.toBe(record.participants[1].id);
    expect(record.participants[2].code).toBe("BCH01");
  });

  test("mapApiToActivity giữ memberTypeLabel, isDeleted, isActive từ Event.participants", () => {
    const apiEvent = {
      eventId: 9,
      eventTitle: "Hội nghị",
      participants: [
        {
          memberCode: "CN275",
          memberName: "Nguyễn Văn Đã Xóa",
          memberType: "Individual",
          memberTypeLabel: "Khách hàng cá nhân",
          email: "cn275@example.test",
          status: "Attended",
          isDeleted: true,
          isActive: false,
        },
      ],
    } as unknown as ApiEvent;

    const record = mapApiToActivity(apiEvent);
    expect(record.participants[0]).toMatchObject({
      code: "CN275",
      name: "Nguyễn Văn Đã Xóa",
      email: "cn275@example.test",
      audience: "individual",
      memberTypeLabel: "Khách hàng cá nhân",
      isDeleted: true,
      isActive: false,
      attended: true,
    });
  });
});

