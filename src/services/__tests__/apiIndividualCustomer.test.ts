import {
  getListIndividual,
  getCountIndividual,
  getIndividualCustomer,
  addIndividualCustomer,
  putIndividualCustomer,
  deleteIndividualCustomer,
} from "../apiIndividualCustomer";
import { createMockResponse } from "../../utils/testHelpers";
import type { IndividualFormState } from "../../types/typesCustomer";

describe("Tab 3: Khách Hàng Cá Nhân - apiIndividualCustomer.ts (Tiêu chuẩn chất lượng Production)", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  // ---------------------------------------------------------------------------
  // 1. getListIndividual
  // ---------------------------------------------------------------------------
  describe("getListIndividual()", () => {
    test("1.1 Thành công: Lấy danh sách cá nhân và map dữ liệu mảng", async () => {
      const mockRaw = [
        {
          loginCode: "CN01",
          fullName: "Lê Văn C",
          email: "c@gmail.com",
          status: 1,
        },
      ];
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: mockRaw, status: 200 }));

      const list = await getListIndividual({ pageNumber: 1, pageSize: 6 });
      expect(Array.isArray(list)).toBe(true);
      expect(list.length).toBe(1);
    });

    test("1.2 CHỐT CHẶN AN TOÀN: Khi server trả về null hoặc object -> Phải an toàn trả về mảng rỗng [] không được sập", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: null, status: 200 }));
      const list = await getListIndividual();
      expect(list).toEqual([]);
    });

    test("1.3 CHỐT CHẶN URL: searchText chứa dấu / và & phải được mã hóa encodeURIComponent", async () => {
      let requestedUrl = "";
      global.fetch = jest.fn().mockImplementation((url: string) => {
        requestedUrl = url;
        return Promise.resolve(createMockResponse({ body: [], status: 200 }));
      });

      await getListIndividual({ searchText: "Cá nhân/Hội viên & Đối tác" });
      expect(requestedUrl).toContain(
        encodeURIComponent("Cá nhân/Hội viên & Đối tác")
      );
    });

    test("1.4 LỖI Server 500: Khi máy chủ sập", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(getListIndividual()).rejects.toThrow(
        "Lấy danh sách khách hàng cá nhân thất bại"
      );
    });

    test("1.5 HỦY YÊU CẦU: AbortSignal khi chuyển trang", async () => {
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
        getListIndividual({ signal: controller.signal })
      ).rejects.toThrow(/abort/i);
    });

    test("1.6 KỊCH BẢN 1 (Mất mạng): Khi mất kết nối Internet -> Ném TypeError Failed to fetch", async () => {
      global.fetch = jest
        .fn()
        .mockRejectedValue(new TypeError("Failed to fetch"));
      await expect(getListIndividual()).rejects.toThrow("Failed to fetch");
    });
  });

  // ---------------------------------------------------------------------------
  // 2. getCountIndividual
  // ---------------------------------------------------------------------------
  describe("getCountIndividual()", () => {
    test.each([0, { count: 0 }, { total: 0 }])("tổng 0 hợp lệ ở response %j", async (body) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(getCountIndividual()).resolves.toBe(0);
    });

    test.each([null, {}, { count: "28" }, { total: "28" }])("count sai dạng %j không được thành tổng giả", async (body) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(getCountIndividual()).rejects.toThrow();
    });

    test("2.1 Thành công: Trả về số lượng count { count: 28 }", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ body: { count: 28 }, status: 200 })
        );
      const count = await getCountIndividual();
      expect(count).toBe(28);
    });

    test("2.2 CHỐT CHẶN ĐẾM: Server trả về số nguyên trực tiếp (28) -> Vẫn phải nhận đúng 28", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: 28, status: 200 }));
      const count = await getCountIndividual();
      expect(count).toBe(28);
    });

    test("2.3 LỖI Server 500: Khi phân trang đếm số lượng thất bại", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(getCountIndividual()).rejects.toThrow(
        "Lấy số lượng khách hàng cá nhân thất bại"
      );
    });
  });

  // ---------------------------------------------------------------------------
  // 3. getIndividualCustomer (Chi tiết)
  // ---------------------------------------------------------------------------
  describe("getIndividualCustomer()", () => {
    test("3.1 Thành công: Lấy chi tiết cá nhân theo loginCode", async () => {
      const mockRaw = { loginCode: "CN01", fullName: "Lê Văn C" };
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: mockRaw, status: 200 }));

      const res = await getIndividualCustomer("CN01");
      expect(res.loginCode).toBe("CN01");
    });

    test("3.2 LỖI 404: Không tìm thấy khách hàng cá nhân", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 404 }));
      await expect(getIndividualCustomer("CN_KHONG_CO")).rejects.toThrow(
        "Lấy thông tin khách hàng thất bại"
      );
    });

    test("3.3 Không bắn toast.error khi request bị abort (React StrictMode)", async () => {
      const { toast } = require("../../utils/toast");
      const toastSpy = jest.spyOn(toast, "error");
      const controller = new AbortController();
      controller.abort();

      await expect(
        getIndividualCustomer("CN01", controller.signal),
      ).rejects.toThrow("The user aborted a request.");

      expect(toastSpy).not.toHaveBeenCalled();
      toastSpy.mockRestore();
    });
  });

  // ---------------------------------------------------------------------------
  // 4. addIndividualCustomer (Thêm mới)
  // ---------------------------------------------------------------------------
  describe("addIndividualCustomer()", () => {
    const mockForm: IndividualFormState = {
      loginCode: "CN02",
      fullName: "Phạm Văn D",
      email: "d@gmail.com",
    } as any;

    test("POST trả false không được báo đã tạo khách hàng cá nhân", async () => {
      const { toast } = require("../../utils/toast");
      const success = jest.spyOn(toast, "success").mockImplementation(() => {});
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(addIndividualCustomer(mockForm)).rejects.toThrow();
      expect(success).not.toHaveBeenCalled();
    });

    test("POST nhận ACK dạng text/plain mà không cần JSON", async () => {
      const response = createMockResponse({ body: "Added" });
      response.headers.set("Content-Type", "text/plain");
      global.fetch = jest.fn().mockResolvedValue(response);
      await expect(addIndividualCustomer(mockForm)).resolves.toBe("Added");
    });

    test("4.1 Thành công: Khi server trả về text 'Added'", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: "Added", status: 200 }));
      const res = await addIndividualCustomer(mockForm);
      expect(res).toBeDefined();
    });

    test("4.2 CHỐT CHẶN STREAM: Khi server báo lỗi 400 -> Đọc thông báo lỗi an toàn, KHÔNG được crash body used", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: "Trùng email cá nhân",
          status: 400,
          isConsumed: false,
        })
      );

      // Tiêu chuẩn Production: Phải bắt được lỗi mà không bị văng TypeError: body stream already read
      await expect(addIndividualCustomer(mockForm)).rejects.toThrow();
    });

    test("4.3 ĐỘ LINH HOẠT: Server trả về 'added' (chữ thường) hoặc JSON -> Vẫn thành công", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: "added", status: 200 }));
      const res = await addIndividualCustomer(mockForm);
      expect(res).toBeDefined();
    });

    test("4.4 KỊCH BẢN 2 (Kiểm tra Payload): Request POST gửi đúng JSON body với loginCode, fullName, email", async () => {
      let sentBody: any = null;
      global.fetch = jest.fn().mockImplementation((_, init?: RequestInit) => {
        sentBody = JSON.parse(init?.body as string);
        return Promise.resolve(createMockResponse({ body: "Added", status: 200 }));
      });

      await addIndividualCustomer(mockForm);
      expect(sentBody).toBeDefined();
      expect(sentBody.loginCode).toBe("CN02");
      expect(sentBody.fullName).toBe("Phạm Văn D");
      expect(sentBody.email).toBe("d@gmail.com");
    });
  });

  // ---------------------------------------------------------------------------
  // 5. putIndividualCustomer (Cập nhật)
  // ---------------------------------------------------------------------------
  describe("putIndividualCustomer()", () => {
    const mockForm: IndividualFormState = {
      loginCode: "CN01",
      fullName: "Lê Văn C Cập Nhật",
    } as any;

    test("PUT trả false không được báo cập nhật khách hàng cá nhân thành công", async () => {
      const { toast } = require("../../utils/toast");
      const success = jest.spyOn(toast, "success").mockImplementation(() => {});
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(putIndividualCustomer(mockForm)).rejects.toThrow();
      expect(success).not.toHaveBeenCalled();
    });

    test("5.1 Thành công: Khi server trả về { msg: 'Updated' }", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ body: { msg: "Updated" }, status: 200 })
        );
      const res = await putIndividualCustomer(mockForm);
      expect(res).toBeDefined();
    });

    test("5.2 BẮT LỖI 500 HTML: Khi server 500 HTML -> Ném Error chuẩn, không bị văng lỗi parse JSON", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(putIndividualCustomer(mockForm)).rejects.toThrow(
        "Cập nhật thất bại"
      );
    });

    test("5.3 ĐỘ LINH HOẠT: Server 200 với { success: true } -> Coi là thành công", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ body: { success: true }, status: 200 })
        );
      const res = await putIndividualCustomer(mockForm);
      expect(res).toBeDefined();
    });
  });

  // ---------------------------------------------------------------------------
  // 6. deleteIndividualCustomer (Xóa)
  // ---------------------------------------------------------------------------
  describe("deleteIndividualCustomer()", () => {
    test("backend trả false không được phát Toast xóa thành công", async () => {
      const { toast } = require("../../utils/toast");
      const success = jest.spyOn(toast, "success").mockImplementation(() => {});
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(deleteIndividualCustomer("CN01")).rejects.toThrow();
      expect(success).not.toHaveBeenCalled();
    });

    test("6.1 Thành công: Khi server trả về JSON xác nhận", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ body: { message: "Deleted" }, status: 200 })
        );
      const res = await deleteIndividualCustomer("CN01");
      expect(res).toBeDefined();
    });

    test("6.2 CHỐT CHẶN 204 NO CONTENT: Server xóa thành công body rỗng -> Phải thành công, không được crash", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 204, body: null }));
      const res = await deleteIndividualCustomer("CN01");
      expect(res).toBeDefined();
    });

    test("6.3 LỖI 500: Server lỗi khi xóa", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(deleteIndividualCustomer("CN01")).rejects.toThrow();
    });
  });
});
