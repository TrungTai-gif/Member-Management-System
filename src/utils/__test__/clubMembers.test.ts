import { addClubMember, getClubByCode } from "../../services/apiClub";
import { search, searchCount } from "../../services/apiSearch";
import type { ClubDto } from "../../types/typesClub";
import {
  addClubMembers,
  clubMemberCodes,
  clubMemberTypes,
  loadMemberSearch,
} from "../clubMembers";

jest.mock("../../services/apiClub", () => ({
  addClubMember: jest.fn(),
  getClubByCode: jest.fn(),
}));
jest.mock("../../services/apiSearch", () => ({
  search: jest.fn(),
  searchCount: jest.fn(),
}));

const mockAdd = addClubMember as jest.Mock;
const mockGetClub = getClubByCode as jest.Mock;
const mockSearch = search as jest.Mock;
const mockCount = searchCount as jest.Mock;

const member = (loginCode: string, extra: Record<string, unknown> = {}) => ({
  loginCode,
  memberName: `Tên ${loginCode}`,
  memberType: "gốc",
  ...extra,
});

const club = (code: string, members: unknown[] = []): ClubDto =>
  ({ code, members }) as unknown as ClubDto;

beforeEach(() => {
  jest.resetAllMocks();
});

describe("clubMemberTypes", () => {
  test("khách hàng doanh nghiệp dùng mã 2", () => {
    expect(clubMemberTypes.enterprise).toEqual([2]);
  });

  test("khách hàng cá nhân dùng mã 5", () => {
    expect(clubMemberTypes.individual).toEqual([5]);
  });

  test("đối tác gồm cả đối tác doanh nghiệp (4) và cá nhân (3)", () => {
    expect([...clubMemberTypes.partner].sort()).toEqual([3, 4]);
  });
});

describe("clubMemberCodes", () => {
  test("lấy mã từ danh sách chuỗi", () => {
    expect(clubMemberCodes({ members: ["A", "B"] } as ClubDto)).toEqual([
      "A",
      "B",
    ]);
  });

  test("lấy loginCode từ danh sách object", () => {
    const members = [member("A"), member("B")];
    expect(clubMemberCodes({ members } as unknown as ClubDto)).toEqual([
      "A",
      "B",
    ]);
  });

  test("danh sách trộn chuỗi và object", () => {
    const members = ["A", member("B")];
    expect(clubMemberCodes({ members } as unknown as ClubDto)).toEqual([
      "A",
      "B",
    ]);
  });

  test("loại mã trùng nhưng giữ thứ tự xuất hiện đầu tiên", () => {
    const members = ["A", member("B"), "B", member("A")];
    expect(clubMemberCodes({ members } as unknown as ClubDto)).toEqual([
      "A",
      "B",
    ]);
  });

  test("members là null hoặc undefined thì trả mảng rỗng", () => {
    expect(clubMemberCodes({ members: null } as ClubDto)).toEqual([]);
    expect(clubMemberCodes({} as ClubDto)).toEqual([]);
  });

  test("members rỗng thì trả mảng rỗng", () => {
    expect(clubMemberCodes({ members: [] } as unknown as ClubDto)).toEqual([]);
  });

  test("phần tử null trong members không làm hàm crash và bị bỏ qua", () => {
    const members = ["A", null, member("B")];
    expect(clubMemberCodes({ members } as unknown as ClubDto)).toEqual([
      "A",
      "B",
    ]);
  });

  test("object thiếu loginCode không sinh ra mã undefined", () => {
    const members = ["A", { memberName: "Không có mã" }];
    expect(clubMemberCodes({ members } as unknown as ClubDto)).toEqual(["A"]);
  });

  test("chuỗi rỗng không được tính là mã thành viên", () => {
    const members = ["A", "", "  "];
    expect(clubMemberCodes({ members } as unknown as ClubDto)).toEqual(["A"]);
  });

  test("không dựa vào memberCount", () => {
    expect(
      clubMemberCodes({ members: ["A"], memberCount: 99 } as ClubDto),
    ).toEqual(["A"]);
  });
});

