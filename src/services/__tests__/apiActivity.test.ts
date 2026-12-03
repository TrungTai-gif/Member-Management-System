import {
  ALL_FROM,
  ALL_TO,
  createActivity,
  editActivity,
  getActivities,
  getActivityById,
  removeActivity,
} from "../apiActivity";
import { ApiError, EventService } from "../generated";
import { toast } from "../../utils/toast";
import {
  mapApiToActivity,
  mapFormToApiActivity,
} from "../../utils/mapper/mapperActivity";

jest.mock("../generated", () => {
  class ApiError extends Error {
    status: number;
    constructor(status = 500) {
      super("api error");
      this.status = status;
    }
  }
  return {
    ApiError,
    CancelablePromise: Promise,
    EventService: {
      getApiEventEvents: jest.fn(),
      getApiEventCount: jest.fn(),
      getApiEventEventbymembertype: jest.fn(),
      postApiEventJoinevent: jest.fn(),
      postApiEvent: jest.fn(),
      putApiEvent: jest.fn(),
      deleteApiEvent: jest.fn(),
    },
  };
});
jest.mock("../../utils/toast", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));
jest.mock("../../utils/mapper/mapperActivity", () => ({
  mapApiToActivity: jest.fn(),
  mapFormToApiActivity: jest.fn(),
}));

const mockedEvent = EventService as jest.Mocked<typeof EventService>;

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
    beforeEach(() => {
      (mockedEvent.getApiEventEvents as jest.Mock).mockResolvedValue([
        { eventId: 1 },
        { eventId: 2 },
      ]);
    });

    test("tìm thấy theo id", async () => {
      const item = await getActivityById("2");
      expect(item).toEqual({ id: "2" });
      // tham số thứ 4 là pageSize: tải tối đa 1000 bản ghi để tìm
      expect(
        (mockedEvent.getApiEventEvents as jest.Mock).mock.calls[0][3],
      ).toBe(1000);
    });

    test("không có id: trả về null", async () => {
      expect(await getActivityById("999")).toBeNull();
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
  });

  describe("removeActivity()", () => {
    test("xóa theo id số và hiện toast", async () => {
      (mockedEvent.deleteApiEvent as jest.Mock).mockResolvedValue({});
      await removeActivity({ id: "9", name: "Hội thảo" } as any);
      expect(mockedEvent.deleteApiEvent).toHaveBeenCalledWith(9);
      expect(toast.success).toHaveBeenCalledWith("Đã xóa Hội thảo");
    });
  });
});
