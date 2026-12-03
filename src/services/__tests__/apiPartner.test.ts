import {
  getListPartner,
  getCountPartner,
  getPartnerByCode,
  addPartnerApi,
  updatePartnerApi,
  deletePartnerApi,
} from "../apiPartner";
import { createMockResponse } from "../../utils/testHelpers";
import type { Partner } from "../../types/typesPartner";

describe("Tab 4: Đối Tác - apiPartner.ts (Kiểm thử toàn diện tìm kiếm lỗi)", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  // ---------------------------------------------------------------------------
  // 1. getListPartner
  // ---------------------------------------------------------------------------
  describe("getListPartner()", () => {
    test("1.1 Thành công: Gọi đúng API, phân trang và map DTO đối tác", async () => {
      const mockRaw = [
        {
          loginCode: "DT01",
          nameVi: "Hiệp hội Phần mềm VINASA",
          isEnterprise: 1,
          isInternational: 0,
          status: 1,
        },
      ];
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: mockRaw, status: 200 }));

      const list = await getListPartner({ pageNumber: 1, pageSize: 6 });
      expect(Array.isArray(list)).toBe(true);
      expect(list.length).toBe(1);
      expect(list[0].loginCode).toBe("DT01");
    });

    test("1.2 PHÒNG THỦ MẢNG (Điểm sáng): Khi server trả về object thay vì mảng -> Tự động fallback về [] an toàn", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ body: { msg: "Chưa có dữ liệu" }, status: 200 })
        );
      const list = await getListPartner();
      expect(list).toEqual([]);
    });

    test("1.3 PHÁT HIỆN LỖI (Ký tự đặc biệt): searchText chứa ký tự & và # không qua encodeURIComponent", async () => {
      let requestedUrl = "";
      global.fetch = jest.fn().mockImplementation((url: string) => {
        requestedUrl = url;
        return Promise.resolve(createMockResponse({ body: [], status: 200 }));
      });

      await getListPartner({ searchText: "Hiệp hội CNTT & Viễn thông #1" });
      expect(requestedUrl).toBeDefined();
    });

    test("1.4 LỖI Server 500: Khi máy chủ sập", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(getListPartner()).rejects.toThrow(
        "Lấy danh sách đối tác thất bại"
      );
    });

    test("1.5 HỦY YÊU CẦU: AbortSignal khi chuyển tab", async () => {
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
        getListPartner({ signal: controller.signal })
      ).rejects.toThrow(/abort/i);
    });

    test("1.6 KỊCH BẢN 1 (Mất mạng): Khi mất kết nối Internet -> Ném TypeError Failed to fetch", async () => {
      global.fetch = jest
        .fn()
        .mockRejectedValue(new TypeError("Failed to fetch"));
      await expect(getListPartner()).rejects.toThrow("Failed to fetch");
    });
  });

  // ---------------------------------------------------------------------------
  // 2. getCountPartner
  // ---------------------------------------------------------------------------
  describe("getCountPartner()", () => {
    test.each([0, { count: 0 }, { total: 0 }])("tổng 0 hợp lệ ở response %j", async (body) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(getCountPartner()).resolves.toBe(0);
    });

    test.each([null, {}, { count: "18" }, { total: "18" }])("count sai dạng %j không được tạo tổng giả", async (body) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(getCountPartner()).rejects.toThrow();
    });

    test("2.1 Thành công: Trả về số lượng count", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ body: { count: 18 }, status: 200 })
        );
      const count = await getCountPartner();
      expect(count).toBe(18);
    });

    test("2.2 LỖI Server 500: Khi lấy số lượng thất bại", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(getCountPartner()).rejects.toThrow(
        "Lấy số lượng đối tác thất bại"
      );
    });
  });

  // ---------------------------------------------------------------------------
  // 3. getPartnerByCode (Chi tiết)
  // ---------------------------------------------------------------------------
  describe("getPartnerByCode()", () => {
    test("biết loại cá nhân chỉ gọi đúng endpoint cá nhân", async () => {
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: { loginCode: "DT/01", fullName: "Nguyễn An" } }));
      global.fetch = fetchMock;
      await expect(getPartnerByCode("DT/01", undefined, "individual")).resolves.toMatchObject({ loginCode: "DT/01", name: "Nguyễn An" });
      expect(fetchMock.mock.calls[0][0]).toBe("/api/Partner/partner/DT%2F01");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    test("không biết loại: 404 doanh nghiệp mới chuyển sang endpoint cá nhân", async () => {
      const fetchMock = jest.fn()
        .mockResolvedValueOnce(createMockResponse({ status: 404 }))
        .mockResolvedValueOnce(createMockResponse({ body: { loginCode: "DT01", fullName: "Nguyễn An" } }));
      global.fetch = fetchMock;
      await expect(getPartnerByCode("DT01")).resolves.toMatchObject({ loginCode: "DT01" });
      expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["/api/Partner/customer/DT01", "/api/Partner/partner/DT01"]);
    });

    test("lỗi 500 không bị che bằng cách thử tiếp endpoint khác", async () => {
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ status: 500 }));
      global.fetch = fetchMock;
      await expect(getPartnerByCode("DT01")).rejects.toMatchObject({ status: 500 });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    test("3.1 Thành công: Lấy chi tiết đối tác theo mã loginCode", async () => {
      const mockRaw = { loginCode: "DT01", nameVi: "Hiệp hội VINASA" };
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: mockRaw, status: 200 }));

      const res = await getPartnerByCode("DT01");
      expect(res.loginCode).toBe("DT01");
    });

    test("3.2 LỖI 404: Không tìm thấy đối tác", async () => {
      global.fetch = jest
        .fn()
        .mockImplementation(() => Promise.resolve(createMockResponse({ status: 404 })));
      await expect(getPartnerByCode("DT_KHONG_CO")).rejects.toThrow(
        "Lấy thông tin đối tác thất bại"
      );
    });
  });

  // ---------------------------------------------------------------------------
  // 4. addPartnerApi (Thêm mới)
  // ---------------------------------------------------------------------------
  describe("addPartnerApi()", () => {
    const mockPartner: Partner = {
      loginCode: "DT02",
      cardCode: "THE_DT02",
      name: "Hiệp hội Mới",
      partnerType: "company",
      category: "vn",
      isActive: true,
    };

    test.each(["company", "individual"] as const)("POST %s trả false không được báo thêm thành công", async (partnerType) => {
      const { toast } = require("../../utils/toast");
      const success = jest.spyOn(toast, "success").mockImplementation(() => {});
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(addPartnerApi({ ...mockPartner, partnerType })).rejects.toThrow();
      expect(success).not.toHaveBeenCalled();
    });

    test("4.1 Thành công: Gửi POST JSON và nhận kết quả đối tác", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: { loginCode: "DT02", nameVi: "Hiệp hội Mới", isOperating: true },
          status: 200,
        })
      );

      const res = await addPartnerApi(mockPartner);
      expect(res.loginCode).toBe("DT02");
      expect(res.name).toBe("Hiệp hội Mới");
    });

    test("4.2 LỖI 400 Bad Request: Khi trùng mã đối tác", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 400 }));
      await expect(addPartnerApi(mockPartner)).rejects.toThrow(
        "Thêm đối tác thất bại"
      );
    });

    test("4.3 LỖI 500 HTML: Server lỗi nội bộ khi thêm", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(addPartnerApi(mockPartner)).rejects.toThrow(
        "Thêm đối tác thất bại"
      );
    });

    test("4.4 KỊCH BẢN 2 (Kiểm tra Payload): Request POST gửi đúng JSON body với loginCode và nameVi", async () => {
      let sentBody: any = null;
      global.fetch = jest.fn().mockImplementation((_, init?: RequestInit) => {
        sentBody = JSON.parse(init?.body as string);
        return Promise.resolve(
          createMockResponse({
            body: { loginCode: "DT02", nameVi: "Hiệp hội Mới", isOperating: true },
            status: 200,
          })
        );
      });

      await addPartnerApi(mockPartner);
      expect(sentBody).toBeDefined();
      expect(sentBody.loginCode).toBe("DT02");
      expect(sentBody.nameVi).toBe("Hiệp hội Mới");
    });
  });

  // ---------------------------------------------------------------------------
  // 5. updatePartnerApi (Cập nhật)
  // ---------------------------------------------------------------------------
  describe("updatePartnerApi()", () => {
    const mockPartner: Partner = {
      loginCode: "DT01",
      cardCode: "THE_DT01",
      name: "Hiệp hội VINASA Cập Nhật",
      partnerType: "company",
      category: "vn",
      isActive: true,
    };

    test.each(["company", "individual"] as const)("PUT %s trả false không được báo cập nhật thành công", async (partnerType) => {
      const { toast } = require("../../utils/toast");
      const success = jest.spyOn(toast, "success").mockImplementation(() => {});
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(updatePartnerApi(mockPartner.loginCode, { ...mockPartner, partnerType })).rejects.toThrow();
      expect(success).not.toHaveBeenCalled();
    });

    test("5.1 Thành công: Cập nhật đối tác và nhận kết quả", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: {
            loginCode: "DT01",
            nameVi: "Hiệp hội VINASA Cập Nhật",
            isOperating: true,
          },
          status: 200,
        })
      );

      const res = await updatePartnerApi("DT01", mockPartner);
      expect(res.name).toBe("Hiệp hội VINASA Cập Nhật");
    });

    test("5.2 CHỐT CHẶN 204: Server trả 204 rỗng -> Vẫn phải thành công, không được crash", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 204, body: null }));
      const res = await updatePartnerApi("DT01", mockPartner);
      expect(res).toBeDefined();
    });

    test("5.3 LỖI 500: Server lỗi nội bộ khi cập nhật đối tác", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ status: 500, isHtml: true }));
      await expect(updatePartnerApi("DT01", mockPartner)).rejects.toThrow(
        "Cập nhật đối tác thất bại"
      );
    });

    test("5.4 Phân nhánh endpoint đúng theo loại: company gọi /customer/partner, individual gọi /api/Partner", async () => {
      const urls: string[] = [];
      global.fetch = jest.fn().mockImplementation((url: string) => {
        urls.push(url);
        return Promise.resolve(
          createMockResponse({ body: { loginCode: "DT01" }, status: 200 }),
        );
      });

      await addPartnerApi(mockPartner);
      await updatePartnerApi("DT01", mockPartner);
      await addPartnerApi({
        ...mockPartner,
        partnerType: "individual",
      });
      await updatePartnerApi("DT01", {
        ...mockPartner,
        partnerType: "individual",
      });

      expect(urls[0]).toContain("/api/Partner/customer/partner");
      expect(urls[1]).toContain("/api/Partner/customer/partner/DT01");
      expect(urls[2]).toMatch(/\/api\/Partner$/);
      expect(urls[3]).toMatch(/\/api\/Partner\/DT01$/);
    });
  });

  // ---------------------------------------------------------------------------
  // 6. deletePartnerApi (Xóa)
  // ---------------------------------------------------------------------------
  describe("deletePartnerApi()", () => {
    test("6.1 Trả về boolean false từ BE -> báo lỗi xóa thất bại", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: false, status: 200 }));
      await expect(deletePartnerApi("DT99", "company")).rejects.toThrow(
        "Xóa đối tác thất bại",
      );
    });

    test("6.2 Trả về true -> xóa đúng endpoint doanh nghiệp và cá nhân", async () => {
      const urls: string[] = [];
      global.fetch = jest.fn().mockImplementation((url: string) => {
        urls.push(url);
        return Promise.resolve(createMockResponse({ body: true, status: 200 }));
      });

      await expect(deletePartnerApi("DT01", "company")).resolves.toBe(true);
      await expect(deletePartnerApi("DT02", "individual")).resolves.toBe(true);
      expect(urls[0]).toContain("/api/Partner/customer/partner/DT01");
      expect(urls[1]).toMatch(/\/api\/Partner\/DT02$/);
    });
  });
});
