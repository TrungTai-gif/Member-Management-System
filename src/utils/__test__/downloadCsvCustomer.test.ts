import { toast } from "../toast";
import { downloadCsv, exportTableCsv } from "../downloadCsvCustomer";

jest.mock("../toast", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
    info: jest.fn(),
  },
}));

const BOM = "﻿";

// Ghi lại nội dung và loại của Blob được tạo ra khi tải file.
let blobs: Array<{ content: string; type: string | undefined }> = [];
const RealBlob = global.Blob;

beforeAll(() => {
  class CaptureBlob extends RealBlob {
    constructor(parts?: BlobPart[], options?: BlobPropertyBag) {
      super(parts, options);
      blobs.push({ content: (parts ?? []).join(""), type: options?.type });
    }
  }
  global.Blob = CaptureBlob as unknown as typeof Blob;
});

afterAll(() => {
  global.Blob = RealBlob;
});

let createUrl: jest.Mock;
let revokeUrl: jest.Mock;
let clickSpy: jest.SpyInstance;
let clicked: Array<{ download: string; href: string }>;

beforeEach(() => {
  jest.clearAllMocks();
  blobs = [];
  clicked = [];
  createUrl = jest.fn(() => "blob:test-url");
  revokeUrl = jest.fn();
  (URL as unknown as { createObjectURL: unknown }).createObjectURL = createUrl;
  (URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL = revokeUrl;
  clickSpy = jest
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push({ download: this.download, href: this.href });
    });
});

afterEach(() => {
  clickSpy.mockRestore();
});

describe("biến date (ngày dùng đặt tên file)", () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.resetModules();
  });

  const loadDateAt = (iso: string): string => {
    jest.useFakeTimers("modern");
    jest.setSystemTime(new Date(iso));
    let value = "";
    jest.isolateModules(() => {
      value = require("../downloadCsvCustomer").date;
    });
    return value;
  };

  test("định dạng DD-MM-YYYY", () => {
    expect(loadDateAt("2026-11-29T10:00:00")).toBe("29-11-2026");
  });

  test("ngày và tháng một chữ số được thêm số 0", () => {
    expect(loadDateAt("2026-03-05T10:00:00")).toBe("05-03-2026");
  });

  test("ngày cuối năm", () => {
    expect(loadDateAt("2026-12-31T23:59:00")).toBe("31-12-2026");
  });

  test("ngày đầu năm", () => {
    expect(loadDateAt("2027-01-01T00:00:00")).toBe("01-01-2027");
  });
});

describe("downloadCsv - nội dung file", () => {
  test("bắt đầu bằng BOM UTF-8 để Excel đọc đúng tiếng Việt", () => {
    downloadCsv("a.csv", [["a"]]);
    expect(blobs[0].content.startsWith(BOM)).toBe(true);
  });

  test("mỗi ô được đặt trong dấu nháy kép, các ô cách nhau bằng dấu phẩy", () => {
    downloadCsv("a.csv", [["a", "b"]]);
    expect(blobs[0].content).toBe(`${BOM}"a","b"`);
  });

  test("các dòng cách nhau bằng CRLF và không có dòng thừa ở cuối", () => {
    downloadCsv("a.csv", [["a"], ["b"]]);
    expect(blobs[0].content).toBe(`${BOM}"a"\r\n"b"`);
  });

  test("dấu nháy kép trong ô được nhân đôi", () => {
    downloadCsv("a.csv", [['Anh "Ba"']]);
    expect(blobs[0].content).toBe(`${BOM}"Anh ""Ba"""`);
  });

  test("dấu phẩy trong ô không làm tách cột", () => {
    downloadCsv("a.csv", [["Hà Nội, Việt Nam"]]);
    expect(blobs[0].content).toBe(`${BOM}"Hà Nội, Việt Nam"`);
  });

  test("xuống dòng trong ô được giữ nguyên bên trong nháy kép", () => {
    downloadCsv("a.csv", [["dòng 1\ndòng 2"]]);
    expect(blobs[0].content).toBe(`${BOM}"dòng 1\ndòng 2"`);
  });

  test("giữ nguyên tiếng Việt có dấu", () => {
    downloadCsv("a.csv", [["Nguyễn Văn Ạ"]]);
    expect(blobs[0].content).toContain("Nguyễn Văn Ạ");
  });

  test('ô rỗng vẫn xuất thành ""', () => {
    downloadCsv("a.csv", [["", "x"]]);
    expect(blobs[0].content).toBe(`${BOM}"","x"`);
  });

  test("không có dòng nào thì file chỉ gồm BOM", () => {
    downloadCsv("a.csv", []);
    expect(blobs[0].content).toBe(BOM);
  });

  test("Blob có kiểu text/csv", () => {
    downloadCsv("a.csv", [["a"]]);
    expect(blobs[0].type).toContain("text/csv");
  });

  test("giá trị null/undefined/số trong dòng không làm hàm crash", () => {
    const rows = [[undefined, null, 5]] as unknown as string[][];
    expect(() => downloadCsv("a.csv", rows)).not.toThrow();
    expect(blobs[0].content).toBe(`${BOM}"","","5"`);
  });

  test("không sửa mảng rows truyền vào", () => {
    const rows = [['a"b']];
    downloadCsv("a.csv", rows);
    expect(rows).toEqual([['a"b']]);
  });
});

