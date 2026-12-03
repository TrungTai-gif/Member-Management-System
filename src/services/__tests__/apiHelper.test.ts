import {
  ApiStatusError,
  extractApiErrorReason,
  extractReasonFromBody,
  handleApiError,
  isAbortError,
  isNotFoundError,
  showApiErrorToast,
  withSignal,
} from "../apiHelper";
import { ApiError, CancelablePromise } from "../generated";
import { CancelError } from "../generated/core/CancelablePromise";

// Tạo lỗi đúng cấu trúc của client codegen mà không gửi request thật.
const createApiError = (status: number, body?: unknown): ApiError =>
  new ApiError(
    { method: "GET", url: "/api/test" },
    { url: "/api/test", ok: false, status, statusText: "API error", body },
    `HTTP ${status}`,
  );

// Chủ động điều khiển thời điểm phản hồi để kiểm tra hủy và kết quả trả muộn.
const createDeferred = <T>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
};

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe("ApiStatusError và nhận diện lỗi", () => {
  test("giữ message, status và kiểu Error để caller phân loại HTTP", () => {
    const error = new ApiStatusError("Không tìm thấy hội viên", 404);
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      name: "ApiStatusError",
      message: "Không tìm thấy hội viên",
      status: 404,
    });
    expect(isNotFoundError(error)).toBe(true);
  });

  test.each([400, 401, 403, 409, 500, 503])(
    "không xem HTTP %i là lỗi không tìm thấy",
    (status) => expect(isNotFoundError(new ApiStatusError("Lỗi", status))).toBe(false),
  );

  test.each([null, undefined, {}, { status: 404 }, new Error("404")])(
    "không nhận nhầm dữ liệu không phải ApiStatusError: %p",
    (error) => expect(isNotFoundError(error)).toBe(false),
  );

  test("nhận diện DOMException AbortError và CancelError thật từ codegen", () => {
    expect(isAbortError(new DOMException("Aborted", "AbortError"))).toBe(true);
    expect(isAbortError(new CancelError("Cancelled"))).toBe(true);
    expect(isAbortError({ name: "AbortError" })).toBe(true);
  });

  test.each([null, undefined, "AbortError", {}, new TypeError("Failed to fetch")])(
    "không nhận nhầm lỗi khác thành thao tác hủy: %p",
    (error) => expect(isAbortError(error)).toBe(false),
  );
});

