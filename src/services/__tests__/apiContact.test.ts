import { getContactInfo, updateContactInfo } from "../apiContact";
import { createMockResponse } from "../../utils/testHelpers";
import { toast } from "../../utils/toast";
import { validateContact } from "../../utils/validate/validateContact";

jest.mock("../../utils/toast", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

describe("API Liên hệ (apiContact & validateContact)", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test("GET HTML không được chuẩn hóa thành thông tin liên hệ trống", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: "<html>Login</html>", isHtml: true }));
    await expect(getContactInfo()).rejects.toThrow();
  });

  test("GET đã hủy không gửi fetch hoặc phát Toast lỗi", async () => {
    const controller = new AbortController();
    controller.abort();
    global.fetch = jest.fn();
    await expect(getContactInfo(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  test("GET HTTP 500 giữ status để page xử lý", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 500 }));
    await expect(getContactInfo()).rejects.toMatchObject({ status: 500 });
  });

  test("GET network lỗi không được tạo cấu hình trống thành công", async () => {
    const error = new TypeError("Failed to fetch");
    global.fetch = jest.fn().mockRejectedValue(error);
    await expect(getContactInfo()).rejects.toBe(error);
  });

  const contact = { hotline: "0903123456", website: "https://example.test", fanpage: "HCA", email: "hca@example.test", address: "Địa chỉ", coordinates: "0,0" };

  test.each([false, "<html>Login</html>"])("PUT response %j không được phát Toast thành công", async (body) => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
    await expect(updateContactInfo(contact)).rejects.toThrow();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  test("PUT 204 giữ toàn bộ giá trị đã gửi, kể cả tọa độ 0,0", async () => {
    const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
    global.fetch = fetchMock;
    await expect(updateContactInfo(contact)).resolves.toEqual(contact);
    expect(fetchMock).toHaveBeenCalledWith("/api/Contact", expect.objectContaining({ method: "PUT", body: JSON.stringify(contact) }));
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  test("PUT network lỗi không phát Toast thành công", async () => {
    const error = new TypeError("Failed to fetch");
    global.fetch = jest.fn().mockRejectedValue(error);
    await expect(updateContactInfo(contact)).rejects.toBe(error);
    expect(toast.success).not.toHaveBeenCalled();
  });

  test("getContactInfo lấy dữ liệu từ GET /api/Contact và chuẩn hóa null", async () => {
    let calledUrl = "";
    global.fetch = jest.fn().mockImplementation((url: string) => {
      calledUrl = url;
      return Promise.resolve(
        createMockResponse({
          body: {
            hotline: "(+84) 283 932 0999",
            website: "www.hca.org.vn",
            fanpage: "HCAVietNam",
            email: "hca@hca.org.vn",
            address: "224 Điện Biên Phủ",
            coordinates: null,
          },
          status: 200,
        }),
      );
    });

    const data = await getContactInfo();
    expect(calledUrl).toBe("/api/Contact");
    expect(data).toEqual({
      hotline: "(+84) 283 932 0999",
      website: "www.hca.org.vn",
      fanpage: "HCAVietNam",
      email: "hca@hca.org.vn",
      address: "224 Điện Biên Phủ",
      coordinates: "",
    });
  });

  test("updateContactInfo gọi PUT /api/Contact và hiển thị toast thành công", async () => {
    let calledUrl = "";
    let calledMethod = "";
    global.fetch = jest
      .fn()
      .mockImplementation((url: string, init?: RequestInit) => {
        calledUrl = url;
        calledMethod = init?.method ?? "";
        return Promise.resolve(
          createMockResponse({
            body: {
              hotline: "02839320999",
              website: "www.hca.org.vn",
              fanpage: "HCAVietNam",
              email: "hca@hca.org.vn",
              address: "Địa chỉ mới",
              coordinates: "10.78, 106.68",
            },
            status: 200,
          }),
        );
      });

    const updated = await updateContactInfo({
      hotline: "02839320999",
      website: "www.hca.org.vn",
      fanpage: "HCAVietNam",
      email: "hca@hca.org.vn",
      address: "Địa chỉ mới",
      coordinates: "10.78, 106.68",
    });

    expect(calledUrl).toBe("/api/Contact");
    expect(calledMethod).toBe("PUT");
    expect(updated.address).toBe("Địa chỉ mới");
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  test("updateContactInfo báo toast lỗi khi API thất bại", async () => {
    global.fetch = jest.fn().mockResolvedValue(
      createMockResponse({
        body: { message: "Lỗi máy chủ" },
        status: 500,
      }),
    );

    await expect(
      updateContactInfo({
        hotline: "02839320999",
        website: "www.hca.org.vn",
        fanpage: "HCAVietNam",
        email: "hca@hca.org.vn",
        address: "Địa chỉ mới",
        coordinates: "",
      }),
    ).rejects.toThrow();
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  test("validateContact chấp nhận (+84) và kiểm tra tọa độ nếu có nhập", () => {
    const valid = validateContact({
      hotline: "(+84) 283 932 0999",
      website: "www.hca.org.vn",
      fanpage: "https://facebook.com/HCAVietNam",
      email: "hca@hca.org.vn",
      address: "224 Điện Biên Phủ",
      coordinates: "10.782095897064256, 106.68896174907589",
    });
    expect(valid).toEqual({});

    const invalidCoords = validateContact({
      hotline: "(+84) 283 932 0999",
      website: "www.hca.org.vn",
      fanpage: "https://facebook.com/HCAVietNam",
      email: "hca@hca.org.vn",
      address: "224 Điện Biên Phủ",
      coordinates: "sai-dinh-dang",
    });
    expect(invalidCoords.coordinates).toBeTruthy();
  });
});
