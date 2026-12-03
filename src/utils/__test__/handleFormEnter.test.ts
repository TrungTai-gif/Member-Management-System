import { createFormKeyDown, handleFormEnter } from "../handleFormEnter";

type KeyOptions = {
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  isComposing?: boolean;
  defaultPrevented?: boolean;
};

const render = (html: string): HTMLFormElement => {
  document.body.innerHTML = `<form id="form">${html}</form>`;
  return document.getElementById("form") as HTMLFormElement;
};

const byId = <T extends HTMLElement = HTMLInputElement>(id: string): T =>
  document.getElementById(id) as T;

const activeId = (): string | undefined =>
  (document.activeElement as HTMLElement | null)?.id;

const makeEvent = (
  key: string,
  target: Element,
  form: HTMLFormElement,
  options: KeyOptions = {},
) => {
  const event: any = {
    key,
    target,
    currentTarget: form,
    defaultPrevented: options.defaultPrevented ?? false,
    altKey: options.altKey ?? false,
    ctrlKey: options.ctrlKey ?? false,
    metaKey: options.metaKey ?? false,
    nativeEvent: { isComposing: options.isComposing ?? false },
  };
  event.preventDefault = jest.fn(() => {
    event.defaultPrevented = true;
  });
  return event;
};

const press = (
  key: string,
  id: string,
  options: KeyOptions = {},
  handler: (e: any) => void = createFormKeyDown(),
) => {
  const target = byId<HTMLElement>(id);
  target.focus();
  const event = makeEvent(key, target, byId<any>("form"), options);
  handler(event);
  return event;
};

const BASIC = `
  <input id="a" name="a" />
  <input id="b" name="b" />
  <input id="c" name="c" />
`;

