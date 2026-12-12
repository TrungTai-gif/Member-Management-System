import {
  ALL_FROM,
  ALL_TO,
  checkInEventQr,
  createActivity,
  editActivity,
  getActivities,
  getActivityById,
  removeActivity,
  sendEventInvitations,
} from "../apiActivity";
import { ApiError, EventService } from "../generated";
import { request } from "../generated/core/request";
import { toast } from "../../utils/toast";
import {
  mapApiToActivity,
  mapFormToApiActivity,
} from "../../utils/mapper/mapperActivity";

jest.mock("../generated", () => {
  class ApiError extends Error {
    status: number;
    body: any;
    constructor(status = 500, body: any = undefined) {
      super("api error");
      this.status = status;
      this.body = body;
    }
  }
  return {
    ApiError,
    CancelablePromise: Promise,
    OpenAPI: {},
    EventService: {
      getApiEvent: jest.fn(),
      getApiEventEvents: jest.fn(),
      getApiEventCount: jest.fn(),
      getApiEventEventbymembertype: jest.fn(),
      postApiEventJoinevent: jest.fn(),
      postApiEventCheckIn: jest.fn(),
      postApiEventCheckInQr: jest.fn(),
      postApiEventExternalGuestsCheckIn: jest.fn(),
      postApiEventSendInvitations: jest.fn(),
      postApiEvent: jest.fn(),
      putApiEvent: jest.fn(),
      deleteApiEvent: jest.fn(),
      postApiEventFiles: jest.fn(),
      deleteApiEventFiles: jest.fn(),
    },
  };
});
jest.mock("../generated/core/request", () => ({
  request: jest.fn(),
  getHeaders: jest.fn(),
}));
jest.mock("../../utils/toast", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));
jest.mock("../../utils/mapper/mapperActivity", () => ({
  mapApiToActivity: jest.fn(),
  mapFormToApiActivity: jest.fn(),
}));

const mockedEvent = EventService as jest.Mocked<typeof EventService>;
const mockedRequest = request as jest.MockedFunction<typeof request>;

