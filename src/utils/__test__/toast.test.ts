import { subscribeToast, toast } from "../toast";
import type { ToastItem, ToastType } from "../toast";

const TYPES: ToastType[] = ["success", "error", "warning", "info"];

const DEFAULTS: [ToastType, string, number][] = [
  ["success", "Thành công", 3000],
  ["error", "Thất bại", 3500],
  ["warning", "Cảnh báo", 3000],
  ["info", "Thông tin", 3000],
];

let unsubscribers: (() => void)[] = [];

const capture = () => {
  const items: ToastItem[] = [];
  const unsubscribe = subscribeToast((item) => {
    items.push(item);
  });
  unsubscribers.push(unsubscribe);
  return { items, unsubscribe };
};

const fire = (type: ToastType, ...args: any[]): ToastItem => {
  const { items } = capture();
  (toast[type] as (...a: any[]) => void)(...args);
  return items[0];
};

describe("toast.ts", () => {
  afterEach(() => {
    unsubscribers.forEach((unsubscribe) => unsubscribe());
    unsubscribers = [];
    jest.restoreAllMocks();
  });

  describe("1. giá trị mặc định của từng loại thông báo", () => {
    test.each(DEFAULTS)(
      "1.%# toast.%s dùng tiêu đề '%s' và thời lượng %j",
      (type, title, duration) => {
        const item = fire(type, "Nội dung");
        expect(item.type).toBe(type);
        expect(item.title).toBe(title);
        expect(item.duration).toBe(duration);
        expect(item.message).toBe("Nội dung");
      },
    );

    test.each(TYPES)("1.x toast.%s chỉ phát đúng năm trường", (type) => {
      const item = fire(type, "Nội dung");
      expect(Object.keys(item).sort()).toEqual(
        ["duration", "id", "message", "title", "type"].sort(),
      );
    });

    test("1.y mỗi lần gọi phát đúng một thông báo", () => {
      const { items } = capture();
      toast.success("A");
      expect(items.length).toBe(1);
      toast.error("B");
      expect(items.length).toBe(2);
    });

    test("1.z thông báo lỗi hiển thị lâu hơn các loại còn lại", () => {
      const error = fire("error", "x");
      ["success", "warning", "info"].forEach((type) => {
        const other = fire(type as ToastType, "x");
        expect(error.duration! > other.duration!).toBe(true);
      });
    });
  });

  describe("2. tham số tiêu đề và thời lượng", () => {
    test.each(TYPES)("2.%# toast.%s với tiêu đề riêng", (type) => {
      const item = fire(type, "Nội dung", "Tiêu đề riêng");
      expect(item.title).toBe("Tiêu đề riêng");
      expect(item.duration).toBe(fire(type, "Nội dung").duration);
    });

    test.each(TYPES)("2.x toast.%s với thời lượng riêng", (type) => {
      const item = fire(type, "Nội dung", 8000);
      expect(item.duration).toBe(8000);
      expect(item.title).toBe(fire(type, "Nội dung").title);
    });

    test.each(TYPES)("2.y toast.%s với cả tiêu đề và thời lượng", (type) => {
      const item = fire(type, "Nội dung", "Tiêu đề riêng", 8000);
      expect(item.title).toBe("Tiêu đề riêng");
      expect(item.duration).toBe(8000);
    });

    test.each(TYPES)(
      "2.z toast.%s truyền thời lượng ở vị trí thứ ba, bỏ trống tiêu đề thì vẫn dùng thời lượng đó",
      (type) => {
        const item = fire(type, "Nội dung", undefined, 8000);
        expect(item.duration).toBe(8000);
        expect(item.title).toBe(fire(type, "Nội dung").title);
      },
    );

    test.each(TYPES)(
      "2.w toast.%s truyền thời lượng ở vị trí thứ hai thì tham số thứ ba bị bỏ qua",
      (type) => {
        const item = fire(type, "Nội dung", 5000, 9000);
        expect(item.duration).toBe(5000);
        expect(item.title).toBe(fire(type, "Nội dung").title);
      },
    );

    test.each([NaN, -1, -1000, Infinity, -Infinity])(
      "2.v thời lượng không hợp lệ %j thì dùng thời lượng mặc định",
      (value) => {
        TYPES.forEach((type) => {
          const defaultDuration = fire(type, "x").duration;
          expect(fire(type, "x", value).duration).toBe(defaultDuration);
          expect(fire(type, "x", "Tiêu đề", value).duration).toBe(
            defaultDuration,
          );
        });
      },
    );

    test.each(["", "   ", "\t"])(
      "2.u tiêu đề rỗng %j thì dùng tiêu đề mặc định",
      (title) => {
        TYPES.forEach((type) => {
          expect(fire(type, "x", title).title).toBe(fire(type, "x").title);
        });
      },
    );

    test("2.t tiêu đề và nội dung giữ nguyên tiếng Việt có dấu, xuống dòng và ký tự đặc biệt", () => {
      const item = fire(
        "info",
        "Dòng 1\nDòng 2 — “trích dẫn” <b>&</b>",
        "Đã lưu ✓",
      );
      expect(item.message).toBe("Dòng 1\nDòng 2 — “trích dẫn” <b>&</b>");
      expect(item.title).toBe("Đã lưu ✓");
    });

    test("2.s thời lượng 0 được giữ nguyên", () => {
      expect(fire("success", "x", 0).duration).toBe(0);
    });
  });

  describe("3. nội dung thông báo", () => {
    test.each(TYPES)("3.%# toast.%s luôn phát nội dung dạng chuỗi", (type) => {
      expect(typeof fire(type, "Nội dung").message).toBe("string");
    });

    test("3.x nội dung rỗng vẫn được phát", () => {
      expect(fire("info", "").message).toBe("");
    });

    test("3.y nội dung là đối tượng Error thì lấy thông điệp lỗi", () => {
      expect(fire("error", new Error("Mất kết nối") as any).message).toBe(
        "Mất kết nối",
      );
    });

    test.each([undefined, null])(
      "3.z nội dung %j không làm hàm văng exception và vẫn là chuỗi",
      (value) => {
        TYPES.forEach((type) => {
          const item = fire(type, value);
          expect(typeof item.message).toBe("string");
        });
      },
    );

    test("3.w nội dung là số được chuyển thành chuỗi", () => {
      expect(fire("info", 404 as any).message).toBe("404");
    });
  });

  describe("4. mã định danh", () => {
    test.each(TYPES)("4.%# toast.%s phát mã là chuỗi không rỗng", (type) => {
      const item = fire(type, "x");
      expect(typeof item.id).toBe("string");
      expect(item.id.length > 0).toBe(true);
    });

    test("4.x nhiều thông báo gọi liên tiếp có mã khác nhau", () => {
      const { items } = capture();
      for (let i = 0; i < 200; i += 1) toast.info(`n${i}`);
      expect(new Set(items.map((item) => item.id)).size).toBe(200);
    });

    test("4.y mã vẫn khác nhau khi cùng thời điểm và cùng số ngẫu nhiên", () => {
      jest.spyOn(Date, "now").mockReturnValue(1700000000000);
      jest.spyOn(Math, "random").mockReturnValue(0.123456);
      const { items } = capture();
      toast.success("A");
      toast.success("B");
      toast.error("C");
      expect(new Set(items.map((item) => item.id)).size).toBe(3);
    });

    test("4.z mã của các thông báo khác loại cũng khác nhau", () => {
      const { items } = capture();
      TYPES.forEach((type) => (toast[type] as (m: string) => void)("x"));
      expect(new Set(items.map((item) => item.id)).size).toBe(4);
    });
  });

  describe("5. đăng ký nhận thông báo", () => {
    test("5.1 nhiều bên đăng ký đều nhận cùng một thông báo", () => {
      const first = capture();
      const second = capture();
      toast.success("Chung");
      expect(first.items.length).toBe(1);
      expect(second.items.length).toBe(1);
      expect(second.items[0]).toBe(first.items[0]);
    });

    test("5.2 hủy đăng ký thì không nhận thêm thông báo", () => {
      const { items, unsubscribe } = capture();
      toast.info("Trước khi hủy");
      unsubscribe();
      toast.info("Sau khi hủy");
      expect(items.map((item) => item.message)).toEqual(["Trước khi hủy"]);
    });

    test("5.3 hủy một bên không ảnh hưởng bên còn lại", () => {
      const first = capture();
      const second = capture();
      first.unsubscribe();
      toast.warning("Còn lại");
      expect(first.items.length).toBe(0);
      expect(second.items.length).toBe(1);
    });

    test("5.4 hủy đăng ký hai lần không làm văng exception và không ảnh hưởng bên khác", () => {
      const first = capture();
      const second = capture();
      first.unsubscribe();
      expect(() => first.unsubscribe()).not.toThrow();
      toast.info("x");
      expect(second.items.length).toBe(1);
    });

    test("5.5 không có ai đăng ký thì gọi toast không văng exception", () => {
      TYPES.forEach((type) => {
        expect(() => (toast[type] as (m: string) => void)("x")).not.toThrow();
      });
    });

    test("5.6 thông báo được phát theo đúng thứ tự gọi", () => {
      const { items } = capture();
      toast.info("1");
      toast.error("2");
      toast.success("3");
      expect(items.map((item) => item.message)).toEqual(["1", "2", "3"]);
      expect(items.map((item) => item.type)).toEqual([
        "info",
        "error",
        "success",
      ]);
    });

    test("5.7 bên nhận bị lỗi không làm các bên còn lại mất thông báo", () => {
      const errorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      unsubscribers.push(
        subscribeToast(() => {
          throw new Error("Lỗi ở bên nhận");
        }),
      );
      const healthy = capture();
      let thrown: unknown;
      try {
        toast.error("Quan trọng");
      } catch (error) {
        thrown = error;
      }
      expect(thrown === undefined || thrown instanceof Error).toBe(true);
      expect(healthy.items.length).toBe(1);
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });

    test("5.8 bên nhận bị lỗi không làm hàm toast văng exception cho nơi gọi", () => {
      const errorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      unsubscribers.push(
        subscribeToast(() => {
          throw new Error("Lỗi ở bên nhận");
        }),
      );
      expect(() => toast.success("Đã lưu")).not.toThrow();
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });

    test("5.9 bên nhận tự hủy đăng ký ngay khi nhận vẫn nhận được thông báo đó, bên khác không bị ảnh hưởng", () => {
      const received: string[] = [];
      let selfUnsubscribe: () => void = () => {};
      selfUnsubscribe = subscribeToast((item) => {
        received.push(item.message);
        selfUnsubscribe();
      });
      const other = capture();
      toast.info("Lần 1");
      toast.info("Lần 2");
      expect(received).toEqual(["Lần 1"]);
      expect(other.items.map((item) => item.message)).toEqual([
        "Lần 1",
        "Lần 2",
      ]);
    });

    test("5.10 mỗi bên nhận đúng một lần cho mỗi thông báo", () => {
      const listener = jest.fn();
      unsubscribers.push(subscribeToast(listener));
      toast.success("A");
      expect(listener).toHaveBeenCalledTimes(1);
      toast.error("B");
      expect(listener).toHaveBeenCalledTimes(2);
    });

    test("5.11 đăng ký cùng một hàm hai lần chỉ nhận một lần cho mỗi thông báo", () => {
      const listener = jest.fn();
      unsubscribers.push(subscribeToast(listener));
      unsubscribers.push(subscribeToast(listener));
      toast.info("x");
      expect(listener).toHaveBeenCalledTimes(1);
    });

    test("5.12 đăng ký sau không nhận lại các thông báo đã phát trước đó", () => {
      toast.info("Đã phát từ trước");
      const late = capture();
      expect(late.items.length).toBe(0);
    });

    test("5.13 hàm hủy đăng ký là hàm", () => {
      const unsubscribe = subscribeToast(() => {});
      expect(typeof unsubscribe).toBe("function");
      unsubscribe();
    });
  });
});
