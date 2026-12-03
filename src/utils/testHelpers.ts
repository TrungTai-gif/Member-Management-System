// Helper tạo mock Response cho fetch trong các bài kiểm thử tìm lỗi
export const createMockResponse = ({
  body,
  status = 200,
  isHtml = false,
  isConsumed = false,
}: {
  body?: unknown;
  status?: number;
  isHtml?: boolean;
  isConsumed?: boolean;
}) => {
  let bodyUsed = isConsumed;

  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status >= 200 && status < 300 ? "OK" : `Error ${status}`,
    get bodyUsed() {
      return bodyUsed;
    },
    json: () => {
      if (bodyUsed) {
        return Promise.reject(
          new TypeError(
            "Failed to execute 'json' on 'Response': body stream already read",
          ),
        );
      }
      bodyUsed = true;
      if (isHtml || status === 204 || body === undefined) {
        return Promise.reject(new SyntaxError("Unexpected token in JSON"));
      }
      return Promise.resolve(body);
    },
    text: () => {
      if (bodyUsed) {
        return Promise.reject(
          new TypeError(
            "Failed to execute 'text' on 'Response': body stream already read",
          ),
        );
      }
      bodyUsed = true;
      if (typeof body === "string") return Promise.resolve(body);
      if (body === null || body === undefined) return Promise.resolve("");
      return Promise.resolve(JSON.stringify(body));
    },
    headers: new Headers({
      "Content-Type": isHtml
        ? "text/html"
        : body === undefined || typeof body === "string"
          ? "text/plain"
          : "application/json",
    }),
  } as unknown as Response;
};
