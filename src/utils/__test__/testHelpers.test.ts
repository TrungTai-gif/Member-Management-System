import { createMockResponse } from "../testHelpers";

describe("createMockResponse - trạng thái HTTP", () => {
  test("mặc định là 200 và ok", () => {
    const res = createMockResponse({ body: {} });
    expect(res.status).toBe(200);
    expect(res.ok).toBe(true);
    expect(res.statusText).toBe("OK");
  });

  test.each([200, 201, 202, 204, 299])("mã %i được coi là ok", (status) => {
    expect(createMockResponse({ status }).ok).toBe(true);
  });

  test.each([199, 300, 301, 400, 401, 404, 500, 503])(
    "mã %i không được coi là ok",
    (status) => {
      expect(createMockResponse({ status }).ok).toBe(false);
    },
  );

  test.each([201, 202, 204])(
    "mã thành công %i có statusText là 'OK', không phải 'Error'",
    (status) => {
      expect(createMockResponse({ status }).statusText).toBe("OK");
    },
  );

  test.each([400, 404, 500])(
    "mã lỗi %i có statusText dạng 'Error <mã>'",
    (status) => {
      expect(createMockResponse({ status }).statusText).toBe(`Error ${status}`);
    },
  );
});

describe("createMockResponse - json()", () => {
  test("trả đúng nội dung body", async () => {
    const res = createMockResponse({ body: { a: 1 } });
    await expect(res.json()).resolves.toEqual({ a: 1 });
  });

  test("body là null vẫn trả null", async () => {
    await expect(createMockResponse({ body: null }).json()).resolves.toBeNull();
  });

  test("body là mảng rỗng, số 0, chuỗi rỗng và false vẫn trả đúng giá trị", async () => {
    await expect(createMockResponse({ body: [] }).json()).resolves.toEqual([]);
    await expect(createMockResponse({ body: 0 }).json()).resolves.toBe(0);
    await expect(createMockResponse({ body: "" }).json()).resolves.toBe("");
    await expect(createMockResponse({ body: false }).json()).resolves.toBe(
      false,
    );
  });

  test("không có body thì báo SyntaxError như JSON hỏng", async () => {
    await expect(createMockResponse({}).json()).rejects.toBeInstanceOf(
      SyntaxError,
    );
  });

  test("phản hồi HTML thì báo SyntaxError dù có body", async () => {
    await expect(
      createMockResponse({ body: { a: 1 }, isHtml: true }).json(),
    ).rejects.toBeInstanceOf(SyntaxError);
  });

  test("mã 204 thì báo SyntaxError dù có body", async () => {
    await expect(
      createMockResponse({ body: { a: 1 }, status: 204 }).json(),
    ).rejects.toBeInstanceOf(SyntaxError);
  });

  test("đọc lần hai báo TypeError (body stream already read)", async () => {
    const res = createMockResponse({ body: { a: 1 } });
    await res.json();
    await expect(res.json()).rejects.toThrow(
      "Failed to execute 'json' on 'Response': body stream already read",
    );
    await expect(res.json()).rejects.toBeInstanceOf(TypeError);
  });

  test("đã đọc bằng json() thì text() cũng báo TypeError", async () => {
    const res = createMockResponse({ body: { a: 1 } });
    await res.json();
    await expect(res.text()).rejects.toThrow(
      "Failed to execute 'text' on 'Response': body stream already read",
    );
  });

  test("không có body vẫn đánh dấu đã đọc sau lần json() đầu (dù lần đầu bị lỗi)", async () => {
    const res = createMockResponse({});
    await expect(res.json()).rejects.toBeInstanceOf(SyntaxError);
    await expect(res.json()).rejects.toBeInstanceOf(TypeError);
  });
});

describe("createMockResponse - text()", () => {
  test("body là chuỗi thì trả nguyên chuỗi", async () => {
    await expect(createMockResponse({ body: "xin chào" }).text()).resolves.toBe(
      "xin chào",
    );
  });

  test("body là đối tượng thì trả chuỗi JSON", async () => {
    await expect(createMockResponse({ body: { a: 1 } }).text()).resolves.toBe(
      '{"a":1}',
    );
  });

  test("body là null hoặc không có thì trả chuỗi rỗng", async () => {
    await expect(createMockResponse({ body: null }).text()).resolves.toBe("");
    await expect(createMockResponse({}).text()).resolves.toBe("");
  });

  test("body là số 0 và false được chuyển thành chuỗi, không bị coi là rỗng", async () => {
    await expect(createMockResponse({ body: 0 }).text()).resolves.toBe("0");
    await expect(createMockResponse({ body: false }).text()).resolves.toBe(
      "false",
    );
  });

  test("đọc lần hai báo TypeError (body stream already read)", async () => {
    const res = createMockResponse({ body: "x" });
    await res.text();
    await expect(res.text()).rejects.toThrow(
      "Failed to execute 'text' on 'Response': body stream already read",
    );
  });

  test("đã đọc bằng text() thì json() báo TypeError", async () => {
    const res = createMockResponse({ body: { a: 1 } });
    await res.text();
    await expect(res.json()).rejects.toBeInstanceOf(TypeError);
  });
});

describe("createMockResponse - bodyUsed", () => {
  test("ban đầu là false", () => {
    expect(createMockResponse({ body: {} }).bodyUsed).toBe(false);
  });

  test("thành true sau khi đọc", async () => {
    const res = createMockResponse({ body: {} });
    await res.json();
    expect(res.bodyUsed).toBe(true);
  });

  test("isConsumed bật sẵn thì bodyUsed là true và không đọc được", async () => {
    const res = createMockResponse({ body: {}, isConsumed: true });
    expect(res.bodyUsed).toBe(true);
    await expect(res.json()).rejects.toBeInstanceOf(TypeError);
    await expect(res.text()).rejects.toBeInstanceOf(TypeError);
  });

  test("mỗi response có trạng thái đọc riêng", async () => {
    const a = createMockResponse({ body: {} });
    const b = createMockResponse({ body: {} });
    await a.json();
    expect(b.bodyUsed).toBe(false);
  });
});

describe("createMockResponse - header Content-Type", () => {
  test("có body JSON thì là application/json", () => {
    expect(createMockResponse({ body: {} }).headers.get("Content-Type")).toBe(
      "application/json",
    );
  });

  test("không có body thì là text/plain", () => {
    expect(createMockResponse({}).headers.get("Content-Type")).toBe(
      "text/plain",
    );
  });

  test("isHtml thì là text/html, bất kể body", () => {
    expect(
      createMockResponse({ isHtml: true }).headers.get("Content-Type"),
    ).toBe("text/html");
    expect(
      createMockResponse({ body: {}, isHtml: true }).headers.get(
        "Content-Type",
      ),
    ).toBe("text/html");
  });

  test("body là chuỗi thì không được gắn nhãn application/json", () => {
    expect(
      createMockResponse({ body: "chữ thường" }).headers.get("Content-Type"),
    ).not.toBe("application/json");
  });
});
