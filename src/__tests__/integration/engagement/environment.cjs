// JSDOM không cung cấp Fetch API; dùng polyfill đã có trong dependencies.
require("whatwg-fetch");

// CRA/Jest 27 chưa resolve entry react-router-dom 7; vẫn dùng router thật.
jest.mock("react-router-dom", () => jest.requireActual("react-router"));

// MSW dùng bản ESM của statuses; Jest 27 dùng cùng thư viện CJS đã được cài.
jest.mock("@bundled-es-modules/statuses", () => jest.requireActual("statuses"));
jest.mock("@bundled-es-modules/cookie", () => jest.requireActual("cookie"));
jest.mock("@bundled-es-modules/tough-cookie", () => jest.requireActual("tough-cookie"));

// JSDOM không có layout/scroll; chỉ bổ sung API trình duyệt, không thay component.
Object.defineProperty(HTMLElement.prototype, "scrollTo", {
  configurable: true,
  value: function scrollTo() {},
});

// MSW ném lỗi trước request:unhandled ở chế độ error. Đối chiếu start/match
// để lỗi fetch bị ứng dụng bắt lại không vô tình làm test lỗi API PASS.
const { server } = require("../../../mocks/server");
const { waitFor } = require("@testing-library/react");
const unmatchedRequests = new Map();
const handlerExceptions = [];
const unhandledMessages = [];
const trackStart = ({ request, requestId }) => {
  if (request.signal.aborted) return;
  unmatchedRequests.set(requestId, `${request.method} ${request.url}`);
  request.signal.addEventListener("abort", () => unmatchedRequests.delete(requestId), { once: true });
};
const trackMatch = ({ requestId }) => unmatchedRequests.delete(requestId);
const trackException = ({ error }) => handlerExceptions.push(String(error));
const waitForMatchedRequests = () =>
  waitFor(() => expect([...unmatchedRequests.values()]).toEqual([]), { timeout: 5000 });
module.exports.waitForMatchedRequests = waitForMatchedRequests;

beforeEach(() => {
  const originalError = console.error;
  jest.spyOn(console, "error").mockImplementation((...args) => {
    const message = args.map(String).join(" ");
    if (message.includes("[MSW]") && message.includes("intercepted a request")) {
      unhandledMessages.push(message);
    }
    originalError(...args);
  });
});

beforeAll(() => {
  server.events.on("request:start", trackStart);
  server.events.on("request:match", trackMatch);
  server.events.on("unhandledException", trackException);
});
afterAll(() => {
  server.events.removeListener("request:start", trackStart);
  server.events.removeListener("request:match", trackMatch);
  server.events.removeListener("unhandledException", trackException);
});
afterEach(async () => {
  try {
    await waitForMatchedRequests();
    expect(handlerExceptions).toEqual([]);
    expect(unhandledMessages).toEqual([]);
  } finally {
    unmatchedRequests.clear();
    handlerExceptions.length = 0;
    unhandledMessages.length = 0;
    jest.restoreAllMocks();
  }
});