describe("handleFormEnter.ts", () => {
  beforeEach(() => {
    jest
      .spyOn(Element.prototype, "getClientRects")
      .mockImplementation(function (this: Element) {
        const hidden =
          this.closest("[hidden]") ||
          this.closest('[style*="display: none"]') ||
          this.closest('[style*="display:none"]');
        return (hidden ? [] : [{}]) as unknown as DOMRectList;
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    document.body.innerHTML = "";
  });

  describe("1. createFormKeyDown - điều kiện bỏ qua", () => {
    test("1.1 sự kiện đã bị chặn trước đó thì bỏ qua", () => {
      render(BASIC);
      const validateField = jest.fn(() => true);
      const event = press(
        "Enter",
        "a",
        { defaultPrevented: true },
        createFormKeyDown({ validateField }),
      );
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(validateField).not.toHaveBeenCalled();
      expect(activeId()).toBe("a");
    });

    test.each(["altKey", "ctrlKey", "metaKey"])(
      "1.2.%# phím bổ trợ %s thì bỏ qua Enter và mũi tên",
      (modifier) => {
        render(BASIC);
        ["Enter", "ArrowDown", "ArrowUp"].forEach((key) => {
          const event = press(key, "b", { [modifier]: true } as KeyOptions);
          expect(event.preventDefault).not.toHaveBeenCalled();
          expect(activeId()).toBe("b");
        });
      },
    );

    test("1.3 đang gõ bằng bộ gõ (isComposing) thì bỏ qua", () => {
      render(BASIC);
      const validateField = jest.fn(() => true);
      const event = press(
        "Enter",
        "a",
        { isComposing: true },
        createFormKeyDown({ validateField }),
      );
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(validateField).not.toHaveBeenCalled();
      expect(activeId()).toBe("a");
    });

    test.each(["a", "Tab", "Escape", " ", "Backspace", "Shift", "Home"])(
      "1.4.%# phím '%s' không bị chặn",
      (key) => {
        render(BASIC);
        const event = press(key, "a");
        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(activeId()).toBe("a");
      },
    );

    test("1.5 gọi không truyền tham số vẫn hoạt động", () => {
      render(BASIC);
      const handler = createFormKeyDown();
      const event = press("Enter", "a", {}, handler);
      expect(event.preventDefault).toHaveBeenCalled();
      expect(activeId()).toBe("b");
    });
  });

  describe("2. createFormKeyDown - phím Enter", () => {
    test("2.1 Enter chuyển sang ô kế tiếp và chặn hành vi mặc định", () => {
      render(BASIC);
      const event = press("Enter", "a");
      expect(event.preventDefault).toHaveBeenCalledTimes(1);
      expect(activeId()).toBe("b");
    });

    test("2.2 Enter liên tiếp đi hết các ô theo thứ tự", () => {
      render(BASIC);
      press("Enter", "a");
      expect(activeId()).toBe("b");
      press("Enter", "b");
      expect(activeId()).toBe("c");
    });

    test("2.3 Enter ở ô cuối không chặn để form tự gửi", () => {
      render(BASIC);
      const event = press("Enter", "c");
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(activeId()).toBe("c");
    });

    test("2.4 bỏ qua ô chỉ đọc", () => {
      render(`
        <input id="a" /><input id="b" readonly /><input id="c" />
      `);
      press("Enter", "a");
      expect(activeId()).toBe("c");
    });

    test("2.5 bỏ qua ô bị vô hiệu hóa", () => {
      render(`
        <input id="a" /><input id="b" disabled /><input id="c" />
      `);
      press("Enter", "a");
      expect(activeId()).toBe("c");
    });

    test("2.6 bỏ qua ô có tabindex âm", () => {
      render(`
        <input id="a" /><input id="b" tabindex="-1" /><input id="c" />
      `);
      press("Enter", "a");
      expect(activeId()).toBe("c");
    });

    test("2.7 bỏ qua ô đang bị ẩn bằng display none", () => {
      render(`
        <input id="a" /><input id="b" style="display: none" /><input id="c" />
      `);
      press("Enter", "a");
      expect(activeId()).toBe("c");
    });

    test("2.8 bỏ qua ô nằm trong vùng có thuộc tính hidden", () => {
      render(`
        <input id="a" /><div hidden><input id="b" /></div><input id="c" />
      `);
      press("Enter", "a");
      expect(activeId()).toBe("c");
    });

    test.each(["aria-disabled", "aria-readonly"])(
      "2.9.%# bỏ qua ô nằm trong vùng %s=true",
      (attribute) => {
        render(`
          <input id="a" />
          <div ${attribute}="true"><input id="b" /></div>
          <input id="c" />
        `);
        press("Enter", "a");
        expect(activeId()).toBe("c");
      },
    );

    test("2.10 bỏ qua input ẩn, nút gửi, nút bấm, nút đặt lại và button thường", () => {
      render(`
        <input id="a" />
        <input type="hidden" id="h" />
        <input type="submit" id="s" />
        <input type="button" id="ib" />
        <input type="reset" id="r" />
        <button type="button" id="plain">Nút</button>
        <input id="c" />
      `);
      press("Enter", "a");
      expect(activeId()).toBe("c");
    });

    test("2.11 ô cuối cùng trước nút gửi thì Enter không bị chặn", () => {
      render(`<input id="a" /><button type="submit" id="go">Lưu</button>`);
      const event = press("Enter", "a");
      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    test("2.12 Enter chuyển sang nút mở Select kế tiếp", () => {
      render(`
        <input id="a" />
        <button type="button" id="sel" data-select-trigger>Chọn</button>
        <input id="c" />
      `);
      const event = press("Enter", "a");
      expect(event.preventDefault).toHaveBeenCalled();
      expect(activeId()).toBe("sel");
    });

    test("2.13 bỏ qua phần tử nằm trong danh sách xổ xuống của Select", () => {
      render(`
        <input id="a" />
        <div data-select-dropdown><input id="inside" /></div>
        <input id="c" />
      `);
      press("Enter", "a");
      expect(activeId()).toBe("c");
    });

    test("2.14 validateField trả về false thì chặn, giữ nguyên ô hiện tại", () => {
      render(BASIC);
      const validateField = jest.fn(() => false);
      const event = press(
        "Enter",
        "a",
        {},
        createFormKeyDown({ validateField }),
      );
      expect(event.preventDefault).toHaveBeenCalledTimes(1);
      expect(activeId()).toBe("a");
    });

    test("2.15 validateField trả về true thì sang ô kế tiếp", () => {
      render(BASIC);
      const validateField = jest.fn(() => true);
      press("Enter", "a", {}, createFormKeyDown({ validateField }));
      expect(activeId()).toBe("b");
    });

    test("2.16 validateField nhận đúng tên và phần tử đang nhập", () => {
      render(BASIC);
      const validateField = jest.fn(() => true);
      press("Enter", "b", {}, createFormKeyDown({ validateField }));
      expect(validateField).toHaveBeenCalledTimes(1);
      expect(validateField).toHaveBeenCalledWith("b", byId("b"));
    });

    test("2.17 validateField không được gọi khi bấm phím mũi tên", () => {
      render(BASIC);
      const validateField = jest.fn(() => true);
      press("ArrowDown", "a", {}, createFormKeyDown({ validateField }));
      expect(validateField).not.toHaveBeenCalled();
    });

    test("2.18 validateField sai ở ô cuối cũng không cho form tự gửi", () => {
      render(BASIC);
      const validateField = jest.fn(() => false);
      const event = press(
        "Enter",
        "c",
        {},
        createFormKeyDown({ validateField }),
      );
      expect(event.preventDefault).toHaveBeenCalled();
    });

    test("2.19 Enter ở ô chỉ đọc không được làm form tự gửi", () => {
      render(`<input id="a" readonly value="x" /><input id="b" />`);
      const event = press("Enter", "a");
      expect(event.preventDefault).toHaveBeenCalled();
    });

    test.each(["textarea", "button"])(
      "2.20.%# Enter trên %s không bị chặn",
      (tag) => {
        render(`<input id="a" /><${tag} id="x"></${tag}><input id="c" />`);
        const event = press("Enter", "x");
        expect(event.preventDefault).not.toHaveBeenCalled();
      },
    );

    test("2.21 Enter ở ô không thuộc danh sách ô nhập (tabindex âm) không bị chặn", () => {
      render(`<input id="a" /><input id="x" tabindex="-1" /><input id="c" />`);
      const event = press("Enter", "x");
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(activeId()).toBe("x");
    });

    test("2.22 Enter vào nhóm radio thì focus lựa chọn đang chọn", () => {
      render(`
        <input id="t1" />
        <input type="radio" id="r1" name="g" />
        <input type="radio" id="r2" name="g" checked />
        <input type="radio" id="r3" name="g" />
        <input id="t2" />
      `);
      press("Enter", "t1");
      expect(activeId()).toBe("r2");
    });

    test("2.23 Enter vào nhóm radio chưa chọn thì focus lựa chọn đầu", () => {
      render(`
        <input id="t1" />
        <input type="radio" id="r1" name="g" />
        <input type="radio" id="r2" name="g" />
        <input id="t2" />
      `);
      press("Enter", "t1");
      expect(activeId()).toBe("r1");
    });

    test("2.24 Enter vào nhóm checkbox cùng tên thì focus ô đã tick, chưa có thì ô đầu", () => {
      render(`
        <input id="t1" />
        <input type="checkbox" id="k1" name="k" />
        <input type="checkbox" id="k2" name="k" checked />
        <input id="t2" />
      `);
      press("Enter", "t1");
      expect(activeId()).toBe("k2");
      render(`
        <input id="t1" />
        <input type="checkbox" id="k1" name="k" />
        <input type="checkbox" id="k2" name="k" />
        <input id="t2" />
      `);
      press("Enter", "t1");
      expect(activeId()).toBe("k1");
    });

    test("2.25 sau ô nhập chỉ còn ô bị vô hiệu hóa hoặc chỉ đọc thì Enter không bị chặn", () => {
      render(`
        <input id="a" /><input id="b" disabled /><input id="c" readonly />
      `);
      const event = press("Enter", "a");
      expect(event.preventDefault).not.toHaveBeenCalled();
    });
  });

  describe("3. createFormKeyDown - mũi tên lên xuống", () => {
    test("3.1 ArrowDown sang ô kế tiếp, ArrowUp về ô trước", () => {
      render(BASIC);
      const down = press("ArrowDown", "a");
      expect(down.preventDefault).toHaveBeenCalled();
      expect(activeId()).toBe("b");
      const up = press("ArrowUp", "b");
      expect(up.preventDefault).toHaveBeenCalled();
      expect(activeId()).toBe("a");
    });

    test("3.2 ArrowUp ở ô đầu và ArrowDown ở ô cuối giữ nguyên ô hiện tại", () => {
      render(BASIC);
      press("ArrowUp", "a");
      expect(activeId()).toBe("a");
      press("ArrowDown", "c");
      expect(activeId()).toBe("c");
    });

    test("3.3 mũi tên trên textarea không bị chặn", () => {
      render(`<input id="a" /><textarea id="t"></textarea><input id="c" />`);
      const event = press("ArrowDown", "t");
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(activeId()).toBe("t");
    });

    test("3.4 mũi tên trên ô không thuộc danh sách ô nhập không bị chặn", () => {
      render(`<input id="a" /><input id="x" tabindex="-1" /><input id="c" />`);
      const event = press("ArrowDown", "x");
      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    test.each([
      "number",
      "date",
      "time",
      "datetime-local",
      "month",
      "week",
      "range",
    ])(
      "3.5.%# mũi tên trên ô type=%s không bị chặn để giữ thao tác tăng giảm giá trị",
      (type) => {
        render(
          `<input id="a" /><input id="x" type="${type}" /><input id="c" />`,
        );
        const event = press("ArrowDown", "x");
        expect(event.preventDefault).not.toHaveBeenCalled();
      },
    );

    test("3.6 nhóm radio là một điểm dừng khi đi lên xuống", () => {
      render(`
        <input id="t1" />
        <input type="radio" id="r1" name="g" />
        <input type="radio" id="r2" name="g" checked />
        <input type="radio" id="r3" name="g" />
        <input id="t2" />
      `);
      press("ArrowDown", "t1");
      expect(activeId()).toBe("r2");
      press("ArrowDown", "r1");
      expect(activeId()).toBe("t2");
      press("ArrowUp", "r3");
      expect(activeId()).toBe("t1");
    });

    test("3.7 hai nhóm radio khác tên là hai điểm dừng riêng", () => {
      render(`
        <input type="radio" id="a1" name="x" />
        <input type="radio" id="a2" name="x" />
        <input type="radio" id="b1" name="y" />
        <input type="radio" id="b2" name="y" />
      `);
      press("ArrowDown", "a1");
      expect(activeId()).toBe("b1");
    });

    test("3.8 nhóm checkbox cùng tên là một điểm dừng khi đi lên xuống", () => {
      render(`
        <input id="t1" />
        <input type="checkbox" id="k1" name="k" />
        <input type="checkbox" id="k2" name="k" />
        <input type="checkbox" id="k3" name="k" />
        <input id="t2" />
      `);
      press("ArrowDown", "k1");
      expect(activeId()).toBe("t2");
      press("ArrowUp", "k3");
      expect(activeId()).toBe("t1");
    });

    test("3.9 nút mở Select cũng nhận mũi tên lên xuống", () => {
      render(`
        <input id="a" />
        <button type="button" id="sel" data-select-trigger>Chọn</button>
        <input id="c" />
      `);
      press("ArrowDown", "a");
      expect(activeId()).toBe("sel");
      press("ArrowDown", "sel");
      expect(activeId()).toBe("c");
      press("ArrowUp", "c");
      expect(activeId()).toBe("sel");
    });

    test("3.10 mũi tên bỏ qua ô chỉ đọc, bị vô hiệu hóa và bị ẩn", () => {
      render(`
        <input id="a" />
        <input id="r" readonly />
        <input id="d" disabled />
        <input id="h" style="display: none" />
        <input id="c" />
      `);
      press("ArrowDown", "a");
      expect(activeId()).toBe("c");
      press("ArrowUp", "c");
      expect(activeId()).toBe("a");
    });

    test("3.11 ArrowLeft và ArrowRight trên ô nhập chữ không bị chặn", () => {
      render(BASIC);
      expect(press("ArrowLeft", "b").preventDefault).not.toHaveBeenCalled();
      expect(press("ArrowRight", "b").preventDefault).not.toHaveBeenCalled();
      expect(activeId()).toBe("b");
    });
  });

  describe("4. createFormKeyDown - checkbox trái phải", () => {
    const GROUP = `
      <input type="checkbox" id="k1" name="k" />
      <input type="checkbox" id="k2" name="k" />
      <input type="checkbox" id="k3" name="k" />
    `;

    test("4.1 ArrowRight chuyển focus sang checkbox kế tiếp và không bật tắt", () => {
      render(GROUP);
      const event = press("ArrowRight", "k1");
      expect(event.preventDefault).toHaveBeenCalled();
      expect(activeId()).toBe("k2");
      expect(byId("k1").checked).toBe(false);
      expect(byId("k2").checked).toBe(false);
    });

    test("4.2 ArrowLeft chuyển focus về checkbox trước", () => {
      render(GROUP);
      press("ArrowLeft", "k3");
      expect(activeId()).toBe("k2");
    });

    test("4.3 đi vòng ở hai đầu", () => {
      render(GROUP);
      press("ArrowRight", "k3");
      expect(activeId()).toBe("k1");
      press("ArrowLeft", "k1");
      expect(activeId()).toBe("k3");
    });

    test("4.4 không làm thay đổi trạng thái đã tick", () => {
      render(`
        <input type="checkbox" id="k1" name="k" checked />
        <input type="checkbox" id="k2" name="k" />
      `);
      press("ArrowRight", "k1");
      expect(byId("k1").checked).toBe(true);
      expect(byId("k2").checked).toBe(false);
    });

    test("4.5 nhóm xác định theo fieldset", () => {
      render(`
        <fieldset>
          <input type="checkbox" id="x1" />
          <input type="checkbox" id="x2" />
        </fieldset>
        <fieldset>
          <input type="checkbox" id="y1" />
        </fieldset>
      `);
      press("ArrowRight", "x1");
      expect(activeId()).toBe("x2");
      press("ArrowRight", "x2");
      expect(activeId()).toBe("x1");
    });

    test("4.6 nhóm xác định theo role group", () => {
      render(`
        <div role="group">
          <input type="checkbox" id="x1" />
          <input type="checkbox" id="x2" />
        </div>
        <input type="checkbox" id="z" />
      `);
      press("ArrowRight", "x1");
      expect(activeId()).toBe("x2");
      press("ArrowRight", "x2");
      expect(activeId()).toBe("x1");
    });

    test("4.7 không có vùng bao thì nhóm theo cùng tên trong form", () => {
      render(`
        <input type="checkbox" id="a1" name="a" />
        <input type="checkbox" id="b1" name="b" />
        <input type="checkbox" id="a2" name="a" />
      `);
      press("ArrowRight", "a1");
      expect(activeId()).toBe("a2");
    });

    test("4.8 bỏ qua checkbox bị vô hiệu hóa", () => {
      render(`
        <input type="checkbox" id="k1" name="k" />
        <input type="checkbox" id="k2" name="k" disabled />
        <input type="checkbox" id="k3" name="k" />
      `);
      press("ArrowRight", "k1");
      expect(activeId()).toBe("k3");
    });

    test("4.9 chỉ có một checkbox thì focus giữ nguyên nhưng vẫn chặn mặc định", () => {
      render(`<input type="checkbox" id="k1" name="solo" />`);
      const event = press("ArrowRight", "k1");
      expect(event.preventDefault).toHaveBeenCalled();
      expect(activeId()).toBe("k1");
    });

    test("4.10 ArrowLeft và ArrowRight trên radio giữ hành vi mặc định", () => {
      render(`
        <input type="radio" id="r1" name="g" />
        <input type="radio" id="r2" name="g" />
      `);
      expect(press("ArrowRight", "r1").preventDefault).not.toHaveBeenCalled();
      expect(press("ArrowLeft", "r2").preventDefault).not.toHaveBeenCalled();
    });

    test("4.11 có phím bổ trợ thì checkbox trái phải không bị chặn", () => {
      render(GROUP);
      const event = press("ArrowRight", "k1", { ctrlKey: true });
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(activeId()).toBe("k1");
    });
  });

  describe("5. handleFormEnter", () => {
    const run = (key: string, id: string, options: KeyOptions = {}) =>
      press(key, id, options, handleFormEnter);

    const LOGIN = `
      <input id="user" name="user" />
      <input id="pass" name="pass" type="password" />
      <button type="submit" id="go">Đăng nhập</button>
    `;

    test.each(["a", "Tab", "ArrowDown", "Escape"])(
      "5.1.%# phím '%s' không bị chặn",
      (key) => {
        render(LOGIN);
        const event = run(key, "user");
        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(activeId()).toBe("user");
      },
    );

    test("5.2 Enter ở ô đầu chuyển sang ô kế tiếp và chặn gửi form", () => {
      render(LOGIN);
      const event = run("Enter", "user");
      expect(event.preventDefault).toHaveBeenCalledTimes(1);
      expect(activeId()).toBe("pass");
    });

    test("5.3 Enter ở ô cuối không bị chặn để form tự gửi", () => {
      render(LOGIN);
      const event = run("Enter", "pass");
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(activeId()).toBe("pass");
    });

    test("5.4 Enter liên tiếp đi hết các ô", () => {
      render(BASIC);
      run("Enter", "a");
      expect(activeId()).toBe("b");
      run("Enter", "b");
      expect(activeId()).toBe("c");
      expect(run("Enter", "c").preventDefault).not.toHaveBeenCalled();
    });

    test("5.5 bỏ qua ô bị vô hiệu hóa, chỉ đọc, tabindex âm, input ẩn, nút và checkbox", () => {
      render(`
        <input id="a" />
        <input id="d" disabled />
        <input id="r" readonly />
        <input id="t" tabindex="-1" />
        <input type="hidden" id="h" />
        <input type="submit" id="s" />
        <input type="button" id="ib" />
        <input type="checkbox" id="k" />
        <input id="c" />
      `);
      run("Enter", "a");
      expect(activeId()).toBe("c");
    });

    test.each(["button", "textarea", "select"])(
      "5.6.%# Enter trên %s không bị chặn",
      (tag) => {
        render(`<input id="a" /><${tag} id="x"></${tag}><input id="c" />`);
        const event = run("Enter", "x");
        expect(event.preventDefault).not.toHaveBeenCalled();
      },
    );

    test.each([
      '<input id="x" disabled />',
      '<input id="x" readonly />',
      '<input id="x" type="hidden" />',
      '<input id="x" type="submit" />',
      '<input id="x" type="button" />',
      '<input id="x" type="checkbox" />',
    ])("5.7.%# Enter trên %s không bị chặn", (html) => {
      render(`<input id="a" />${html}<input id="c" />`);
      const event = run("Enter", "x");
      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    test("5.8 Enter ở ô không thuộc danh sách (tabindex âm) không bị chặn", () => {
      render(`<input id="a" /><input id="x" tabindex="-1" /><input id="c" />`);
      const event = run("Enter", "x");
      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    test("5.9 ô kế tiếp đang bị ẩn thì bỏ qua, Enter ở ô hiển thị cuối cùng không bị chặn", () => {
      render(`
        <input id="user" />
        <input id="pass" type="password" />
        <input id="ghost" style="display: none" />
      `);
      const event = run("Enter", "pass");
      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    test("5.10 ô ở giữa đang bị ẩn thì chuyển focus tới ô hiển thị kế tiếp", () => {
      render(`
        <input id="user" />
        <input id="ghost" style="display: none" />
        <input id="pass" type="password" />
      `);
      run("Enter", "user");
      expect(activeId()).toBe("pass");
    });

    test("5.11 đang gõ bằng bộ gõ (isComposing) thì Enter không chuyển ô", () => {
      render(LOGIN);
      const event = run("Enter", "user", { isComposing: true });
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(activeId()).toBe("user");
    });

    test("5.12 sự kiện đã bị chặn trước đó thì bỏ qua", () => {
      render(LOGIN);
      const event = run("Enter", "user", { defaultPrevented: true });
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(activeId()).toBe("user");
    });

    test("5.13 form chỉ có một ô thì Enter không bị chặn", () => {
      render(`<input id="only" />`);
      const event = run("Enter", "only");
      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    test("5.14 các loại ô nhập chữ khác (email, tel, number, search) vẫn chuyển ô", () => {
      render(`
        <input id="a" type="email" />
        <input id="b" type="tel" />
        <input id="c" type="number" />
        <input id="d" type="search" />
        <input id="e" />
      `);
      run("Enter", "a");
      expect(activeId()).toBe("b");
      run("Enter", "b");
      expect(activeId()).toBe("c");
      run("Enter", "c");
      expect(activeId()).toBe("d");
      run("Enter", "d");
      expect(activeId()).toBe("e");
    });
  });
});
