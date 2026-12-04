// jest-dom adds custom jest matchers for asserting on DOM nodes.
import "@testing-library/jest-dom";
import { TextDecoder, TextEncoder } from "util";
import { ReadableStream, TransformStream } from "stream/web";
import { OpenAPI } from "./services/generated";

OpenAPI.ENCODE_PATH = encodeURIComponent;
OpenAPI.WITH_CREDENTIALS = true;
OpenAPI.CREDENTIALS = "include";

if (typeof global.TextEncoder === "undefined") {
  global.TextEncoder = TextEncoder;
}
if (typeof global.TextDecoder === "undefined") {
  global.TextDecoder = TextDecoder as typeof global.TextDecoder;
}
if (typeof global.ReadableStream === "undefined") {
  global.ReadableStream =
    ReadableStream as unknown as typeof global.ReadableStream;
}
if (typeof global.TransformStream === "undefined") {
  global.TransformStream =
    TransformStream as unknown as typeof global.TransformStream;
}

// msw 2 cần các API fetch và BroadcastChannel mà môi trường jsdom của Jest 27 không có.
if (typeof global.BroadcastChannel === "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  global.BroadcastChannel = require("worker_threads").BroadcastChannel;
}
if (typeof global.fetch === "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const undici = require("undici");
  global.fetch = undici.fetch;
  global.Headers = undici.Headers;
  global.Request = undici.Request;
  global.Response = undici.Response;
}

// whatwg-fetch (polyfill của CRA) không gắn Content-Type multipart cho body FormData và không đọc lại được nó,
// nên handler msw không phân biệt được request multipart. Bù lại ở Request để mock nhận đúng như trình duyệt gửi.
const BaseRequest = global.Request;
const originalFormData = BaseRequest.prototype.formData;
class MultipartAwareRequest extends BaseRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    if (init?.body instanceof FormData) {
      const headers = new Headers(init.headers);
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "multipart/form-data; boundary=jsdom");
      }
      init = { ...init, headers };
    }
    super(input, init);
  }

  formData(): Promise<FormData> {
    const stored = (this as unknown as { _bodyFormData?: FormData })
      ._bodyFormData;
    return stored ? Promise.resolve(stored) : originalFormData.call(this);
  }
}
global.Request = MultipartAwareRequest as unknown as typeof Request;

// JSDOM không hỗ trợ điều hướng khi tải file qua thẻ <a>, tránh log nhiễu trên CI.
if (typeof HTMLAnchorElement !== "undefined") {
  HTMLAnchorElement.prototype.click = function click() {};
}

// JSDOM chưa triển khai window.scrollTo; stub an toàn để ScrollRestoration không log nhiễu trên CI.
if (typeof window !== "undefined") {
  window.scrollTo = (() => {}) as typeof window.scrollTo;
}
