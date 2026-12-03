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
});

