import { search } from "../../services/apiSearch";
import { loadSponsorCustomers } from "../sponsor";

jest.mock("../../services/apiSearch", () => ({
  search: jest.fn(),
}));

const mockSearch = search as jest.Mock;

const PAGE_SIZE = 1000;

const rec = (code: string, extra: Record<string, unknown> = {}) => ({
  loginCode: code,
  memberName: `Tên ${code}`,
  email: `${code.toLowerCase()}@x.com`,
  ...extra,
});

// Tạo một trang gồm `count` bản ghi có mã bắt đầu từ `start`.
const page = (start: number, count: number) =>
  Array.from({ length: count }, (_, i) => rec(`KH${start + i}`));

const signal = () => new AbortController().signal;

beforeEach(() => {
  jest.resetAllMocks();
});

describe("loadSponsorCustomers - một trang", () => {
  test("không có bản ghi nào thì trả mảng rỗng và chỉ gọi API một lần", async () => {
    mockSearch.mockResolvedValue([]);
    await expect(loadSponsorCustomers(signal())).resolves.toEqual([]);
    expect(mockSearch).toHaveBeenCalledTimes(1);
  });

  test("đổi bản ghi Search thành {code, name, email}", async () => {
    mockSearch.mockResolvedValue([rec("KH01")]);
    await expect(loadSponsorCustomers(signal())).resolves.toEqual([
      { code: "KH01", name: "Tên KH01", email: "kh01@x.com" },
    ]);
  });

  test("giữ đúng thứ tự trả về từ API", async () => {
    mockSearch.mockResolvedValue([rec("C"), rec("A"), rec("B")]);
    const result = await loadSponsorCustomers(signal());
    expect(result.map((c) => c.code)).toEqual(["C", "A", "B"]);
  });

  test("gọi Search với memberType 0, trang 1, pageSize 1000 và signal", async () => {
    const s = signal();
    mockSearch.mockResolvedValue([]);
    await loadSponsorCustomers(s);
    expect(mockSearch).toHaveBeenCalledWith({
      memberType: 0,
      pageNumber: 1,
      pageSize: PAGE_SIZE,
      signal: s,
    });
  });

  test("trang chưa đầy (999 bản ghi) thì không gọi trang tiếp theo", async () => {
    mockSearch.mockResolvedValue(page(0, PAGE_SIZE - 1));
    const result = await loadSponsorCustomers(signal());
    expect(result).toHaveLength(PAGE_SIZE - 1);
    expect(mockSearch).toHaveBeenCalledTimes(1);
  });
});