describe("withSignal", () => {
  test.each([null, undefined, [], { count: 0 }].map((value) => ({ value })))(
    "giữ nguyên kết quả hợp lệ, kể cả rỗng: $value",
    async ({ value }) => {
      await expect(withSignal(Promise.resolve(value))).resolves.toBe(value);
    },
  );

  test("hủy CancelablePromise thật khi signal đã bị hủy trước đó", async () => {
    const controller = new AbortController();
    controller.abort();
    const onCancel = jest.fn();
    const request = new CancelablePromise<string>((_resolve, _reject, cancel) => {
      cancel(onCancel);
    });

    await expect(withSignal(request, controller.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(request.isCancelled).toBe(true);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  test("hủy tất cả request đang chờ dùng chung signal, mỗi request đúng một lần", async () => {
    const controller = new AbortController();
    const firstCancel = jest.fn();
    const secondCancel = jest.fn();
    const first = new CancelablePromise<void>((_resolve, _reject, cancel) => cancel(firstCancel));
    const second = new CancelablePromise<void>((_resolve, _reject, cancel) => cancel(secondCancel));
    const firstRequest = withSignal(first, controller.signal);
    const secondRequest = withSignal(second, controller.signal);

    controller.abort();
    controller.abort();
    await Promise.all([
      expect(firstRequest).rejects.toMatchObject({ name: "AbortError" }),
      expect(secondRequest).rejects.toMatchObject({ name: "AbortError" }),
    ]);
    expect(firstCancel).toHaveBeenCalledTimes(1);
    expect(secondCancel).toHaveBeenCalledTimes(1);
  });

  test("không trả kết quả của Promise thường khi signal đã bị hủy", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(withSignal(Promise.resolve("Kết quả cũ"), controller.signal))
      .rejects.toMatchObject({ name: "AbortError" });
  });

  test("từ chối Promise thường bị hủy thay vì trả kết quả đến muộn", async () => {
    const controller = new AbortController();
    const response = createDeferred<string>();
    const request = withSignal(response.promise, controller.signal);

    controller.abort();
    response.resolve("Kết quả cũ");
    await expect(request).rejects.toMatchObject({ name: "AbortError" });
  });

  test("hủy request cũ không hủy request mới có controller riêng", async () => {
    const oldController = new AbortController();
    const newController = new AbortController();
    const oldResponse = createDeferred<string>();
    const newResponse = createDeferred<string>();
    const oldRequest = withSignal(oldResponse.promise, oldController.signal);
    const newRequest = withSignal(newResponse.promise, newController.signal);

    oldController.abort();
    newResponse.resolve("Dữ liệu mới");
    oldResponse.resolve("Dữ liệu cũ");
    await Promise.all([
      expect(oldRequest).rejects.toMatchObject({ name: "AbortError" }),
      expect(newRequest).resolves.toBe("Dữ liệu mới"),
    ]);
  });

  test("gỡ listener khi request thành công; abort sau đó không gọi cancel", async () => {
    const controller = new AbortController();
    const added = jest.spyOn(controller.signal, "addEventListener");
    const removed = jest.spyOn(controller.signal, "removeEventListener");
    const request = new CancelablePromise<string>((resolve) => resolve("Thành công"));
    const cancel = jest.spyOn(request, "cancel");

    await expect(withSignal(request, controller.signal)).resolves.toBe("Thành công");
    expect(removed).toHaveBeenCalledWith("abort", added.mock.calls[0][1]);
    controller.abort();
    expect(cancel).not.toHaveBeenCalled();
  });

  test("gỡ listener khi request thất bại và giữ nguyên lỗi Network", async () => {
    const controller = new AbortController();
    const added = jest.spyOn(controller.signal, "addEventListener");
    const removed = jest.spyOn(controller.signal, "removeEventListener");
    const error = new TypeError("Failed to fetch");

    await expect(withSignal(Promise.reject(error), controller.signal)).rejects.toBe(error);
    expect(removed).toHaveBeenCalledWith("abort", added.mock.calls[0][1]);
  });

  test("chuẩn hóa CancelError kể cả khi không truyền signal", async () => {
    await expect(withSignal(Promise.reject(new CancelError("Cancelled"))))
      .rejects.toMatchObject({ name: "AbortError" });
  });

  test("giữ nguyên lỗi timeout của dependency, không biến thành AbortError", async () => {
    jest.useFakeTimers();
    const error = new DOMException("Request timed out", "TimeoutError");
    const request = new Promise<never>((_resolve, reject) => {
      setTimeout(() => reject(error), 1000);
    });
    const response = withSignal(request);
    jest.advanceTimersByTime(1000);
    await expect(response).rejects.toBe(error);
  });
});

describe("extractReasonFromBody", () => {
  test.each([null, undefined, "", "   ", 0, false, [], {}].map((body) => ({ body })))(
    "không bịa nguyên nhân khi body rỗng/không có thông báo: $body",
    ({ body }) => expect(extractReasonFromBody(body)).toBe(""),
  );

  test("đọc lỗi required trong ProblemDetails trước title chung", () => {
    const body = {
      title: "One or more validation errors occurred.",
      errors: { code: ["The Code field is required."] },
    };
    expect(extractReasonFromBody(body)).toBe("Thiếu thông tin bắt buộc (Code).");
    expect(extractReasonFromBody(JSON.stringify(body))).toBe("Thiếu thông tin bắt buộc (Code).");
  });

  test("bỏ qua phần tử lỗi rỗng hoặc không phải chuỗi để lấy nguyên nhân hợp lệ", () => {
    expect(extractReasonFromBody({ errors: { first: [null, 0, " "], email: ["Email không hợp lệ"] } }))
      .toBe("Email không hợp lệ");
  });

  test.each(["detail", "message", "msg", "error", "title"])(
    "đọc thông báo nghiệp vụ từ trường %s",
    (key) => expect(extractReasonFromBody({ [key]: "  Mã đã tồn tại  " })).toBe("Mã đã tồn tại"),
  );

  test("không hiển thị body HTML thay cho thông báo cho người dùng", () => {
    expect(extractReasonFromBody("  <!DOCTYPE html><html>Server error</html>")).toBe("");
  });

  test("tiếp tục lấy message khi detail chỉ chứa HTML không dùng được", () => {
    expect(extractReasonFromBody({ detail: "<html>Proxy error</html>", message: "Dịch vụ tạm thời gián đoạn" }))
      .toBe("Dịch vụ tạm thời gián đoạn");
  });

  test("không bỏ mất message cụ thể khi detail chỉ là lỗi lưu dữ liệu chung", () => {
    expect(extractReasonFromBody({
      detail: "An error occurred while saving the entity changes. See the inner exception for details.",
      message: "Mã hội viên đã tồn tại",
    })).toBe("Mã hội viên đã tồn tại");
  });

  test.each([
    ['23505: duplicate key value violates unique constraint "PK_Members"', "Mã đăng nhập đã tồn tại trong hệ thống."],
    ['23505: duplicate key value violates unique constraint "IX_Users_Email"', "Email đã tồn tại trong hệ thống."],
    ['23505: duplicate key value violates unique constraint "PK_Sponsors"', "Dữ liệu bị trùng khóa duy nhất trong hệ thống."],
    ['22001: value too long for type character varying(50)', "Dữ liệu vượt quá độ dài tối đa (50 ký tự)."],
    ['23502: null value in column "Name" violates not-null constraint', "Thiếu dữ liệu bắt buộc (Name)."],
    ['23503: violates foreign key constraint "FK_Field_Industry"', "Dữ liệu tham chiếu không hợp lệ (FK_Field_Industry)."],
    ["A customer or member with this login code already exists.", "Mã đăng nhập đã tồn tại trong hệ thống."],
    ["A possible object cycle was detected.", "Không thể xử lý phản hồi từ hệ thống."],
  ])("chuyển lỗi backend thành lý do ngắn gọn: %s", (body, expected) => {
    expect(extractReasonFromBody(body)).toBe(expected);
  });

  test("ẩn khách hàng khác khỏi lỗi trùng email người liên hệ", () => {
    expect(extractReasonFromBody("Contact có email 'an@example.test' đã thuộc khách hàng KH001"))
      .toBe("Contact có email 'an@example.test' đã tồn tại.");
  });

  test("chỉ lấy nguyên nhân inner exception, không đưa stack trace và header vào toast", () => {
    const body = "System.Exception: Save failed\r\n ---> System.InvalidOperationException: Invalid member\r\n   at Hca.Service.Save()\r\nHEADERS\r\nAuthorization: Bearer secret-test-value";
    const reason = extractReasonFromBody(body);
    expect(reason).toBe("Invalid member");
    expect(reason).not.toMatch(/HEADERS|Authorization|secret-test-value|Hca.Service/);
  });

  test.each([180, 181])("giới hạn thông báo tại biên %i ký tự", (length) => {
    const reason = extractReasonFromBody("x".repeat(length));
    expect(reason).toHaveLength(180);
    expect(reason).toBe(length === 180 ? "x".repeat(180) : "x".repeat(177) + "...");
  });
});

describe("extractApiErrorReason và showApiErrorToast", () => {
  test("lấy lỗi validation từ ApiError thật thay vì statusText kỹ thuật", () => {
    const error = createApiError(400, { errors: { email: ["Email không hợp lệ"] } });
    expect(extractApiErrorReason(error)).toBe("Email không hợp lệ");
  });

  test("giữ nguyên nguyên nhân của Error thường sau khi chuẩn hóa khoảng trắng", () => {
    expect(extractApiErrorReason(new Error("  Failed   to fetch  "))).toBe("Failed to fetch");
    expect(extractApiErrorReason(undefined)).toBe("");
  });

  test("không khôi phục HTML đã bị loại bỏ khi lỗi là ApiStatusError", () => {
    expect(extractApiErrorReason(new ApiStatusError("<html>Server stack trace</html>", 502)))
      .toBe("");
  });

  test("toast đúng một lần, không lặp tiêu đề thao tác trong phần nguyên nhân", () => {
    const notify = jest.fn();
    showApiErrorToast(notify, new ApiStatusError("Thêm hội viên thất bại: Email đã tồn tại", 409), "Thêm hội viên thất bại");
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith("Email đã tồn tại", "Thêm hội viên thất bại");
  });

  test("dùng fallback khi lỗi không có lý do cụ thể hoặc chỉ lặp tiêu đề", () => {
    const notify = jest.fn();
    showApiErrorToast(notify, new Error("Lưu thất bại"), "Lưu thất bại", "Vui lòng thử lại sau.");
    expect(notify).toHaveBeenCalledWith("Vui lòng thử lại sau.", "Lưu thất bại");
  });

  test("toast dùng fallback an toàn khi backend trả HTML trong ApiStatusError", () => {
    const notify = jest.fn();
    showApiErrorToast(notify, new ApiStatusError("<html>Private server details</html>", 500), "Lưu thất bại");
    expect(notify).toHaveBeenCalledWith("Vui lòng kiểm tra lại thông tin và thử lại.", "Lưu thất bại");
  });

  test("không đưa HTML trở lại sau khi tách tiêu đề thao tác khỏi lỗi", () => {
    const notify = jest.fn();
    showApiErrorToast(notify, new ApiStatusError("Lưu thất bại: <html>Private server details</html>", 500), "Lưu thất bại");
    expect(notify).toHaveBeenCalledWith("Vui lòng kiểm tra lại thông tin và thử lại.", "Lưu thất bại");
  });
});

describe("handleApiError", () => {
  test.each([400, 401, 403, 404, 409, 422, 500, 503])(
    "giữ HTTP %i để caller xử lý đúng, không nuốt lỗi thành kết quả thành công",
    (status) => {
      expect(() => handleApiError(createApiError(status, { message: "Không thể xử lý" }), "Tải thất bại"))
        .toThrow(expect.objectContaining({ name: "ApiStatusError", status, message: "Tải thất bại: Không thể xử lý" }));
    },
  );

  test("fallback cho body HTML, không nối chi tiết server vào lỗi", () => {
    expect(() => handleApiError(createApiError(502, "<html>Proxy error</html>"), "Tải thất bại"))
      .toThrow(expect.objectContaining({ status: 502, message: "Tải thất bại" }));
  });

  test("giữ nguyên ApiStatusError đã phân loại", async () => {
    const error = new ApiStatusError("Không tìm thấy hồ sơ", 404);
    await expect(Promise.resolve().then(() => handleApiError(error, "Lỗi khác")))
      .rejects.toBe(error);
  });

  test.each([
    new TypeError("Failed to fetch"),
    new SyntaxError("Invalid response JSON"),
    new Error("Dependency failed"),
  ])("giữ nguyên lỗi Network/parse/dependency thay vì thay bằng HTTP giả: %p", async (error) => {
    await expect(Promise.resolve().then(() => handleApiError(error, "Fallback")))
      .rejects.toBe(error);
  });

  test.each([new CancelError("Cancelled"), new DOMException("Aborted", "AbortError")])(
    "chuẩn hóa lỗi hủy thành AbortError để caller không báo thất bại: %p",
    (error) => {
      expect(() => handleApiError(error, "Thao tác thất bại"))
        .toThrow(expect.objectContaining({ name: "AbortError" }));
    },
  );

  test.each([null, undefined, "server failure", {}])("fallback với lỗi không rõ cấu trúc: %p", (error) => {
    expect(() => handleApiError(error, "Không thể tải dữ liệu")).toThrow("Không thể tải dữ liệu");
  });
});
