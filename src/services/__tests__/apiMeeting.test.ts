import {
  cancelMeeting,
  createMeeting,
  getAttendees,
  getMeetingDetail,
  getMeetings,
  updateMeeting,
  updateMeetingAttendance,
} from "../apiMeeting";
import { MeetingService, SearchService } from "../generated";
import { toast } from "../../utils/toast";
import {
  mapApiToMeeting,
  mapFormToMeetingDto,
  mapMemberToAttendee,
} from "../../utils/mapper/mapperMeeting";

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
    MeetingService: {
      getApiMeeting: jest.fn(),
      getApiMeeting1: jest.fn(),
      postApiMeeting: jest.fn(),
      putApiMeeting: jest.fn(),
      deleteApiMeeting: jest.fn(),
      postApiMeetingJoinmeeting: jest.fn(),
      putApiMeetingAttendance: jest.fn(),
    },
    SearchService: { getApiSearch: jest.fn(), getApiSearchCount: jest.fn() },
  };
});
jest.mock("../../utils/toast", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));
jest.mock("../../utils/mapper/mapperMeeting", () => ({
  mapApiToMeeting: jest.fn(),
  mapFormToMeetingDto: jest.fn(),
  mapMemberToAttendee: jest.fn(),
}));

const mockedMeeting = MeetingService as jest.Mocked<typeof MeetingService>;
const mockedSearch = SearchService as jest.Mocked<typeof SearchService>;

