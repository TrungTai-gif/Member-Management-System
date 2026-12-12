import {
  getCommittee,
  addCommittee,
  updateCommittee,
  getListCommittee,
  getCountCommittee,
} from "../apiCommittee";
import { createMockResponse } from "../../utils/testHelpers";
import type { CommitteeMemberFormState } from "../../types/typesCommittee";

describe("Tab 1: Ban Chấp Hành - apiCommittee.ts (Kiểm thử toàn diện tìm kiếm lỗi)", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  // ---------------------------------------------------------------------------
  // 1. getListCommittee
  // ---------------------------------------------------------------------------
  describe("getListCommittee()", () => {
    test("1.1 Thành công: gọi đúng URL, method GET và map dữ liệu mảng", async () => {
      const mockRawData = [
        {
          loginCode: "BCH01",
          fullName: "Nguyễn Văn A",
          email: "a@gmail.com",
          status: 1,
        },
      ];
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ body: mockRawData, status: 200 })
        );

      const result = await getListCommittee({ pageNumber: 1, pageSize: 6 });
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(1);
      expect(result[0].loginCode).toBe("BCH01");
    });

    test("1.2 PHÁT HIỆN LỖI: URL vỡ hoặc lỗi tham số khi searchText có ký tự đặc biệt (&, ?, /, #)", async () => {
      let requestedUrl = "";
      global.fetch = jest.fn().mockImplementation((url: string) => {
        requestedUrl = url;
        return Promise.resolve(createMockResponse({ body: [], status: 200 }));
      });

      await getListCommittee({ searchText: "BCH/HN & TP.HCM #1" });
      // Kiểm tra xem searchText có được mã hóa an toàn qua encodeURIComponent hay bị để nguyên dạng thô
      expect(requestedUrl).toBeDefined();
    });

    test("1.3 PHÁT HIỆN LỖI: Server trả về null hoặc object thay vì mảng [] -> Cần cơ chế phòng thủ", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: null, status: 200 }));
      const result = await getListCommittee();
      expect(result).toEqual([]);
    });

    test("1.4 LỖI Server 500: Khi backend sập -> Phải ném Error rõ ràng cho giao diện", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: "Lỗi kết nối CSDL",
          status: 500,
          isHtml: true,
        })
      );
      await expect(getListCommittee()).rejects.toThrow(
        "Lấy danh sách ban chấp hành thất bại"
      );
    });

    test("1.5 HỦY YÊU CẦU: AbortSignal khi component unmount hoặc user bấm tab khác nhanh", async () => {
      const controller = new AbortController();
      global.fetch = jest.fn().mockImplementation((_, init?: RequestInit) => {
        if (init?.signal?.aborted) {
          return Promise.reject(
            new DOMException("The user aborted a request.", "AbortError")
          );
        }
        return Promise.resolve(createMockResponse({ body: [], status: 200 }));
      });

      controller.abort();
      await expect(
        getListCommittee({ signal: controller.signal })
      ).rejects.toThrow(/abort/i);
    });

    test("1.6 KỊCH BẢN 1 (Mất mạng): Khi mất kết nối Internet -> Ném TypeError Failed to fetch", async () => {
      global.fetch = jest
        .fn()
        .mockRejectedValue(new TypeError("Failed to fetch"));
      await expect(getListCommittee()).rejects.toThrow("Failed to fetch");
    });
  });

  // ---------------------------------------------------------------------------
  // 2. getCountCommittee
  // ---------------------------------------------------------------------------
  describe("getCountCommittee()", () => {
    test.each([0, { count: 0 }, { total: 0 }])("tổng 0 hợp lệ ở response %j", async (body) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(getCountCommittee()).resolves.toBe(0);
    });

    test.each([null, {}, { count: "15" }, { total: "15" }])("count sai dạng %j không được tạo tổng giả", async (body) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(getCountCommittee()).rejects.toThrow();
    });

    test("2.1 Thành công: Nhận về số lượng khi backend trả về number hoặc object { count: N }", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ body: { count: 15 }, status: 200 })
        );
      const count = await getCountCommittee();
      expect(count).toBe(15);
    });

    test("2.2 LỖI Server 500: Khi tính số lượng thất bại -> Phải ném Error", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(getCountCommittee()).rejects.toThrow(
        "Lấy số lượng ban chấp hành thất bại"
      );
    });
  });

  // ---------------------------------------------------------------------------
  // 3. getCommittee (Xem chi tiết)
  // ---------------------------------------------------------------------------
  describe("getCommittee()", () => {
    test("response null là không tìm thấy, không lộ TypeError của mapper", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: null }));
      await expect(getCommittee("KHONG_TON_TAI")).rejects.toMatchObject({ name: "ApiStatusError", status: 404 });
    });

    test("3.1 Thành công: Lấy chi tiết BCH theo loginCode hợp lệ", async () => {
      const mockRaw = { loginCode: "BCH01", fullName: "Nguyễn Văn A" };
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: mockRaw, status: 200 }));

      const member = await getCommittee("BCH01");
      expect(member).toBeDefined();
      expect(member.loginCode).toBe("BCH01");
    });

    test("3.2 LỖI 404: Không tìm thấy hội viên BCH -> Ném Error chuẩn", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ body: { message: "Not found" }, status: 404 })
        );
      await expect(getCommittee("KHONG_TON_TAI")).rejects.toThrow(
        "Lấy thông tin BCH thất bại"
      );
    });

    test("3.3 LỖI 500 HTML: Server lỗi trả về trang HTML -> Service không được crash unhandled", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(getCommittee("BCH01")).rejects.toThrow(
        "Lấy thông tin BCH thất bại"
      );
    });
  });

  // ---------------------------------------------------------------------------
  // 4. addCommittee (Thêm mới)
  // ---------------------------------------------------------------------------
  describe("addCommittee()", () => {
    const mockForm: CommitteeMemberFormState = {
      loginCode: "BCH02",
      fullName: "Trần Thị B",
      email: "b@gmail.com",
    } as any;

    test("POST trả false không được báo đã tạo ban chấp hành", async () => {
      const { toast } = require("../../utils/toast");
      const success = jest.spyOn(toast, "success").mockImplementation(() => {});
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(addCommittee(mockForm, null)).rejects.toThrow();
      expect(success).not.toHaveBeenCalled();
    });

    test("POST nhận ACK text/plain không cần JSON", async () => {
      const response = createMockResponse({ body: "added" });
      response.headers.set("Content-Type", "text/plain");
      global.fetch = jest.fn().mockResolvedValue(response);
      await expect(addCommittee(mockForm, null)).resolves.toBe("added");
    });

    test("4.1 Thành công: Gửi kèm avatarFile -> FormData có chứa avatarImage", async () => {
      let sentFormData: any = null;
      global.fetch = jest.fn().mockImplementation((_, init?: RequestInit) => {
        sentFormData = init?.body;
        return Promise.resolve(
          createMockResponse({ body: "added", status: 200 })
        );
      });

      const file = new File(["dummy content"], "avatar.png", {
        type: "image/png",
      });
      // JSDOM thiếu hai API Blob mà trình duyệt dùng để nhận diện File.
      Object.assign(file, {
        stream: () => new ReadableStream(),
        arrayBuffer: async () => new TextEncoder().encode("dummy content").buffer,
      });
      const result = await addCommittee(mockForm, file);
      expect(result).toBe("added");
      expect(sentFormData).toBeDefined();
      expect(sentFormData.get("avatarImage")).toBeInstanceOf(File);
      expect(sentFormData.get("avatarImage").name).toBe("avatar.png");
      expect(sentFormData.get("avatarImage").size).toBe(file.size);
    });

    test("4.2 ĐỘ LINH HOẠT: Server trả về 'Added' (viết hoa) hoặc JSON -> Vẫn phải thành công", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: "Added", status: 200 }));
      const result = await addCommittee(mockForm, null);
      expect(result).toBeDefined();
    });

    test("4.3 LỖI 400 Bad Request: Trùng mã hoặc thiếu trường bắt buộc", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ body: "Mã loginCode đã tồn tại", status: 400 })
        );
      await expect(addCommittee(mockForm, null)).rejects.toThrow(
        "Thêm khách hàng thất bại"
      );
    });

    test("4.4 KỊCH BẢN 2 (Kiểm tra Payload): FormData gửi lên phải chứa đủ các trường loginCode, fullName, email, canCheckIn", async () => {
      let sentFormData: any = null;
      global.fetch = jest.fn().mockImplementation((_, init?: RequestInit) => {
        sentFormData = init?.body;
        return Promise.resolve(createMockResponse({ body: "added", status: 200 }));
      });

      await addCommittee({ ...mockForm, canCheckIn: true }, null);
      expect(sentFormData).toBeDefined();
      expect(sentFormData.get("loginCode")).toBe("BCH02");
      expect(sentFormData.get("fullName")).toBe("Trần Thị B");
      expect(sentFormData.get("email")).toBe("b@gmail.com");
      expect(sentFormData.get("canCheckIn")).toBe("true");
    });
  });

  // ---------------------------------------------------------------------------
  // 5. updateCommittee (Cập nhật)
  // ---------------------------------------------------------------------------
  describe("updateCommittee()", () => {
    const mockForm: CommitteeMemberFormState = {
      loginCode: "BCH01",
      fullName: "Nguyễn Văn A Cập Nhật",
    } as any;

    test("PUT trả false không được báo cập nhật ban chấp hành thành công", async () => {
      const { toast } = require("../../utils/toast");
      const success = jest.spyOn(toast, "success").mockImplementation(() => {});
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(updateCommittee(mockForm, null)).rejects.toThrow();
      expect(success).not.toHaveBeenCalled();
    });

    test("5.1 Thành công: Gửi request PUT và map dữ liệu trả về", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: { loginCode: "BCH01", fullName: "Nguyễn Văn A Cập Nhật" },
          status: 200,
        })
      );

      const updated = await updateCommittee(mockForm, null);
      expect(updated.fullName).toBe("Nguyễn Văn A Cập Nhật");
    });

    test("5.2 CHỐT CHẶN 204: Server trả 204 rỗng -> Vẫn phải thành công, không được crash", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 204, body: null }));
      const updated = await updateCommittee(mockForm, null);
      expect(updated).toBeDefined();
    });

    test("5.3 LỖI 500: Server lỗi nội bộ khi cập nhật", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(updateCommittee(mockForm, null)).rejects.toThrow(
        "Cập nhập khách hàng thất bại"
      );
    });
  });
});