describe("loadMemberSearch", () => {
  test("không có kết quả (count = 0) thì trả mảng rỗng và không gọi search", async () => {
    mockCount.mockResolvedValue(0);
    await expect(loadMemberSearch("abc", undefined, 2)).resolves.toEqual([]);
    expect(mockSearch).not.toHaveBeenCalled();
  });

  test("lấy toàn bộ kết quả trong một trang với pageSize bằng count", async () => {
    mockCount.mockResolvedValue(3);
    mockSearch.mockResolvedValue([member("A"), member("B"), member("C")]);
    await loadMemberSearch("abc", undefined, 2);
    expect(mockSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        pageNumber: 1,
        pageSize: 3,
        searchText: "abc",
      }),
    );
  });

  test("searchText và signal được chuyển cho cả count lẫn search", async () => {
    const signal = new AbortController().signal;
    mockCount.mockResolvedValue(1);
    mockSearch.mockResolvedValue([member("A")]);
    await loadMemberSearch("xyz", signal, 2);
    expect(mockCount).toHaveBeenCalledWith(
      expect.objectContaining({ searchText: "xyz", signal }),
    );
    expect(mockSearch).toHaveBeenCalledWith(
      expect.objectContaining({ searchText: "xyz", signal }),
    );
  });

  test("tham số mặc định: searchText rỗng, memberType 0", async () => {
    mockCount.mockResolvedValue(1);
    mockSearch.mockResolvedValue([member("A")]);
    await loadMemberSearch();
    expect(mockCount).toHaveBeenCalledWith(
      expect.objectContaining({ searchText: "", memberType: 0 }),
    );
  });

  test("đã hủy trước khi có count thì trả mảng rỗng và không gọi search", async () => {
    const controller = new AbortController();
    mockCount.mockImplementation(async () => {
      controller.abort();
      return 5;
    });
    await expect(loadMemberSearch("", controller.signal, 2)).resolves.toEqual(
      [],
    );
    expect(mockSearch).not.toHaveBeenCalled();
  });

  test("đã hủy trong lúc search thì trả mảng rỗng", async () => {
    const controller = new AbortController();
    mockCount.mockResolvedValue(1);
    mockSearch.mockImplementation(async () => {
      controller.abort();
      return [member("A")];
    });
    await expect(loadMemberSearch("", controller.signal, 2)).resolves.toEqual(
      [],
    );
  });

  test("API trả ít hơn count thì báo lỗi, không trả kết quả thiếu", async () => {
    mockCount.mockResolvedValue(3);
    mockSearch.mockResolvedValue([member("A"), member("B")]);
    await expect(loadMemberSearch("", undefined, 2)).rejects.toThrow(
      "API Search chưa trả đủ thành viên để tính chính xác phân trang.",
    );
  });

  test("lỗi từ searchCount được ném ra tiếp", async () => {
    mockCount.mockRejectedValue(new Error("Lỗi count"));
    await expect(loadMemberSearch("", undefined, 2)).rejects.toThrow(
      "Lỗi count",
    );
  });

  test("lỗi từ search được ném ra tiếp", async () => {
    mockCount.mockResolvedValue(1);
    mockSearch.mockRejectedValue(new Error("Lỗi search"));
    await expect(loadMemberSearch("", undefined, 2)).rejects.toThrow(
      "Lỗi search",
    );
  });

  test("loại thành viên trùng loginCode", async () => {
    mockCount.mockResolvedValue(3);
    mockSearch.mockResolvedValue([member("A"), member("B"), member("A")]);
    const result = await loadMemberSearch("", undefined, 2);
    expect(result.map((m) => m.loginCode).sort()).toEqual(["A", "B"]);
  });

  test.each([
    [2, "Khách hàng doanh nghiệp"],
    [3, "Đối tác cá nhân"],
    [4, "Đối tác doanh nghiệp"],
    [5, "Khách hàng cá nhân"],
  ])("memberType %i được gắn nhãn '%s'", async (type, label) => {
    mockCount.mockResolvedValue(1);
    mockSearch.mockResolvedValue([member("A")]);
    const result = await loadMemberSearch("", undefined, type);
    expect(result[0].memberType).toBe(label);
  });

  test.each([3, 5])(
    "memberType %i gửi đồng nhất cho cả searchCount lẫn search",
    async (type) => {
      mockCount.mockResolvedValue(1);
      mockSearch.mockResolvedValue([member("A")]);
      await loadMemberSearch("abc", undefined, type);
      expect(mockCount).toHaveBeenCalledWith(
        expect.objectContaining({ memberType: type }),
      );
      expect(mockSearch).toHaveBeenCalledWith(
        expect.objectContaining({ memberType: type }),
      );
    },
  );

  test("memberType không có nhãn (0) thì giữ nguyên memberType của API", async () => {
    mockCount.mockResolvedValue(1);
    mockSearch.mockResolvedValue([member("A", { memberType: "Từ API" })]);
    const result = await loadMemberSearch("", undefined, 0);
    expect(result[0].memberType).toBe("Từ API");
  });

  test("gắn nhãn không làm mất các trường khác và không sửa dữ liệu gốc", async () => {
    const original = member("A", { email: "a@x.com" });
    mockCount.mockResolvedValue(1);
    mockSearch.mockResolvedValue([original]);
    const result = await loadMemberSearch("", undefined, 2);
    expect(result[0]).toMatchObject({ loginCode: "A", email: "a@x.com" });
    expect(original.memberType).toBe("gốc");
  });
});