describe("apiActivity.ts", () => {
  // CRA bật resetMocks nên gán lại mock trước mỗi test
  beforeEach(() => {
    (mapApiToActivity as jest.Mock).mockImplementation((d: any) => ({
      id: String(d.eventId),
    }));
    (mapFormToApiActivity as jest.Mock).mockImplementation(
      (_v: any, id: number, organizer: string) => ({ eventId: id, organizer }),
    );
  });

  afterEach(() => jest.clearAllMocks());

  describe("getActivities()", () => {
    test("không lọc ngày: dùng khoảng ngày rộng, trả items + total", async () => {
      (mockedEvent.getApiEventEvents as jest.Mock).mockResolvedValue([
        { eventId: 1 },
        { eventId: 2 },
      ]);
      (mockedEvent.getApiEventCount as jest.Mock).mockResolvedValue(15);

      const result = await getActivities({ pageNumber: 2, pageSize: 6 });

      expect(mockedEvent.getApiEventEvents).toHaveBeenCalledWith(
        ALL_FROM,
        ALL_TO,
        2,
        6,
        expect.any(String),
      );
      expect(mockedEvent.getApiEventCount).toHaveBeenCalledWith(
        ALL_FROM,
        ALL_TO,
        expect.any(String),
      );
      expect(result.total).toBe(15);
      expect(result.items.map((i: any) => i.id)).toEqual(["1", "2"]);
    });
  });

  describe("getActivityById()", () => {
    test("tìm thấy theo id qua GET /api/Event/{id}", async () => {
      (mockedEvent.getApiEvent as jest.Mock).mockResolvedValue({ eventId: 2 });
      const item = await getActivityById("2");
      expect(item).toEqual({ id: "2" });
      expect(mockedEvent.getApiEvent).toHaveBeenCalledWith(2);
    });

    test("404 trả về null", async () => {
      (mockedEvent.getApiEvent as jest.Mock).mockRejectedValue(
        new (ApiError as any)(404),
      );
      expect(await getActivityById("999")).toBeNull();
    });

    test("id không hợp lệ trả về null và không gọi API", async () => {
      expect(await getActivityById("abc")).toBeNull();
      expect(mockedEvent.getApiEvent).not.toHaveBeenCalled();
    });
  });

  describe("createActivity()", () => {
    test("thành công: gửi organizer và hiện toast", async () => {
      (mockedEvent.postApiEvent as jest.Mock).mockResolvedValue({});
      await createActivity({ name: "Hội thảo" } as any, "Admin");
      expect(mapFormToApiActivity).toHaveBeenCalledWith(
        { name: "Hội thảo" },
        0,
        "Admin",
      );
      expect(toast.success).toHaveBeenCalledWith("Đã thêm Hội thảo");
    });

    test("có tệp đính kèm: upload file sau khi tạo sự kiện", async () => {
      const file = new File(["pdf"], "chuong-trinh.pdf", {
        type: "application/pdf",
      });
      (mockedEvent.postApiEvent as jest.Mock).mockResolvedValue({ eventId: 12 });
      mockedRequest.mockResolvedValue(["chuong-trinh.pdf"]);

      await createActivity(
        {
          name: "Hội thảo",
          attachment: { name: "chuong-trinh.pdf", file },
        } as any,
        "Admin",
      );

      expect(mockedRequest).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          method: "POST",
          url: "/api/Event/{eventId}/files",
          path: { eventId: 12 },
          body: expect.any(FormData),
        }),
      );
      expect(
        (mockedRequest.mock.calls[0][1].body as FormData).get("Files"),
      ).toBe(file);
      expect(toast.success).toHaveBeenCalledWith("Đã thêm Hội thảo");
    });

    test("lỗi hệ thống: toast message của lỗi rồi ném lại", async () => {
      (mockedEvent.postApiEvent as jest.Mock).mockRejectedValue(
        new Error("Mất kết nối"),
      );
      await expect(
        createActivity({ name: "Hội thảo" } as any, "Admin"),
      ).rejects.toThrow("Mất kết nối");
      expect(toast.error).toHaveBeenCalledWith("Mất kết nối");
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("lỗi HTTP: toast thông báo mặc định và giữ mã trạng thái", async () => {
      (mockedEvent.postApiEvent as jest.Mock).mockRejectedValue(
        new (ApiError as any)(400),
      );
      await expect(
        createActivity({ name: "Hội thảo" } as any, "Admin"),
      ).rejects.toMatchObject({ status: 400 });
      expect(toast.error).toHaveBeenCalledWith("Thêm hoạt động thất bại");
    });
  });

  describe("editActivity()", () => {
    test("giữ người tổ chức cũ", async () => {
      (mockedEvent.putApiEvent as jest.Mock).mockResolvedValue({});
      await editActivity(
        { id: "4", organizer: "Lan" } as any,
        { name: "Hội thảo" } as any,
      );
      expect(mapFormToApiActivity).toHaveBeenCalledWith(
        { name: "Hội thảo" },
        4,
        "Lan",
      );
      expect(mockedEvent.putApiEvent).toHaveBeenCalledWith(
        4,
        expect.anything(),
      );
      expect(toast.success).toHaveBeenCalledWith("Hội thảo", "Đã cập nhật");
    });

    test("thay tệp mới xóa tệp cũ và upload tệp mới; gỡ tệp xóa trên server", async () => {
      const nextFile = new File(["next"], "moi.pdf", {
        type: "application/pdf",
      });
      (mockedEvent.putApiEvent as jest.Mock).mockResolvedValue({});
      (mockedEvent.deleteApiEventFiles as jest.Mock).mockResolvedValue([]);
      mockedRequest.mockResolvedValue(["moi.pdf"]);

      await editActivity(
        { id: "4", organizer: "Lan", attachment: { name: "cu.pdf" } } as any,
        { name: "Hội thảo", attachment: { name: "moi.pdf", file: nextFile } } as any,
      );
      expect(mockedEvent.deleteApiEventFiles).toHaveBeenCalledWith(4, "cu.pdf");
      expect(mockedRequest).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          method: "POST",
          url: "/api/Event/{eventId}/files",
          path: { eventId: 4 },
          body: expect.any(FormData),
        }),
      );
      expect(
        (mockedRequest.mock.calls[0][1].body as FormData).get("Files"),
      ).toBe(nextFile);

      jest.clearAllMocks();
      (mockedEvent.putApiEvent as jest.Mock).mockResolvedValue({});
      (mockedEvent.deleteApiEventFiles as jest.Mock).mockResolvedValue([]);

      await editActivity(
        { id: "4", organizer: "Lan", attachment: { name: "cu.pdf" } } as any,
        { name: "Hội thảo", attachment: null } as any,
      );
      expect(mockedEvent.deleteApiEventFiles).toHaveBeenCalledWith(4, "cu.pdf");
      expect(mockedRequest).not.toHaveBeenCalled();
    });
  });

  describe("removeActivity()", () => {
    test("xóa theo id số và hiện toast", async () => {
      (mockedEvent.deleteApiEvent as jest.Mock).mockResolvedValue({});
      await removeActivity({ id: "9", name: "Hội thảo" } as any);
      expect(mockedEvent.deleteApiEvent).toHaveBeenCalledWith(9);
      expect(toast.success).toHaveBeenCalledWith("Đã xóa Hội thảo");
    });
  });

  describe("sendEventInvitations() & checkInEventQr()", () => {
    test("sendEventInvitations gửi externalEmails tới POST /api/Event/{eventId}/send-invitations", async () => {
      const report = { targetId: 10, totalTargeted: 2, sentCount: 2, skippedOrFailedCount: 0 };
      (mockedEvent.postApiEventSendInvitations as jest.Mock).mockResolvedValue(report);

      const res = await sendEventInvitations(10, {
        externalEmails: ["guest1@gmail.com", "guest2@gmail.com"],
        publicBaseUrl: "https://hca.org.vn",
      });

      expect(mockedEvent.postApiEventSendInvitations).toHaveBeenCalledWith(10, {
        externalEmails: ["guest1@gmail.com", "guest2@gmail.com"],
        publicBaseUrl: "https://hca.org.vn",
      });
      expect(res).toEqual(report);
    });

    test("checkInEventQr trích xuất đúng body.message khi BE trả 400/403/404 và không tự toast", async () => {
      (mockedEvent.postApiEventCheckInQr as jest.Mock).mockRejectedValue(
        new (ApiError as any)(403, { message: "Tài khoản không có quyền điểm danh." }),
      );

      await expect(checkInEventQr(10, " QR-123 ")).rejects.toMatchObject({
        status: 403,
        message: "Tài khoản không có quyền điểm danh.",
      });
      expect(mockedEvent.postApiEventCheckInQr).toHaveBeenCalledWith(10, {
        qrToken: "QR-123",
      });
      expect(toast.error).not.toHaveBeenCalled();
    });
  });
});