describe("apiMeeting.ts", () => {
  // CRA bật resetMocks nên gán lại mock trước mỗi test
  beforeEach(() => {
    (mapApiToMeeting as jest.Mock).mockImplementation((d: any) => ({
      id: String(d.meetingId),
    }));
    (mapFormToMeetingDto as jest.Mock).mockImplementation(
      (_v: any, type: string, id = 0) => ({
        meetingId: id,
        meetingTitle: "Họp A",
        type,
      }),
    );
    (mapMemberToAttendee as jest.Mock).mockImplementation((m: any) => ({
      code: m.loginCode,
    }));
  });

  afterEach(() => jest.clearAllMocks());

  describe("getMeetings()", () => {
    test("không truyền type: gọi cả meeting và event rồi gộp kết quả", async () => {
      (mockedMeeting.getApiMeeting1 as jest.Mock)
        .mockResolvedValueOnce([{ meetingId: 1 }])
        .mockResolvedValueOnce([{ meetingId: 2 }, { meetingId: 3 }]);

      const result = await getMeetings(11, 2026);

      expect(mockedMeeting.getApiMeeting1).toHaveBeenCalledTimes(2);
      expect(mockedMeeting.getApiMeeting1).toHaveBeenCalledWith(
        11,
        2026,
        "All",
        "meeting",
      );
      expect(mockedMeeting.getApiMeeting1).toHaveBeenCalledWith(
        11,
        2026,
        "All",
        "event",
      );
      expect(result.map((m: any) => m.id)).toEqual(["1", "2", "3"]);
      expect(mapApiToMeeting).toHaveBeenCalledTimes(3);
    });

    test("có type: chỉ gọi đúng 1 loại", async () => {
      (mockedMeeting.getApiMeeting1 as jest.Mock).mockResolvedValue([]);
      await getMeetings(11, 2026, "event");
      expect(mockedMeeting.getApiMeeting1).toHaveBeenCalledTimes(1);
      expect(mockedMeeting.getApiMeeting1).toHaveBeenCalledWith(
        11,
        2026,
        "All",
        "event",
      );
    });

    test("API trả về không phải mảng: coi như rỗng", async () => {
      (mockedMeeting.getApiMeeting1 as jest.Mock).mockResolvedValue(null);
      expect(await getMeetings(11, 2026, "meeting")).toEqual([]);
    });
  });

  describe("getMeetingDetail() & updateMeetingAttendance()", () => {
    test("getMeetingDetail gọi GET /api/Meeting/{id} và trả null khi 404", async () => {
      (mockedMeeting.getApiMeeting as jest.Mock).mockResolvedValue({
        meetingId: 12,
      });
      await expect(getMeetingDetail("12")).resolves.toEqual({ id: "12" });
      expect(mockedMeeting.getApiMeeting).toHaveBeenCalledWith(12);

      const { ApiError } = await import("../generated");
      (mockedMeeting.getApiMeeting as jest.Mock).mockRejectedValue(
        new (ApiError as any)(404),
      );
      await expect(getMeetingDetail("999")).resolves.toBeNull();
    });

    test("updateMeetingAttendance ánh xạ trạng thái sang chuỗi API", async () => {
      (mockedMeeting.putApiMeetingAttendance as jest.Mock).mockResolvedValue({});
      await updateMeetingAttendance("7", "DV001", "declined");
      expect(mockedMeeting.putApiMeetingAttendance).toHaveBeenCalledWith(
        7,
        "DV001",
        "Declined",
      );
      await updateMeetingAttendance("7", "DV001", "pending");
      expect(mockedMeeting.putApiMeetingAttendance).toHaveBeenCalledWith(
        7,
        "DV001",
        "Pending",
      );
      await updateMeetingAttendance("7", "DV001", "joined");
      expect(mockedMeeting.putApiMeetingAttendance).toHaveBeenCalledWith(
        7,
        "DV001",
        "Confirmed",
      );
    });
  });

  describe("getAttendees()", () => {
    test("lấy tối đa 1000 member và map sang Attendee", async () => {
      (mockedSearch.getApiSearch as jest.Mock).mockResolvedValue([
        { loginCode: "M01" },
      ]);
      const result = await getAttendees();
      // tham số thứ 7 của getApiSearch là pageSize
      expect((mockedSearch.getApiSearch as jest.Mock).mock.calls[0][6]).toBe(
        1000,
      );
      expect(mapMemberToAttendee).toHaveBeenCalledTimes(1);
      expect(result).toEqual([{ code: "M01" }]);
    });
  });

  describe("createMeeting()", () => {
    test("thành công: gửi meetingId = 0 và hiện toast", async () => {
      (mockedMeeting.postApiMeeting as jest.Mock).mockResolvedValue({});
      await createMeeting({} as any, "meeting");
      expect(mapFormToMeetingDto).toHaveBeenCalledWith({}, "meeting");
      expect(mockedMeeting.postApiMeeting).toHaveBeenCalledWith(
        expect.objectContaining({ meetingId: 0, meetingTitle: "Họp A" }),
      );
      expect(toast.success).toHaveBeenCalledWith("Đã thêm Họp A");
    });

    test("thất bại: hiện toast lỗi và ném lỗi", async () => {
      (mockedMeeting.postApiMeeting as jest.Mock).mockRejectedValue(
        new Error("boom"),
      );
      await expect(createMeeting({} as any, "event")).rejects.toThrow("boom");
      expect(toast.error).toHaveBeenCalledWith("Thêm lịch thất bại");
      expect(toast.success).not.toHaveBeenCalled();
    });
  });

  describe("updateMeeting()", () => {
    test("giữ type cũ và đổi id sang số", async () => {
      (mockedMeeting.putApiMeeting as jest.Mock).mockResolvedValue({});
      await updateMeeting("7", {} as any, { type: "event" } as any);
      expect(mapFormToMeetingDto).toHaveBeenCalledWith({}, "event", 7);
      expect(mockedMeeting.putApiMeeting).toHaveBeenCalledWith(
        7,
        expect.objectContaining({ meetingId: 7 }),
      );
    });
  });

  describe("cancelMeeting()", () => {
    test("có title: toast 'Đã hủy <title>'", async () => {
      (mockedMeeting.deleteApiMeeting as jest.Mock).mockResolvedValue({});
      await cancelMeeting("5", "Họp A");
      expect(mockedMeeting.deleteApiMeeting).toHaveBeenCalledWith(5);
      expect(toast.success).toHaveBeenCalledWith("Đã hủy Họp A");
    });

    test("không title: toast mặc định", async () => {
      (mockedMeeting.deleteApiMeeting as jest.Mock).mockResolvedValue({});
      await cancelMeeting("5");
      expect(toast.success).toHaveBeenCalledWith("Đã hủy lịch");
    });
  });
});
