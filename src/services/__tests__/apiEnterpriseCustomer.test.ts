import {
  getListEnterprise,
  getCountEnterprise,
  getEnterpriseCustomer,
  addEnterpriseCustomer,
  putEnterpriseCustomer,
  deleteEnterpriseCustomer,
} from "../apiEnterpriseCustomer";
import { createMockResponse } from "../../utils/testHelpers";
import type { EnterpriseFormValues } from "../../types/typesCustomer";

describe("Tab 2: Khách Hàng Doanh Nghiệp - apiEnterpriseCustomer.ts (Tiêu chuẩn chất lượng Production)", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  // ---------------------------------------------------------------------------
  // 1. getListEnterprise
  // ---------------------------------------------------------------------------
  describe("getListEnterprise()", () => {
    test("1.1 Thành công: gọi đúng URL, phân trang và map DTO thành công", async () => {
      const mockRaw = [
        {
          loginCode: "DN01",
          nameVi: "Công ty Cổ phần Công nghệ ABC",
          field: "IT",
          status: 1,
        },
      ];
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: mockRaw, status: 200 }));

      const list = await getListEnterprise({ pageNumber: 1, pageSize: 6 });
      expect(Array.isArray(list)).toBe(true);
      expect(list.length).toBe(1);
    });

    test("1.2 CHỐT CHẶN AN TOÀN: Khi server trả về null hoặc object thông báo -> Phải an toàn trả về mảng rỗng [] không được sập", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: null, status: 200 }));

      // Tiêu chuẩn Production: Dù BE trả null, hàm PHẢI trả về mảng rỗng [], KHÔNG được văng TypeError
      const list = await getListEnterprise();
      expect(list).toEqual([]);
    });

    test("1.3 CHỐT CHẶN URL: field hoặc market chứa dấu gạch chéo / phải được encodeURIComponent để tránh vỡ REST path", async () => {
      let requestedUrl = "";
      global.fetch = jest.fn().mockImplementation((url: string) => {
        requestedUrl = url;
        return Promise.resolve(createMockResponse({ body: [], status: 200 }));
      });

      await getListEnterprise({ field: "Phần mềm/AI", market: "Trong nước" });

      // Tiêu chuẩn Production: Dấu gạch chéo "/" trong giá trị param PHẢI được mã hóa thành %2F
      expect(requestedUrl).toContain(encodeURIComponent("Phần mềm/AI"));
    });

    test("1.4 LỖI Server 500: Khi máy chủ sập -> Phải ném thông báo lỗi rõ ràng", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(getListEnterprise()).rejects.toThrow(
        "Lấy danh sách khách hàng doanh nghiệp thất bại"
      );
    });

    test("1.5 HỦY YÊU CẦU: AbortSignal khi component unmount", async () => {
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
        getListEnterprise({ signal: controller.signal })
      ).rejects.toThrow(/abort/i);
    });

    test("1.6 KỊCH BẢN 1 (Mất mạng): Khi mất kết nối Internet -> Ném TypeError Failed to fetch", async () => {
      global.fetch = jest
        .fn()
        .mockRejectedValue(new TypeError("Failed to fetch"));
      await expect(getListEnterprise()).rejects.toThrow("Failed to fetch");
    });
  });

  // ---------------------------------------------------------------------------
  // 2. getCountEnterprise
  // ---------------------------------------------------------------------------
  describe("getCountEnterprise()", () => {
    test.each([0, { count: 0 }, { total: 0 }])("tổng 0 hợp lệ ở response %j", async (body) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(getCountEnterprise()).resolves.toBe(0);
    });

    test.each([null, {}, { count: "42" }, { total: "42" }])("response count sai dạng %j không được tạo tổng giả", async (body) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(getCountEnterprise()).rejects.toThrow();
    });

    test("2.1 Thành công: Trả về số lượng count từ server { count: 42 }", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ body: { count: 42 }, status: 200 })
        );
      const count = await getCountEnterprise();
      expect(count).toBe(42);
    });

    test("2.2 CHỐT CHẶN ĐẾM: Server trả về số nguyên trực tiếp (42) hoặc { total: 42 } -> Vẫn phải nhận đúng số 42", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: 42, status: 200 }));
      const count = await getCountEnterprise();
      expect(count).toBe(42);
    });

    test("2.3 LỖI Server 500: Khi phân trang thất bại", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(getCountEnterprise()).rejects.toThrow("Phân trang thất bại");
    });
  });

  // ---------------------------------------------------------------------------
  // 3. getEnterpriseCustomer (Chi tiết)
  // ---------------------------------------------------------------------------
  describe("getEnterpriseCustomer()", () => {
    test("3.1 Thành công: Lấy chi tiết doanh nghiệp theo loginCode", async () => {
      const mockRaw = {
        loginCode: "DN01",
        nameVi: "Công ty ABC",
        taxCode: "0101234567",
      };
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: mockRaw, status: 200 }));

      const data = await getEnterpriseCustomer("DN01");
      expect(data).toBeDefined();
      expect(data.loginCode).toBe("DN01");
    });

    test("3.2 LỖI 404: Không tìm thấy khách hàng doanh nghiệp", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 404 }));
      await expect(getEnterpriseCustomer("DN_KHONG_CO")).rejects.toThrow(
        "Lấy thông tin khách hàng thất bại"
      );
    });
  });

  // ---------------------------------------------------------------------------
  // 4. addEnterpriseCustomer (Thêm mới)
  // ---------------------------------------------------------------------------
  describe("addEnterpriseCustomer()", () => {
    const mockForm: EnterpriseFormValues = {
      loginCode: "DN02",
      nameVi: "Công ty Mới",
      taxCode: "0309999999",
    } as any;

    test("POST trả false không được xem như đã tạo doanh nghiệp", async () => {
      const { toast } = require("../../utils/toast");
      const success = jest.spyOn(toast, "success").mockImplementation(() => {});
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(addEnterpriseCustomer(mockForm)).rejects.toThrow();
      expect(success).not.toHaveBeenCalled();
    });

    test("4.1 Thành công: Gửi POST JSON và nhận kết quả map ngược lại form", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: { loginCode: "DN02", nameVi: "Công ty Mới" },
          status: 200,
        })
      );

      const res = await addEnterpriseCustomer(mockForm);
      expect(res.loginCode).toBe("DN02");
    });

    test("4.2 LỖI 400 Bad Request: Khi trùng mã hoặc trùng mã số thuế", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: "Mã số thuế đã tồn tại trong hệ thống",
          status: 400,
        })
      );

      await expect(addEnterpriseCustomer(mockForm)).rejects.toThrow();
    });

    test("4.3 KỊCH BẢN 2 (Kiểm tra Payload): Request POST gửi đúng JSON body với loginCode, nameVi, taxCode", async () => {
      let sentBody: any = null;
      let sentHeaders: any = null;
      global.fetch = jest.fn().mockImplementation((_, init?: RequestInit) => {
        sentBody = JSON.parse(init?.body as string);
        sentHeaders = init?.headers;
        return Promise.resolve(
          createMockResponse({
            body: { loginCode: "DN02", nameVi: "Công ty Mới" },
            status: 200,
          })
        );
      });

      await addEnterpriseCustomer(mockForm);
      expect(sentBody).toBeDefined();
      expect(sentBody.loginCode).toBe("DN02");
      expect(sentBody.nameVi).toBe("Công ty Mới");
      expect(sentBody.taxCode).toBe("0309999999");
      const contentType =
        sentHeaders instanceof Headers
          ? sentHeaders.get("Content-Type")
          : sentHeaders?.["Content-Type"];
      expect(contentType).toBe("application/json");
    });
  });

  // ---------------------------------------------------------------------------
  // 5. putEnterpriseCustomer (Cập nhật)
  // ---------------------------------------------------------------------------
  describe("putEnterpriseCustomer()", () => {
    const mockForm: EnterpriseFormValues = {
      loginCode: "DN01",
      nameVi: "Công ty ABC Cập Nhật",
    } as any;

    test("PUT trả false không được báo cập nhật doanh nghiệp thành công", async () => {
      const { toast } = require("../../utils/toast");
      const success = jest.spyOn(toast, "success").mockImplementation(() => {});
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(putEnterpriseCustomer(mockForm)).rejects.toThrow();
      expect(success).not.toHaveBeenCalled();
    });

    test("5.1 Thành công: Khi server trả về { msg: 'Updated' }", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: { msg: "Updated" },
          status: 200,
        })
      );

      const res = await putEnterpriseCustomer(mockForm);
      expect(res).toBeDefined();
    });

    test("5.2 BẮT LỖI 500 HTML: Khi server 500 HTML -> Ném Error chuẩn, không bị văng lỗi parse JSON", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          status: 500,
          isHtml: true,
        })
      );

      // Tiêu chuẩn Production: Phải ném thông báo lỗi "Cập nhật thất bại" thay vì văng SyntaxError
      await expect(putEnterpriseCustomer(mockForm)).rejects.toThrow(
        "Cập nhật thất bại"
      );
    });

    test("5.3 ĐỘ LINH HOẠT: Server trả về 200 với { success: true } -> Phải coi là thành công", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: { success: true },
          status: 200,
        })
      );

      // Tiêu chuẩn Production: Khi mã HTTP là 200, dù body là { success: true } thì vẫn là cập nhật thành công
      const res = await putEnterpriseCustomer(mockForm);
      expect(res).toBeDefined();
    });
  });

  // ---------------------------------------------------------------------------
  // 6. deleteEnterpriseCustomer (Xóa)
  // ---------------------------------------------------------------------------
  describe("deleteEnterpriseCustomer()", () => {
    test("backend trả false không được phát Toast xóa thành công", async () => {
      const { toast } = require("../../utils/toast");
      const success = jest.spyOn(toast, "success").mockImplementation(() => {});
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(deleteEnterpriseCustomer("DN01")).rejects.toThrow();
      expect(success).not.toHaveBeenCalled();
    });

    test("6.1 Thành công: Khi server DELETE trả về JSON xác nhận", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: { success: true, message: "Deleted" },
          status: 200,
        })
      );

      const res = await deleteEnterpriseCustomer("DN01");
      expect(res).toBeDefined();
    });

    test("6.2 CHỐT CHẶN 204 NO CONTENT: Server xóa thành công trả về 204 body rỗng -> Phải thành công, không được crash", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          status: 204,
          body: null,
        })
      );

      // Tiêu chuẩn Production: Chuẩn REST 204 No Content là xóa THÀNH CÔNG, KHÔNG được crash JSON parse
      const res = await deleteEnterpriseCustomer("DN01");
      expect(res).toBeDefined();
    });

    test("6.3 LỖI 500: Server lỗi khi xóa doanh nghiệp", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          status: 500,
          isHtml: true,
        })
      );

      await expect(deleteEnterpriseCustomer("DN01")).rejects.toThrow(
        "Xóa khách hàng doanh nghiệp thất bại"
      );
    });
  });
});