describe("addClubMembers", () => {
  test("danh sách rỗng thì báo lỗi và không gọi API", async () => {
    await expect(addClubMembers("CLB", [])).rejects.toThrow(
      "Vui lòng chọn ít nhất một thành viên.",
    );
    expect(mockGetClub).not.toHaveBeenCalled();
    expect(mockAdd).not.toHaveBeenCalled();
  });

  test("mã chỉ có khoảng trắng hoặc rỗng không được tính là đã chọn", async () => {
    await expect(addClubMembers("CLB", ["", "   "])).rejects.toThrow(
      "Vui lòng chọn ít nhất một thành viên.",
    );
    expect(mockAdd).not.toHaveBeenCalled();
  });

  test("câu lạc bộ trả về có mã khác thì báo không tìm thấy", async () => {
    mockGetClub.mockResolvedValue(club("KHAC"));
    await expect(addClubMembers("CLB", ["A"])).rejects.toThrow(
      "Không tìm thấy câu lạc bộ.",
    );
    expect(mockAdd).not.toHaveBeenCalled();
  });

  test("thành viên đã thuộc CLB thì báo lỗi và không thêm ai", async () => {
    mockGetClub.mockResolvedValue(club("CLB", ["A"]));
    await expect(addClubMembers("CLB", ["A", "B"])).rejects.toThrow(
      "Một số thành viên đã thuộc câu lạc bộ.",
    );
    expect(mockAdd).not.toHaveBeenCalled();
  });

  test("thêm thành công: gọi API từng người theo thứ tự và trả về CLB đã lưu", async () => {
    const saved = club("CLB", ["X", "A", "B"]);
    mockGetClub
      .mockResolvedValueOnce(club("CLB", ["X"]))
      .mockResolvedValueOnce(saved);
    mockAdd.mockResolvedValue(undefined);
    await expect(addClubMembers("CLB", ["A", "B"])).resolves.toBe(saved);
    expect(mockAdd.mock.calls).toEqual([
      ["CLB", "A"],
      ["CLB", "B"],
    ]);
  });

  test("mã trùng trong danh sách chọn chỉ được thêm một lần", async () => {
    mockGetClub
      .mockResolvedValueOnce(club("CLB", []))
      .mockResolvedValueOnce(club("CLB", ["A"]));
    await addClubMembers("CLB", ["A", "A"]);
    expect(mockAdd).toHaveBeenCalledTimes(1);
  });

  test("đọc lại CLB sau khi thêm để lấy dữ liệu đã lưu", async () => {
    mockGetClub
      .mockResolvedValueOnce(club("CLB", []))
      .mockResolvedValueOnce(club("CLB", ["A"]));
    await addClubMembers("CLB", ["A"]);
    expect(mockGetClub).toHaveBeenCalledTimes(2);
    expect(mockGetClub).toHaveBeenNthCalledWith(1, "CLB");
    expect(mockGetClub).toHaveBeenNthCalledWith(2, "CLB");
  });

  test("lỗi giữa chừng: dừng lại, không thêm người sau và báo 'Đã thêm n/m'", async () => {
    mockGetClub
      .mockResolvedValueOnce(club("CLB", []))
      .mockResolvedValueOnce(club("CLB", ["A"]));
    mockAdd
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("Lỗi mạng"))
      .mockResolvedValue(undefined);
    await expect(addClubMembers("CLB", ["A", "B", "C"])).rejects.toThrow(
      "Đã thêm 1/3 thành viên. Lỗi mạng",
    );
    expect(mockAdd).toHaveBeenCalledTimes(2);
  });

  test("lỗi ngay người đầu tiên và chưa ai được lưu thì ném lại đúng lỗi gốc", async () => {
    const original = new Error("Không thể thêm");
    mockGetClub.mockResolvedValue(club("CLB", []));
    mockAdd.mockRejectedValue(original);
    await expect(addClubMembers("CLB", ["A", "B"])).rejects.toBe(original);
    expect(mockAdd).toHaveBeenCalledTimes(1);
  });

  test("API báo lỗi nhưng thực tế đã lưu đủ thì coi là thành công", async () => {
    const saved = club("CLB", ["A"]);
    mockGetClub
      .mockResolvedValueOnce(club("CLB", []))
      .mockResolvedValueOnce(saved);
    mockAdd.mockRejectedValue(new Error("Timeout"));
    await expect(addClubMembers("CLB", ["A"])).resolves.toBe(saved);
  });

  test("API báo thành công nhưng dữ liệu đọc lại không có thành viên thì báo chưa xác nhận", async () => {
    mockGetClub
      .mockResolvedValueOnce(club("CLB", []))
      .mockResolvedValueOnce(club("CLB", []));
    mockAdd.mockResolvedValue(undefined);
    await expect(addClubMembers("CLB", ["A"])).rejects.toThrow(
      "Chưa xác nhận được thành viên đã lưu.",
    );
  });

  test("thêm đủ nhưng thành viên cũ biến mất khỏi dữ liệu đọc lại thì báo chưa xác nhận", async () => {
    mockGetClub
      .mockResolvedValueOnce(club("CLB", ["X"]))
      .mockResolvedValueOnce(club("CLB", ["A"]));
    mockAdd.mockResolvedValue(undefined);
    await expect(addClubMembers("CLB", ["A"])).rejects.toThrow(
      "Chưa xác nhận được thành viên đã lưu.",
    );
  });

  test("lỗi dạng chuỗi (không phải Error) vẫn không bị nuốt mất", async () => {
    mockGetClub
      .mockResolvedValueOnce(club("CLB", []))
      .mockResolvedValueOnce(club("CLB", []));
    mockAdd.mockRejectedValue("lỗi dạng chuỗi");
    await expect(addClubMembers("CLB", ["A"])).rejects.toBeDefined();
  });

  test("lỗi khi đọc CLB lần đầu được ném ra và không thêm ai", async () => {
    mockGetClub.mockRejectedValue(new Error("Không tải được"));
    await expect(addClubMembers("CLB", ["A"])).rejects.toThrow(
      "Không tải được",
    );
    expect(mockAdd).not.toHaveBeenCalled();
  });

  test("lỗi khi đọc lại CLB sau khi thêm được ném ra", async () => {
    mockGetClub
      .mockResolvedValueOnce(club("CLB", []))
      .mockRejectedValueOnce(new Error("Không tải lại được"));
    mockAdd.mockResolvedValue(undefined);
    await expect(addClubMembers("CLB", ["A"])).rejects.toThrow(
      "Không tải lại được",
    );
  });

  test("so khớp mã CLB trả về với clubId nhận vào, phân biệt hoa thường", async () => {
    mockGetClub.mockResolvedValue(club("clb"));
    await expect(addClubMembers("CLB", ["A"])).rejects.toThrow(
      "Không tìm thấy câu lạc bộ.",
    );
  });
});