describe("downloadCsv - thao tác tải file", () => {
  test("đặt đúng tên file và bấm tải một lần", () => {
    downloadCsv("khach-hang.csv", [["a"]]);
    expect(clicked).toEqual([
      expect.objectContaining({ download: "khach-hang.csv" }),
    ]);
  });

  test("dùng URL tạm do createObjectURL trả về", () => {
    downloadCsv("a.csv", [["a"]]);
    expect(clicked[0].href).toContain("blob:test-url");
  });

  test("giải phóng URL tạm sau khi tải", () => {
    downloadCsv("a.csv", [["a"]]);
    expect(revokeUrl).toHaveBeenCalledWith("blob:test-url");
  });

  test("không để lại thẻ <a> thừa trong trang", () => {
    downloadCsv("a.csv", [["a"]]);
    expect(document.querySelectorAll("a[download]")).toHaveLength(0);
  });
});

describe("exportTableCsv", () => {
  const baseArgs = {
    filename: "kh.csv",
    headers: ["STT", "Tên"],
    mapRow: (item: { name: string }, index: number) => [
      String(index + 1),
      item.name,
    ],
  };

  test("xuất thành công: có dòng tiêu đề, các dòng dữ liệu và thông báo thành công", async () => {
    await exportTableCsv({
      ...baseArgs,
      fetchData: async () => [{ name: "An" }, { name: "Bình" }],
    });
    expect(blobs[0].content).toBe(
      `${BOM}"STT","Tên"\r\n"1","An"\r\n"2","Bình"`,
    );
    expect(clicked[0].download).toBe("kh.csv");
    expect(toast.success).toHaveBeenCalledWith("Xuất file CSV thành công!");
    expect(toast.warning).not.toHaveBeenCalled();
  });

  test("mapRow nhận đúng phần tử và chỉ số bắt đầu từ 0", async () => {
    const mapRow = jest.fn(() => ["x"]);
    await exportTableCsv({
      filename: "a.csv",
      headers: ["h"],
      fetchData: async () => ["a", "b"],
      mapRow,
    });
    expect(mapRow).toHaveBeenNthCalledWith(1, "a", 0);
    expect(mapRow).toHaveBeenNthCalledWith(2, "b", 1);
  });

  test("dữ liệu rỗng thì cảnh báo và không tải file", async () => {
    await exportTableCsv({ ...baseArgs, fetchData: async () => [] });
    expect(toast.warning).toHaveBeenCalledWith("Không có dữ liệu để xuất!");
    expect(clicked).toHaveLength(0);
    expect(toast.success).not.toHaveBeenCalled();
  });

  test("dữ liệu undefined thì cảnh báo và không tải file", async () => {
    await exportTableCsv({ ...baseArgs, fetchData: async () => undefined });
    expect(toast.warning).toHaveBeenCalledWith("Không có dữ liệu để xuất!");
    expect(clicked).toHaveLength(0);
  });

  test("fetchData ném Error thì báo thất bại kèm nội dung lỗi", async () => {
    const spy = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    await exportTableCsv({
      ...baseArgs,
      fetchData: async () => {
        throw new Error("Mất kết nối");
      },
    });
    expect(toast.error).toHaveBeenCalledWith("Xuất file thất bại: Mất kết nối");
    expect(toast.success).not.toHaveBeenCalled();
    expect(clicked).toHaveLength(0);
    spy.mockRestore();
  });

  test("fetchData ném giá trị không phải Error thì vẫn có thông báo đọc được", async () => {
    const spy = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    await exportTableCsv({
      ...baseArgs,
      fetchData: () => Promise.reject("lỗi chuỗi"),
    });
    expect(toast.error).toHaveBeenCalledWith("Xuất file thất bại: lỗi chuỗi");
    spy.mockRestore();
  });

  test("mapRow ném lỗi thì báo thất bại, không báo thành công", async () => {
    const spy = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    await exportTableCsv({
      ...baseArgs,
      fetchData: async () => [{ name: "An" }],
      mapRow: () => {
        throw new Error("Dữ liệu lỗi");
      },
    });
    expect(toast.error).toHaveBeenCalledWith("Xuất file thất bại: Dữ liệu lỗi");
    expect(toast.success).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  test("dòng dữ liệu có trường undefined vẫn xuất được, không bị báo thất bại", async () => {
    await exportTableCsv({
      filename: "a.csv",
      headers: ["Tên"],
      fetchData: async () => [{ name: undefined as unknown as string }],
      mapRow: (item) => [item.name],
    });
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalled();
  });

  test("hàm không ném lỗi ra ngoài khi xuất thất bại", async () => {
    const spy = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    await expect(
      exportTableCsv({
        ...baseArgs,
        fetchData: async () => {
          throw new Error("x");
        },
      }),
    ).resolves.toBeUndefined();
    spy.mockRestore();
  });
});
