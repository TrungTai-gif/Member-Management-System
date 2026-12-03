import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useCategoryResource, type CategoryResourceOptions } from "../useCategoryResource";
import { subscribeToast, type ToastItem } from "../../utils/toast";
import { CancelError } from "../../services/generated/core/CancelablePromise";

type Category = { code: string; name: string; description?: string | null };
type Item = { id: string; code: string; name: string; description: string };
type UpdatePayload = { name: string; description?: string };
type Options = CategoryResourceOptions<Item, Category, UpdatePayload>;
type Resource = ReturnType<typeof useCategoryResource<Item, Category, UpdatePayload>>;

const original: Category[] = [{ code: "CN01", name: "Công nghệ", description: null }];
const updated: Category[] = [{ code: "CN02", name: "Giáo dục", description: "Đào tạo" }];
const payload: Category = { code: "CN02", name: "Giáo dục", description: "Đào tạo" };
const updatePayload: UpdatePayload = { name: "Giáo dục", description: "Đào tạo" };

// Mapper đầu vào như các trang Danh mục, có dùng index để kiểm tra thứ tự.
const mapItem = (item: Category, index: number): Item => ({
  id: item.code || String(index + 1),
  code: item.code,
  name: item.name,
  description: item.description ?? "",
});

// Chủ động cho response trả về ngược thứ tự, không dùng API hoặc thời gian thật.
function createDeferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

// Chỉ thay callback I/O; hook, vòng đời React và Toast vẫn chạy thật.
function renderResource(overrides: Partial<Options> = {}) {
  const options: Options = {
    resourceLabel: "ngành",
    list: jest.fn().mockResolvedValue([]),
    mapItem,
    ...overrides,
  };
  return {
    ...renderHook((props: Options) => useCategoryResource(props), { initialProps: options }),
    options,
  };
}

let messages: ToastItem[];
let unsubscribe: () => void;
beforeEach(() => {
  messages = [];
  unsubscribe = subscribeToast((message) => messages.push(message));
});
afterEach(() => {
  cleanup();
  unsubscribe();
  jest.restoreAllMocks();
});