describe("loadSponsorCustomers - nhiều trang", () => {
  test("trang đầy thì lấy tiếp trang sau, tăng pageNumber từng bước", async () => {
    mockSearch
      .mockResolvedValueOnce(page(0, PAGE_SIZE))
      .mockResolvedValueOnce(page(PAGE_SIZE, 5));
    const result = await loadSponsorCustomers(signal());
    expect(result).toHaveLength(PAGE_SIZE + 5);
    expect(mockSearch.mock.calls.map(([args]) => args.pageNumber)).toEqual([
      1, 2,
    ]);
  });

  test("tổng đúng bằng pageSize thì trang kế tiếp rỗng và dừng lại", async () => {
    mockSearch
      .mockResolvedValueOnce(page(0, PAGE_SIZE))
      .mockResolvedValueOnce([]);
    const result = await loadSponsorCustomers(signal());
    expect(result).toHaveLength(PAGE_SIZE);
    expect(mockSearch).toHaveBeenCalledTimes(2);
  });

  test("ba trang liên tiếp", async () => {
    mockSearch
      .mockResolvedValueOnce(page(0, PAGE_SIZE))
      .mockResolvedValueOnce(page(PAGE_SIZE, PAGE_SIZE))
      .mockResolvedValueOnce(page(2 * PAGE_SIZE, 1));
    const result = await loadSponsorCustomers(signal());
    expect(result).toHaveLength(2 * PAGE_SIZE + 1);
    expect(mockSearch).toHaveBeenCalledTimes(3);
  });

  test("API bỏ qua pageNumber và trả lại đúng trang cũ thì báo lỗi, không lặp vô hạn", async () => {
    mockSearch.mockResolvedValue(page(0, PAGE_SIZE));
    await expect(loadSponsorCustomers(signal())).rejects.toThrow(
      "Không thể tải đầy đủ danh sách người tài trợ.",
    );
    expect(mockSearch).toHaveBeenCalledTimes(2);
  });

  test("trang sau có lẫn bản ghi trùng thì chỉ lấy bản ghi mới", async () => {
    const second = [...page(PAGE_SIZE - 2, 2), ...page(PAGE_SIZE, 3)];
    mockSearch
      .mockResolvedValueOnce(page(0, PAGE_SIZE))
      .mockResolvedValueOnce(second);
    const result = await loadSponsorCustomers(signal());
    expect(result).toHaveLength(PAGE_SIZE + 3);
    expect(new Set(result.map((c) => c.code)).size).toBe(result.length);
  });

  test("lỗi ở trang sau được ném ra, không trả danh sách thiếu", async () => {
    mockSearch
      .mockResolvedValueOnce(page(0, PAGE_SIZE))
      .mockRejectedValueOnce(new Error("Mất kết nối"));
    await expect(loadSponsorCustomers(signal())).rejects.toThrow("Mất kết nối");
  });
});

describe("loadSponsorCustomers - dữ liệu bất thường", () => {
  test("trùng loginCode ngay trong cùng một trang thì chỉ giữ một", async () => {
    mockSearch.mockResolvedValue([rec("A"), rec("B"), rec("A")]);
    const result = await loadSponsorCustomers(signal());
    expect(result.map((c) => c.code)).toEqual(["A", "B"]);
  });

  test("bản ghi không có loginCode bị bỏ qua", async () => {
    mockSearch.mockResolvedValue([
      rec("A"),
      { memberName: "Không mã", email: "x@x.com" },
      rec("", { memberName: "Mã rỗng" }),
      rec("   "),
    ]);
    const result = await loadSponsorCustomers(signal());
    expect(result.map((c) => c.code)).toEqual(["A"]);
  });

  test("API trả null thì coi như không có dữ liệu, không crash", async () => {
    mockSearch.mockResolvedValue(null);
    await expect(loadSponsorCustomers(signal())).resolves.toEqual([]);
  });

  test("API trả undefined thì coi như không có dữ liệu, không crash", async () => {
    mockSearch.mockResolvedValue(undefined);
    await expect(loadSponsorCustomers(signal())).resolves.toEqual([]);
  });

  test("API trả đối tượng không phải mảng thì không crash", async () => {
    mockSearch.mockResolvedValue({ msg: "lỗi" });
    await expect(loadSponsorCustomers(signal())).resolves.toEqual([]);
  });

  test("lỗi từ API Search được ném ra tiếp", async () => {
    mockSearch.mockRejectedValue(new Error("Tìm kiếm thất bại"));
    await expect(loadSponsorCustomers(signal())).rejects.toThrow(
      "Tìm kiếm thất bại",
    );
  });

  test("đã hủy giữa chừng thì dừng, không gọi tiếp các trang sau", async () => {
    const controller = new AbortController();
    mockSearch.mockImplementation(async () => {
      controller.abort();
      return page(0, PAGE_SIZE);
    });
    await expect(loadSponsorCustomers(controller.signal)).resolves.toEqual([]);
    expect(mockSearch).toHaveBeenCalledTimes(1);
  });

  test("không làm thay đổi dữ liệu gốc từ API", async () => {
    const data = [rec("A")];
    const snapshot = JSON.stringify(data);
    mockSearch.mockResolvedValue(data);
    await loadSponsorCustomers(signal());
    expect(JSON.stringify(data)).toBe(snapshot);
  });
});
