import { deleteMemberFee, getMemberFee, postMemberFee, putMemberFee } from "../apiMemberFee";
import { createMockResponse } from "../../utils/testHelpers";
import { toast } from "../../utils/toast";

jest.mock("../../utils/toast", () => ({ toast: { error: jest.fn() } }));

const originalFetch = global.fetch;
beforeEach(() => { jest.clearAllMocks(); global.fetch = jest.fn().mockRejectedValue(new Error("Unexpected fetch")); });
afterEach(() => { global.fetch = originalFetch; jest.restoreAllMocks(); });

test.each([
  { body: true, status: 200, expected: true },
  { body: "true", status: 200, expected: "true" },
  { body: undefined, status: 204, expected: undefined },
])("DELETE status $status/body $body giữ kết quả của backend", async ({ body, status, expected }) => {
  const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body, status }));
  global.fetch = fetchMock;
  await expect(deleteMemberFee(2026)).resolves.toBe(expected);
  expect(fetchMock).toHaveBeenCalledWith("/api/MemberFee/2026", expect.objectContaining({ method: "DELETE" }));
  expect(toast.error).not.toHaveBeenCalled();
});

test.each([false, "false"])("DELETE body %j không được báo thành công", async (body) => {
  global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
  await expect(deleteMemberFee(2026)).rejects.toThrow(/thất bại/);
  expect(toast.error).toHaveBeenCalledTimes(1);
});

// Adapter GET/POST/PUT cũ không có caller và chưa khớp model hiện tại;
// chỉ kiểm tra nhánh lỗi HTTP, không coi payload cũ là contract thành công.
describe.each([
  { name: "GET", call: () => getMemberFee("BCH01") },
  { name: "POST", call: () => postMemberFee("BCH01", 2000000, "2026-11-28", null) },
  { name: "PUT", call: () => putMemberFee(2026, "BCH01", 2000000, "2026-11-28", null) },
  { name: "DELETE", call: () => deleteMemberFee(2026) },
])("MemberFee $name xử lý lỗi", ({ call }) => {
  test("HTTP 400 giữ status để nơi gọi nhận biết lỗi", async () => {
    global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 400, body: { detail: "Payload không hợp lệ" } }));
    await expect(call()).rejects.toMatchObject({ status: 400 });
  });

  test("network lỗi không trả kết quả thành công", async () => {
    const error = new TypeError("Failed to fetch");
    global.fetch = jest.fn().mockRejectedValue(error);
    await expect(call()).rejects.toBe(error);
  });
});

test("GET legacy đã hủy không phát request", async () => {
  const controller = new AbortController();
  controller.abort();
  await expect(getMemberFee("BCH01", 1, 6, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect(global.fetch).not.toHaveBeenCalled();
});