describe("useCategoryResource — danh sách và vòng đời", () => {
  test("đang tải ban đầu, truyền signal và map đầy đủ dữ liệu/index", async () => {
    const response = createDeferred<unknown[]>();
    const list = jest.fn().mockReturnValue(response.promise);
    const { result } = renderResource({ list });
    expect(result.current.loading).toBe(true);
    expect(list).toHaveBeenCalledWith(expect.any(AbortSignal));
    expect(result.current.items).toEqual([]);
    await act(async () => response.resolve([...original, { code: "", name: "Chưa có mã" }]));
    expect(result.current.items).toEqual([
      { id: "CN01", code: "CN01", name: "Công nghệ", description: "" },
      { id: "2", code: "", name: "Chưa có mã", description: "" },
    ]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(messages).toEqual([]);
  });

  test.each([[], null, undefined])("response rỗng %j giữ tương thích danh mục cũ", async (body) => {
    const { result } = renderResource({ list: jest.fn().mockResolvedValue(body) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items).toEqual([]);
    expect(result.current.error).toBeNull();
    expect(messages).toEqual([]);
  });

  test.each([{}, false, "<html>error</html>"])("response sai dạng %j không được coi là tải thành công", async (body) => {
    const { result } = renderResource({ list: jest.fn().mockResolvedValue(body) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items).toEqual([]);
    expect(result.current.error).toEqual(expect.any(String));
    expect(messages).toEqual([expect.objectContaining({ type: "error" })]);
  });

  test.each([
    { label: "Network", failure: new TypeError("Failed to fetch"), expected: "Không thể tải danh sách ngành. Vui lòng thử lại." },
    { label: "Timeout", failure: new DOMException("Hết thời gian chờ", "TimeoutError"), expected: "Hết thời gian chờ" },
    { label: "HTTP 403", failure: { status: 403, body: { message: "Không đủ quyền" }, message: "Generic" }, expected: "Không đủ quyền" },
    { label: "ProblemDetails", failure: { body: { title: "Dịch vụ chưa sẵn sàng" } }, expected: "Dịch vụ chưa sẵn sàng" },
    { label: "Validation", failure: { body: { title: "One or more validation errors occurred.", errors: { Name: ["Tên không hợp lệ"] } } }, expected: "Tên không hợp lệ" },
    { label: "body sai kiểu", failure: { body: { message: { detail: "invalid" }, title: "Không tải được danh mục" } }, expected: "Không tải được danh mục" },
  ])("$label trả error và đúng một Toast, không biến thành thành công", async ({ failure, expected }) => {
    const { result } = renderResource({ list: jest.fn().mockRejectedValue(failure) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe(expected);
    expect(result.current.items).toEqual([]);
    expect(messages).toEqual([expect.objectContaining({ type: "error", message: expected })]);
  });

  test.each([null, undefined, new Error("<html>stack trace</html>")])("lỗi không có lý do hiển thị được dùng thông báo dự phòng: %j", async (failure) => {
    const { result } = renderResource({ list: jest.fn().mockRejectedValue(failure) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Không thể tải danh sách ngành. Vui lòng thử lại.");
    expect(messages).toEqual([expect.objectContaining({ type: "error", message: result.current.error })]);
  });

  test("mapper lỗi không ghi danh sách mới dở dang và vẫn kết thúc loading", async () => {
    const { result } = renderResource({ list: jest.fn().mockResolvedValue([null]) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items).toEqual([]);
    expect(result.current.error).toEqual(expect.any(String));
    expect(messages.filter((message) => message.type === "success")).toEqual([]);
  });

  test("enabled=false không tự gọi API, bật lên mới tải và giữ cache khi đổi tab", async () => {
    const list = jest.fn().mockResolvedValue(original);
    const { result, rerender, options } = renderResource({ enabled: false, list });
    expect(result.current.loading).toBe(false);
    expect(list).not.toHaveBeenCalled();
    rerender({ ...options, enabled: true });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items[0].code).toBe("CN01");
    rerender({ ...options, enabled: false });
    rerender({ ...options, enabled: true });
    expect(list).toHaveBeenCalledTimes(1);
    expect(result.current.items[0].code).toBe("CN01");
  });

  test("tắt resource đang tải phải ngừng loading dù callback không xử lý abort", async () => {
    const response = createDeferred<unknown[]>();
    const list = jest.fn().mockReturnValue(response.promise);
    const { result, rerender, options } = renderResource({ list });
    const signal = list.mock.calls[0][0];
    rerender({ ...options, enabled: false });
    const loadingAfterDisable = result.current.loading;
    await act(async () => response.resolve(original));
    expect(signal.aborted).toBe(true);
    expect(loadingAfterDisable).toBe(false);
    expect(result.current.items).toEqual([]);
    expect(messages).toEqual([]);
  });

  test("tắt refresh giữa chừng rồi bật lại phải tải mới, không giữ cache chưa cập nhật", async () => {
    const refresh = createDeferred<unknown[]>();
    const list = jest.fn().mockResolvedValueOnce(original).mockReturnValueOnce(refresh.promise).mockResolvedValueOnce(updated);
    const { result, rerender, options } = renderResource({ list });
    await waitFor(() => expect(result.current.loading).toBe(false));
    let running!: Promise<void>;
    act(() => { running = result.current.reload(); });
    rerender({ ...options, enabled: false });
    const loadingAfterDisable = result.current.loading;
    await act(async () => { refresh.resolve(original); await running; });
    rerender({ ...options, enabled: true });
    await waitFor(() => expect(result.current.items[0].code).toBe("CN02"));
    expect(list).toHaveBeenCalledTimes(3);
    expect(loadingAfterDisable).toBe(false);
    expect(result.current.error).toBeNull();
    expect(messages).toEqual([]);
  });

  test("reload tường minh vẫn dùng được khi tắt tải tự động", async () => {
    const list = jest.fn().mockResolvedValue(original);
    const { result } = renderResource({ enabled: false, list });
    await act(async () => result.current.reload());
    expect(list).toHaveBeenCalledTimes(1);
    expect(result.current.items[0].code).toBe("CN01");
    expect(result.current.loading).toBe(false);
  });

  test("reload thành công sau lỗi xóa error cũ và không tự lặp request", async () => {
    const list = jest.fn().mockRejectedValueOnce(new Error("Offline")).mockResolvedValueOnce(original);
    const { result } = renderResource({ list });
    await waitFor(() => expect(result.current.error).toBe("Offline"));
    await act(async () => result.current.reload());
    expect(result.current.error).toBeNull();
    expect(result.current.items[0].code).toBe("CN01");
    expect(list).toHaveBeenCalledTimes(2);
    expect(messages).toHaveLength(1);
  });

  test("refresh lỗi sau khi đã có dữ liệu phải cho tải lại khi quay về tab", async () => {
    const list = jest.fn().mockResolvedValueOnce(original).mockRejectedValueOnce(new Error("Refresh failed")).mockResolvedValueOnce(updated);
    const { result, rerender, options } = renderResource({ list });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => result.current.reload());
    expect(result.current.error).toBe("Refresh failed");
    expect(list).toHaveBeenCalledTimes(2);
    rerender({ ...options, enabled: false });
    rerender({ ...options, enabled: true });
    await waitFor(() => expect(result.current.items[0]?.code).toBe("CN02"));
    expect(result.current.error).toBeNull();
    expect(list).toHaveBeenCalledTimes(3);
    expect(messages).toEqual([expect.objectContaining({ type: "error", message: "Refresh failed" })]);
  });

  test.each([new DOMException("Canceled", "AbortError"), new CancelError("Canceled")])("hủy request giữ dữ liệu cũ, không phát Toast: %p", async (failure) => {
    const list = jest.fn().mockResolvedValueOnce(original).mockRejectedValueOnce(failure);
    const { result } = renderResource({ list });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => result.current.reload());
    expect(result.current.items[0]?.code).toBe("CN01");
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(messages).toEqual([]);
  });

  test("signal đã hủy không gửi request, không hủy request khác đang chạy", async () => {
    const response = createDeferred<unknown[]>();
    const list = jest.fn().mockReturnValue(response.promise);
    const { result } = renderResource({ enabled: false, list });
    let running!: Promise<void>;
    act(() => { running = result.current.reload(); });
    const controller = new AbortController();
    controller.abort();
    let canceled!: Promise<void>;
    act(() => { canceled = result.current.reload(controller.signal); });
    const loadingWhileRunning = result.current.loading;
    await act(async () => { response.resolve(original); await Promise.all([running, canceled]); });
    expect(list).toHaveBeenCalledTimes(1);
    expect(loadingWhileRunning).toBe(true);
    expect(result.current.items[0].code).toBe("CN01");
  });

  test("abort trong lúc chờ phải ngừng loading dù list chưa trả về", async () => {
    const response = createDeferred<unknown[]>();
    const list = jest.fn().mockReturnValue(response.promise);
    const { result } = renderResource({ enabled: false, list });
    const controller = new AbortController();
    let running!: Promise<void>;
    act(() => { running = result.current.reload(controller.signal); });
    await act(async () => controller.abort());
    const loadingAfterAbort = result.current.loading;
    await act(async () => { response.resolve(original); await running; });
    expect(loadingAfterAbort).toBe(false);
    expect(result.current.items).toEqual([]);
    expect(messages).toEqual([]);
  });

  test.each(["success", "error"] as const)("response cũ trả %s muộn không ghi đè dữ liệu mới hoặc phát Toast", async (outcome) => {
    const older = createDeferred<unknown[]>();
    const newer = createDeferred<unknown[]>();
    const list = jest.fn().mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
    const { result } = renderResource({ enabled: false, list });
    let first!: Promise<void>;
    let second!: Promise<void>;
    act(() => { first = result.current.reload(); second = result.current.reload(); });
    await act(async () => { newer.resolve(updated); await second; });
    await act(async () => {
      if (outcome === "success") older.resolve(original);
      else older.reject(new Error("Old request failed"));
      await first;
    });
    expect(result.current.items).toEqual([{ id: "CN02", code: "CN02", name: "Giáo dục", description: "Đào tạo" }]);
    expect(result.current.error).toBeNull();
    expect(messages).toEqual([]);
  });

  test("request cũ hoàn tất không tắt loading của request mới", async () => {
    const older = createDeferred<unknown[]>();
    const newer = createDeferred<unknown[]>();
    const list = jest.fn().mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
    const { result } = renderResource({ enabled: false, list });
    let first!: Promise<void>;
    let second!: Promise<void>;
    act(() => { first = result.current.reload(); second = result.current.reload(); });
    const previousSignal = list.mock.calls[0][0];
    await act(async () => { older.resolve(original); await first; });
    const loadingWhileNewer = result.current.loading;
    await act(async () => { newer.resolve(updated); await second; });
    expect(previousSignal).toBeInstanceOf(AbortSignal);
    expect(previousSignal?.aborted).toBe(true);
    expect(loadingWhileNewer).toBe(true);
    expect(result.current.items[0].code).toBe("CN02");
  });

  test("unmount hủy reload thủ công và chặn Toast lỗi trả về muộn", async () => {
    const response = createDeferred<unknown[]>();
    const list = jest.fn().mockReturnValue(response.promise);
    const { result, unmount } = renderResource({ enabled: false, list });
    let running!: Promise<void>;
    act(() => { running = result.current.reload(); });
    const signal = list.mock.calls[0][0];
    unmount();
    await act(async () => { response.reject(new Error("Late error")); await running; });
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(signal?.aborted).toBe(true);
    expect(messages).toEqual([]);
  });

  test("callback reload giữ từ component đã unmount không được gọi API", async () => {
    const list = jest.fn().mockResolvedValue(original);
    const { result, unmount } = renderResource({ enabled: false, list });
    const reload = result.current.reload;
    unmount();
    await act(async () => reload());
    expect(list).not.toHaveBeenCalled();
  });

  test("StrictMode hủy lượt mount cũ, chỉ giữ kết quả lượt đang hoạt động", async () => {
    const abandoned = createDeferred<unknown[]>();
    const list = jest.fn().mockReturnValueOnce(abandoned.promise).mockResolvedValueOnce(updated);
    const { result } = renderHook(() => useCategoryResource<Item, Category, UpdatePayload>({ resourceLabel: "ngành", list, mapItem }), { reactStrictMode: true });
    await waitFor(() => expect(result.current.items[0]?.code).toBe("CN02"));
    await act(async () => abandoned.resolve(original));
    expect(list).toHaveBeenCalledTimes(2);
    expect(list.mock.calls[0][0].aborted).toBe(true);
    expect(result.current.items[0].code).toBe("CN02");
    expect(result.current.loading).toBe(false);
    expect(messages).toEqual([]);
  });
});

const actions = [
  { name: "create", key: "create", call: (resource: Resource) => resource.createItem(payload), args: [payload] },
  { name: "update", key: "update", call: (resource: Resource) => resource.updateItem("CN02", updatePayload), args: ["CN02", updatePayload] },
  { name: "delete", key: "remove", call: (resource: Resource) => resource.deleteItem("CN02"), args: ["CN02"] },
] as const;

describe.each(actions)("useCategoryResource — $name", ({ key, call, args }) => {
  test("gửi đúng payload, giữ submitting tới khi refresh xong và hiển thị dữ liệu mới", async () => {
    const writeResponse = createDeferred<unknown>();
    const refreshResponse = createDeferred<unknown[]>();
    const write = jest.fn().mockReturnValue(writeResponse.promise);
    const list = jest.fn().mockReturnValue(refreshResponse.promise);
    const { result } = renderResource({ enabled: false, list, [key]: write });
    let running!: Promise<boolean>;
    act(() => { running = call(result.current); });
    expect(result.current.submitting).toBe(true);
    expect(write).toHaveBeenCalledWith(...args);
    expect(list).not.toHaveBeenCalled();
    await act(async () => writeResponse.resolve({ code: "CN02" }));
    expect(list).toHaveBeenCalledTimes(1);
    expect(result.current.submitting).toBe(true);
    let saved: boolean | undefined;
    await act(async () => { refreshResponse.resolve(updated); saved = await running; });
    expect(saved).toBe(true);
    expect(result.current.submitting).toBe(false);
    expect(result.current.loading).toBe(false);
    expect(result.current.actionError).toBeNull();
    expect(result.current.items[0].code).toBe("CN02");
    expect(messages).toEqual([expect.objectContaining({ type: "success" })]);
  });

  test("ACK rỗng như HTTP 204 vẫn là thao tác thành công", async () => {
    const write = jest.fn().mockResolvedValue(undefined);
    const { result } = renderResource({ enabled: false, [key]: write });
    let saved: boolean | undefined;
    await act(async () => { saved = await call(result.current); });
    expect(saved).toBe(true);
    expect(messages).toEqual([expect.objectContaining({ type: "success" })]);
  });

  test("callback trả false không được reload hoặc thông báo thành công", async () => {
    const write = jest.fn().mockResolvedValue(false);
    const list = jest.fn().mockResolvedValue(updated);
    const { result } = renderResource({ enabled: false, list, [key]: write });
    let saved: boolean | undefined;
    await act(async () => { saved = await call(result.current); });
    expect(saved).toBe(false);
    expect(list).not.toHaveBeenCalled();
    expect(result.current.actionError).toEqual(expect.any(String));
    expect(result.current.submitting).toBe(false);
    expect(messages).toEqual([expect.objectContaining({ type: "error" })]);
  });

  test.each([
    new TypeError("Failed to fetch"),
    new DOMException("Hết thời gian chờ", "TimeoutError"),
    { status: 403, body: { message: "Không đủ quyền" } },
    { status: 500, body: { title: "Dịch vụ đang lỗi" } },
  ])("lỗi I/O %p giữ danh sách, kết thúc submitting và chỉ báo lỗi một lần", async (failure) => {
    const write = jest.fn().mockRejectedValue(failure);
    const list = jest.fn().mockResolvedValue(original);
    const { result } = renderResource({ list, [key]: write });
    await waitFor(() => expect(result.current.loading).toBe(false));
    let saved: boolean | undefined;
    await act(async () => { saved = await call(result.current); });
    expect(saved).toBe(false);
    expect(list).toHaveBeenCalledTimes(1);
    expect(result.current.items[0].code).toBe("CN01");
    expect(result.current.actionError).toEqual(expect.any(String));
    expect(result.current.submitting).toBe(false);
    expect(messages).toEqual([expect.objectContaining({ type: "error" })]);
  });

  test("chưa cấu hình callback thì trả false, không gửi request hay thông báo", async () => {
    const { result, options } = renderResource({ enabled: false });
    let saved: boolean | undefined;
    await act(async () => { saved = await call(result.current); });
    expect(saved).toBe(false);
    expect(result.current.submitting).toBe(false);
    expect(options.list).not.toHaveBeenCalled();
    expect(messages).toEqual([]);
  });

  test("hai lần submit cùng lượt chỉ gửi một request ghi", async () => {
    const response = createDeferred<unknown>();
    const write = jest.fn().mockReturnValue(response.promise);
    const { result, options } = renderResource({ enabled: false, [key]: write });
    let first!: Promise<boolean>;
    let duplicate!: Promise<boolean>;
    act(() => { first = call(result.current); duplicate = call(result.current); });
    const submittingWhileWaiting = result.current.submitting;
    let outcomes: boolean[] = [];
    await act(async () => { response.resolve(undefined); outcomes = await Promise.all([first, duplicate]); });
    expect(write).toHaveBeenCalledTimes(1);
    expect(outcomes).toEqual([true, false]);
    expect(options.list).toHaveBeenCalledTimes(1);
    expect(submittingWhileWaiting).toBe(true);
    expect(result.current.submitting).toBe(false);
    expect(messages).toEqual([expect.objectContaining({ type: "success" })]);
  });

  test("thất bại rồi thử lại được, xóa actionError cũ khi gửi lần mới", async () => {
    const response = createDeferred<unknown>();
    const write = jest.fn().mockRejectedValueOnce(new Error("First failed")).mockReturnValueOnce(response.promise);
    const { result } = renderResource({ enabled: false, [key]: write });
    await act(async () => { await call(result.current); });
    expect(result.current.actionError).toBe("First failed");
    let retry!: Promise<boolean>;
    act(() => { retry = call(result.current); });
    expect(result.current.actionError).toBeNull();
    expect(result.current.submitting).toBe(true);
    let saved: boolean | undefined;
    await act(async () => { response.resolve(undefined); saved = await retry; });
    expect(saved).toBe(true);
    expect(write).toHaveBeenCalledTimes(2);
    expect(result.current.submitting).toBe(false);
  });

  test("đã lưu nhưng GET refresh lỗi vẫn trả true, tránh người dùng gửi trùng", async () => {
    const write = jest.fn().mockResolvedValue(undefined);
    const list = jest.fn().mockRejectedValue(new Error("Refresh failed"));
    const { result } = renderResource({ enabled: false, list, [key]: write });
    let saved: boolean | undefined;
    await act(async () => { saved = await call(result.current); });
    expect(saved).toBe(true);
    expect(result.current.error).toBe("Refresh failed");
    expect(result.current.actionError).toBeNull();
    expect(result.current.submitting).toBe(false);
    expect(messages.map((message) => message.type)).toEqual(["error", "success"]);
  });

  test.each([new DOMException("Canceled", "AbortError"), new CancelError("Canceled")])("thao tác bị hủy không phát Toast lỗi hoặc thành công: %p", async (failure) => {
    const write = jest.fn().mockRejectedValue(failure);
    const { result, options } = renderResource({ enabled: false, [key]: write });
    let saved: boolean | undefined;
    await act(async () => { saved = await call(result.current); });
    expect(saved).toBe(false);
    expect(result.current.actionError).toBeNull();
    expect(result.current.submitting).toBe(false);
    expect(options.list).not.toHaveBeenCalled();
    expect(messages).toEqual([]);
  });

  test.each(["success", "error"] as const)("response ghi trả %s sau unmount không reload hoặc phát Toast", async (outcome) => {
    const response = createDeferred<unknown>();
    const write = jest.fn().mockReturnValue(response.promise);
    const { result, unmount, options } = renderResource({ enabled: false, [key]: write });
    let running!: Promise<boolean>;
    act(() => { running = call(result.current); });
    unmount();
    let saved: boolean | undefined;
    await act(async () => {
      if (outcome === "success") response.resolve(undefined);
      else response.reject(new Error("Late write failure"));
      saved = await running;
    });
    expect(saved).toBe(outcome === "success");
    expect(options.list).not.toHaveBeenCalled();
    expect(messages).toEqual([]);
  });

  test("callback ghi giữ sau unmount không được gửi thêm request", async () => {
    const write = jest.fn().mockResolvedValue(undefined);
    const { result, unmount, options } = renderResource({ enabled: false, [key]: write });
    const resource = result.current;
    unmount();
    let saved: boolean | undefined;
    await act(async () => { saved = await call(resource); });
    expect(saved).toBe(false);
    expect(write).not.toHaveBeenCalled();
    expect(options.list).not.toHaveBeenCalled();
    expect(messages).toEqual([]);
  });
});

test("đang thêm thì chặn thao tác xóa đồng thời trên cùng resource", async () => {
  const response = createDeferred<unknown>();
  const create = jest.fn().mockReturnValue(response.promise);
  const remove = jest.fn().mockResolvedValue(true);
  const { result } = renderResource({ enabled: false, create, remove });
  let saving!: Promise<boolean>;
  act(() => { saving = result.current.createItem(payload); });
  let removed: boolean | undefined;
  await act(async () => { removed = await result.current.deleteItem("CN01"); });
  const submittingBeforeSave = result.current.submitting;
  await act(async () => { response.resolve(undefined); await saving; });
  expect(removed).toBe(false);
  expect(remove).not.toHaveBeenCalled();
  expect(submittingBeforeSave).toBe(true);
});

test("clearActionError chỉ xóa lỗi thao tác, không xóa lỗi tải danh sách", async () => {
  const { result } = renderResource({ list: jest.fn().mockRejectedValue(new Error("List failed")), create: jest.fn().mockRejectedValue(new Error("Write failed")) });
  await waitFor(() => expect(result.current.error).toBe("List failed"));
  await act(async () => { await result.current.createItem(payload); });
  expect(result.current.actionError).toBe("Write failed");
  act(() => result.current.clearActionError());
  expect(result.current.actionError).toBeNull();
  expect(result.current.error).toBe("List failed");
});
