import "./environment.cjs";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { clubRoutes } from "../../../routers/clubRoutes";
import { server } from "../../../mocks/server";
import { mountMainLayoutRoutes, setupMswServer } from "../../../utils/testIntegration";
import ClubImport from "../../../pages/Club/ClubImport";
import type { ClubDto, ClubMemberDto } from "../../../types/typesClub";
import type { CurrentUser } from "../../../types/auth";

setupMswServer();
jest.setTimeout(60000);



const clubUser = {
  fullName: "Nguyễn Minh An",
  username: "engagement@example.test",
  permisions: ["2.1", "2.2", "2.4", "2.5"],
};

const makeClub = (code = "CL001", extra: Partial<ClubDto> = {}): ClubDto => ({
  code, nameVi: `Câu lạc bộ Công nghệ ${code}`, nameEn: "Vietnam Technology Club",
  shortName: "CNTT", address: "12 Nguyễn Văn Bảo", taxCode: "0312345678",
  phone: "0901234567", email: "club@example.test", website: "https://hca.example.test",
  fanpage: "https://social.example.test/hca", foundedDate: "2020-03-15T00:00:00.000Z",
  decision: "QD01/2020", industry: "IT", field: "SW", market: "VN",
  members: [], contacts: [], isActive: true, ...extra,
});

const makeMember = (index: number, memberType = "Enterprise"): ClubMemberDto => ({
  loginCode: `DN${String(index).padStart(3, "0")}`,
  memberName: `Doanh nghiệp Thành Công ${index}`,
  email: `member${index}@example.test`, memberType,
  field: "SW", market: "VN", targetCustomers: "SME", size: "50-100",
});

// Mỗi test có kho dữ liệu riêng; chỉ các request đúng contract mới cập nhật kho này.
const setupClubApi = (initialClubs = [makeClub()], initialMembers = [makeMember(1)]) => {
  const clubs = new Map(initialClubs.map(club => [club.code, JSON.parse(JSON.stringify(club)) as ClubDto]));
  const members = initialMembers.map(member => ({ ...member }));
  const posts: ClubDto[] = [];
  const adds: Array<{ code: string; loginCode: string }> = [];
  const deletes: string[] = [];
  const memberDeletes: Array<{ code: string; loginCode: string }> = [];
  const searches: URL[] = [];
  const counts: URL[] = [];
  let reads = 0;
  const searchMembers = (request: Request, memberType: string, count = false) => {
    const url = new URL(request.url);
    const keyword = url.searchParams.get("searchText") || "";
    const typeMap: Record<string, string> = count ? { "2": "Enterprise", "3": "Individual", "4": "CustomerPartner", "5": "IndividualPartner" }
      : { "2": "Enterprise", "3": "IndividualPartner", "4": "CustomerPartner", "5": "Individual" };
    const type = typeMap[memberType];
    return members.filter(member => (!type || member.memberType === type) &&
      (keyword === "___@_@___" || `${member.memberName} ${member.loginCode}`.toLocaleLowerCase().includes(keyword.toLocaleLowerCase())));
  };
  server.use(
    http.get("/api/Industry", () => HttpResponse.json([
      { code: "IT", name: "Công nghệ thông tin" }, { code: "BIO", name: "Công nghệ sinh học" },
    ])),
    http.get("/api/Field", () => HttpResponse.json([
      { code: "SW", name: "Phần mềm", industryCode: "IT", groups: [] },
      { code: "DATA", name: "Dữ liệu", industryCode: "IT", groups: [] },
      { code: "MED", name: "Y sinh", industryCode: "BIO", groups: [] },
    ])),
    http.get("/api/Market", () => HttpResponse.json([
      { code: "VN", name: "Việt Nam" }, { code: "JP", name: "Nhật Bản" },
    ])),
    http.get("/api/Club", () => { reads += 1; return HttpResponse.json(Array.from(clubs.values())); }),
    http.get("/api/Club/bycode/:code", ({ params }) => {
      const club = clubs.get(String(params.code));
      return club ? HttpResponse.json(club) : new HttpResponse(null, { status: 404 });
    }),
    http.post("/api/Club", async ({ request }) => {
      const body = await request.json() as ClubDto;
      posts.push(body);
      if (!body.code || !body.nameVi || clubs.has(body.code)) return HttpResponse.json({ message: "Mã hoặc tên không hợp lệ." }, { status: 400 });
      clubs.set(body.code, body);
      return HttpResponse.json(body);
    }),
    http.delete("/api/Club/:code", ({ params }) => {
      const code = String(params.code); deletes.push(code);
      return HttpResponse.json(clubs.delete(code));
    }),
    http.get("/api/Club/member/:code/:loginCode", ({ params }) => {
      const code = String(params.code), loginCode = String(params.loginCode);
      adds.push({ code, loginCode });
      const club = clubs.get(code), member = members.find(item => item.loginCode === loginCode);
      if (!club || !member) return new HttpResponse(null, { status: 404 });
      const existing = club.members ?? [];
      if (existing.some(item => (typeof item === "string" ? item : item.loginCode) === loginCode)) return HttpResponse.json(false);
      club.members = [...existing, member];
      return HttpResponse.text(loginCode);
    }),
    http.delete("/api/Club/member/:code/:loginCode", ({ params }) => {
      const code = String(params.code), loginCode = String(params.loginCode);
      memberDeletes.push({ code, loginCode });
      const club = clubs.get(code);
      if (!club) return new HttpResponse(null, { status: 404 });
      const before = club.members ?? [];
      club.members = before.filter(item => (typeof item === "string" ? item : item.loginCode) !== loginCode);
      return HttpResponse.json(club.members.length !== before.length);
    }),
    http.get("/api/Search/count/:memberType/:field/:market/:target/:size/:page/:pageSize", ({ params, request }) => {
      counts.push(new URL(request.url));
      return HttpResponse.json({ count: searchMembers(request, String(params.memberType), true).length });
    }),
    http.get("/api/Search/:memberType/:field/:market/:target/:size/:page/:pageSize", ({ params, request }) => {
      searches.push(new URL(request.url));
      const result = searchMembers(request, String(params.memberType));
      const page = Number(params.page), size = Number(params.pageSize);
      return HttpResponse.json(result.slice((page - 1) * size, page * size));
    }),
  );
  return { clubs, members, posts, adds, deletes, memberDeletes, searches, counts, readCount: () => reads };
};


let api: ReturnType<typeof setupClubApi>;
beforeEach(() => { api = setupClubApi(); });

// Dùng MainScreen và AuthProvider thật; chỉ phiên /verify được mô phỏng qua MSW.
function setupClub(path = "/clubs", user: CurrentUser = clubUser) {
  return mountMainLayoutRoutes(clubRoutes, [path], user);
}
async function findClubRow(name = /Câu lạc bộ Công nghệ CL001/) {
  return within(await screen.findByRole("table", {}, { timeout: 5000 })).findByRole("row", { name }, { timeout: 5000 });
}
async function chooseCategory(label: string, option: string) {
  const group = screen.getByRole("group", { name: new RegExp("^" + label) });
  await userEvent.click(within(group).getByRole("button"));
  await userEvent.click(await within(group).findByRole("option", { name: option }, { timeout: 5000 }));
}
async function fillClub(code = "CLNEW", name = "Câu lạc bộ Đổi mới Sáng tạo") {
  await screen.findByRole("heading", { name: "Thêm câu lạc bộ" }, { timeout: 5000 });
  await userEvent.paste(screen.getByRole("textbox", { name: /^Mã câu lạc bộ/ }), code);
  await userEvent.paste(screen.getByRole("textbox", { name: /^Tên Tiếng Việt/ }), name);
  await chooseCategory("Ngành", "Công nghệ thông tin");
  await chooseCategory("Lĩnh vực", "Phần mềm");
  await chooseCategory("Thị trường", "Việt Nam");
}
async function openDelete(name = /Câu lạc bộ Công nghệ CL001/) {
  const row = await findClubRow(name);
  await userEvent.click(within(row).getByRole("button", { name: "Mở menu hành động" }));
  await userEvent.click(screen.getByRole("button", { name: "Xóa" }));
  return screen.findByRole("dialog", {}, { timeout: 5000 });
}

describe("Club – danh sách và quyền", () => {
  test("IT-CLUB-01-LOAD: tải, mapping danh mục và đếm members thay memberCount cũ", async () => {
    api = setupClubApi([makeClub("CL001", { members: [makeMember(1)], memberCount: 99 })]);
    setupClub();
    const row = await findClubRow();
    expect(within(row).getAllByRole("cell", { name: "1" })).toHaveLength(2);
    expect(within(row).queryByText("99")).not.toBeInTheDocument();
    expect(await within(row).findByText("Phần mềm", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(within(row).getByText("Đang hoạt động")).toBeInTheDocument();
    expect(api.readCount()).toBe(1);
  });
  test("IT-CLUB-01-EMPTY: danh sách rỗng không hiện phân trang", async () => {
    api = setupClubApi([]); setupClub();
    expect(await within(await screen.findByRole("table", {}, { timeout: 5000 })).findByText("Không có dữ liệu phù hợp", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Phân trang" })).not.toBeInTheDocument();
  });
  test.each([400, 403, 404, 409, 422, 500])("IT-CLUB-01-HTTP-%s: GET lỗi kết thúc loading và báo Toast", async status => {
    server.use(http.get("/api/Club", () => HttpResponse.json({ message: "Không tải được câu lạc bộ" }, { status })));
    setupClub();
    expect(await screen.findByRole("status", {}, { timeout: 5000 })).toHaveTextContent(/thất bại|Không tải/);
    expect(within(screen.getByRole("table")).getByText("Không thể tải dữ liệu.")).toBeInTheDocument();
  });
  test("IT-CLUB-01-NETWORK: lỗi mạng không hiển thị danh sách thành công", async () => {
    server.use(http.get("/api/Club", () => HttpResponse.error())); setupClub();
    expect(await screen.findByRole("status", {}, { timeout: 5000 })).toHaveTextContent(/thất bại/i);
    expect(await within(screen.getByRole("table")).findByText("Không thể tải dữ liệu.", {}, { timeout: 5000 })).toBeInTheDocument();
  });
  test("IT-CLUB-01-SHAPE: response sai cấu trúc bị từ chối, không coi là danh sách rỗng hợp lệ", async () => {
    server.use(http.get("/api/Club", () => HttpResponse.json({ items: [] }))); setupClub();
    expect(await screen.findByRole("status", {}, { timeout: 5000 })).toHaveTextContent("Phản hồi danh sách câu lạc bộ không hợp lệ.");
  });
  test("IT-CLUB-01-SESSION: API trả 401 làm phiên thật bị xóa và về đăng nhập", async () => {
    server.use(http.get("/api/Club", () => new HttpResponse(null, { status: 401 })));
    const { router } = setupClub();
    expect(await screen.findByText("Trang đăng nhập", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
    expect(localStorage.getItem("currentUser")).toBeNull();
  });
  test("IT-CLUB-01-PERM: thiếu quyền xem bị chặn trước request Club", async () => {
    setupClub("/clubs", { ...clubUser, permisions: ["7.1"] });
    expect(await screen.findByText("Trang không có quyền", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(api.readCount()).toBe(0);
  });
  test("IT-CLUB-01-VIEWER: chỉ xem không có Thêm, nhập file hoặc Xóa", async () => {
    setupClub("/clubs", { ...clubUser, permisions: ["2.1"] });
    const row = await findClubRow();
    expect(screen.queryByRole("button", { name: "Thêm mới" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tải file lên" })).not.toBeInTheDocument();
    await userEvent.click(within(row).getByRole("button", { name: "Mở menu hành động" }));
    expect(screen.queryByRole("button", { name: "Xóa" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Chi tiết câu lạc bộ" })).toBeInTheDocument();
  });
  test.each([["CL007", "Câu lạc bộ Đổi mới"], ["  Đổi mới  ", "Câu lạc bộ Đổi mới"], ["không tồn tại", "Không có dữ liệu phù hợp"], ["[]&?", "Không có dữ liệu phù hợp"]])("IT-CLUB-01-SEARCH: tìm toàn danh sách với %s và reset trang", async (keyword, expectedText) => {
    api = setupClubApi(Array.from({ length: 7 }, (_, i) => makeClub("CL00" + (i + 1), { nameVi: i === 6 ? "Câu lạc bộ Đổi mới" : "Câu lạc bộ " + (i + 1) })));
    const { router } = setupClub("/clubs?page=2");
    await findClubRow(/Câu lạc bộ Đổi mới/);
    await userEvent.type(screen.getByPlaceholderText("Từ khóa"), keyword.replace(/\[/g, "[[") + "{enter}");
    await waitFor(() => expect(router.state.location.search).not.toContain("page=2"), { timeout: 5000 });
    const table = screen.getByRole("table");
    expect(await within(table).findByText(expectedText, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(api.readCount()).toBe(1);
  });
  test("IT-CLUB-01-PAGE: STT liên tục và URL vượt giới hạn được sửa", async () => {
    api = setupClubApi(Array.from({ length: 7 }, (_, i) => makeClub("CL00" + (i + 1))));
    const { router } = setupClub("/clubs?page=999");
    const row = await findClubRow(/CL007/);
    expect(within(row).getByRole("cell", { name: "7" })).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.search).toBe("?page=2"), { timeout: 5000 });
    await userEvent.click(within(screen.getByRole("navigation", { name: "Phân trang" })).getByRole("button", { name: "1" }));
    expect(await findClubRow()).toBeInTheDocument();
  });
  test("IT-CLUB-01-FILTER: kết hợp hai danh mục và bỏ lọc khôi phục dữ liệu", async () => {
    api = setupClubApi([makeClub(), makeClub("CL002", { field: "DATA", market: "JP" })]); setupClub();
    await findClubRow();
    await userEvent.click(screen.getByRole("button", { name: "Lĩnh vực" }));
    await userEvent.click(await screen.findByRole("option", { name: "Dữ liệu" }, { timeout: 5000 }));
    await userEvent.click(screen.getByRole("button", { name: "Thị trường" }));
    await userEvent.click(await screen.findByRole("option", { name: "Nhật Bản" }, { timeout: 5000 }));
    expect(await findClubRow(/CL002/)).toBeInTheDocument();
    expect(within(screen.getByRole("table")).queryByText("Câu lạc bộ Công nghệ CL001")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Lĩnh vực" }));
    await userEvent.click(screen.getByRole("option", { name: "Tất cả" }));
    await userEvent.click(screen.getByRole("button", { name: "Thị trường" }));
    await userEvent.click(screen.getByRole("option", { name: "Tất cả" }));
    expect(await findClubRow()).toBeInTheDocument();
  });
});

describe("Club – tạo, chi tiết, xác nhận xóa", () => {
  test("IT-CLUB-01-CREATE: lưu payload bắt buộc, GET lại, mở chi tiết đúng mã", async () => {
    const { router } = setupClub("/clubs/new"); await fillClub();
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    expect(await findClubRow(/Đổi mới Sáng tạo/)).toBeInTheDocument();
    expect(api.posts).toHaveLength(1);
    expect(api.posts[0]).toMatchObject({ code: "CLNEW", nameVi: "Câu lạc bộ Đổi mới Sáng tạo", industry: "IT", field: "SW", market: "VN", contacts: [] });
    await act(async () => { await router.navigate("/clubs/CLNEW"); });
    expect(await screen.findByRole("textbox", { name: /^Mã câu lạc bộ/ }, { timeout: 5000 })).toHaveTextContent("CLNEW");
    expect(screen.getByRole("textbox", { name: /^Tên Tiếng Việt/ })).toHaveTextContent("Câu lạc bộ Đổi mới Sáng tạo");
    expect(screen.queryByRole("button", { name: "Thêm" })).not.toBeInTheDocument();
  });
  test("IT-CLUB-01-REQUIRED: submit trống hiện lỗi cho năm trường và không POST", async () => {
    setupClub("/clubs/new"); await screen.findByRole("heading", { name: "Thêm câu lạc bộ" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    for (const label of ["mã câu lạc bộ", "tên tiếng việt", "ngành", "lĩnh vực", "thị trường"]) expect(screen.getByText("Vui lòng nhập hoặc chọn " + label + ".")).toBeInTheDocument();
    expect(api.posts).toHaveLength(0);
  });
  test("IT-CLUB-01-BLANK: tên toàn khoảng trắng không được lưu", async () => {
    setupClub("/clubs/new"); await fillClub("CLNEW", "   ");
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    expect(screen.getByText("Vui lòng nhập hoặc chọn tên tiếng việt.")).toBeInTheDocument();
    expect(api.posts).toHaveLength(0);
  });
  test("IT-CLUB-01-DUPLICATE: mã đã tồn tại khác hoa/thường không được POST", async () => {
    setupClub("/clubs/new"); await fillClub("cl001");
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    expect(screen.getByText("Mã câu lạc bộ đã tồn tại.")).toBeInTheDocument();
    expect(api.posts).toHaveLength(0);
  });
  test("IT-CLUB-01-LIMIT: tên 151 ký tự bị chặn trước POST", async () => {
    setupClub("/clubs/new"); await fillClub("CLNEW", "A".repeat(151));
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    expect(screen.getByText("Nội dung tối đa 150 ký tự.")).toBeInTheDocument();
    expect(api.posts).toHaveLength(0);
  });
  test("IT-CLUB-01-EMAIL: email sai báo lỗi, sửa đúng xóa lỗi và lưu đúng payload", async () => {
    setupClub("/clubs/new"); await fillClub();
    const email = screen.getByRole("textbox", { name: "Email" });
    await userEvent.paste(email, "sai-email");
    expect(email).toHaveAttribute("aria-invalid", "true");
    await userEvent.clear(email); await userEvent.paste(email, "club@example.test");
    expect(email).toHaveAttribute("aria-invalid", "false");
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    await findClubRow(/Đổi mới Sáng tạo/);
    expect(api.posts[0].email).toBe("club@example.test");
  });
  test("IT-CLUB-01-INDUSTRY: đổi ngành loại lựa chọn lĩnh vực cũ", async () => {
    setupClub("/clubs/new"); await fillClub();
    await chooseCategory("Ngành", "Công nghệ sinh học");
    const group = screen.getByRole("group", { name: /^Lĩnh vực/ });
    expect(within(group).getByRole("button")).not.toHaveTextContent("Phần mềm");
    await userEvent.click(within(group).getByRole("button"));
    expect(within(group).queryByRole("option", { name: "Phần mềm" })).not.toBeInTheDocument();
    expect(await within(group).findByRole("option", { name: "Y sinh" }, { timeout: 5000 })).toBeInTheDocument();
  });
  test("IT-CLUB-01-CANCEL: hủy không POST và về danh sách", async () => {
    const { router } = setupClub("/clubs/new"); await fillClub();
    await userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    await userEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Đồng ý",
      }),
    );
    await findClubRow(); expect(router.state.location.pathname).toBe("/clubs");
    expect(api.posts).toHaveLength(0);
  });
  test("IT-CLUB-01-POST-ERROR: lỗi lưu giữ form, không thành công giả", async () => {
    server.use(http.post("/api/Club", () => HttpResponse.json({ message: "Không thể lưu" }, { status: 500 })));
    const { router } = setupClub("/clubs/new"); await fillClub();
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    expect(await screen.findByRole("status", {}, { timeout: 5000 })).toHaveTextContent(/thất bại|Không thể/);
    expect(router.state.location.pathname).toBe("/clubs/new");
    expect(screen.getByRole("textbox", { name: /^Tên Tiếng Việt/ })).toHaveValue("Câu lạc bộ Đổi mới Sáng tạo");
  });
  test("IT-CLUB-01-POST-FALSE: HTTP 200 false không có bản ghi mới thì không báo thành công", async () => {
    server.use(http.post("/api/Club", () => HttpResponse.json(false)));
    const { router } = setupClub("/clubs/new"); await fillClub();
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    expect(await screen.findByRole("status", {}, { timeout: 5000 })).toHaveTextContent("Chưa xác nhận được câu lạc bộ đã lưu");
    expect(router.state.location.pathname).toBe("/clubs/new");
    expect(api.clubs.has("CLNEW")).toBe(false);
  });
  test("IT-CLUB-02-DETAIL: đọc đầy đủ trường theo mã, null không thành chữ null", async () => {
    api = setupClubApi([makeClub("CL001", { shortName: null, contacts: [{ fullName: "Trần Thu Hà", email: "ha@example.test", phone: "0901234567", position: "Điều phối", gender: 1 }] })]);
    setupClub("/clubs/CL001");
    expect(await screen.findByRole("textbox", { name: /^Tên Tiếng Anh/ }, { timeout: 5000 })).toHaveTextContent("Vietnam Technology Club");
    expect(screen.getByRole("textbox", { name: /^Tên viết tắt/ })).toHaveTextContent("-");
    expect(screen.getByRole("textbox", { name: /^Quyết định thành lập/ })).toHaveTextContent("QD01/2020");
    expect(screen.getByText("Trần Thu Hà")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Đóng" })).toBeInTheDocument();
  });
  test("IT-CLUB-02-MISSING: mã không tồn tại không hiển thị form giả", async () => {
    setupClub("/clubs/MISSING");
    expect(await screen.findByRole("heading", { name: "Không thể tải dữ liệu" }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: /^Mã câu lạc bộ/ })).not.toBeInTheDocument();
  });
  test("IT-CLUB-02-DELETE-CANCEL: Hủy không gửi DELETE", async () => {
    setupClub(); const dialog = await openDelete();
    await userEvent.click(within(dialog).getByRole("button", { name: "Hủy" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.deletes).toEqual([]); expect(api.clubs.size).toBe(1);
  });
  test("IT-CLUB-02-DELETE: đúng code, GET tải lại và bản ghi mất khỏi bảng", async () => {
    setupClub(); const dialog = await openDelete();
    await userEvent.click(within(dialog).getByRole("button", { name: "Đồng ý" }));
    expect(await within(screen.getByRole("table")).findByText("Không có dữ liệu phù hợp", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(api.deletes).toEqual(["CL001"]); expect(api.clubs.size).toBe(0);
    expect(api.readCount()).toBe(2);
  });
  test("IT-CLUB-02-DELETE-FALSE: false không đóng hộp thoại hoặc báo xóa thành công", async () => {
    server.use(http.delete("/api/Club/:code", () => HttpResponse.json(false)));
    setupClub(); const dialog = await openDelete();
    await userEvent.click(within(dialog).getByRole("button", { name: "Đồng ý" }));
    expect(await screen.findByRole("status", {}, { timeout: 5000 })).toHaveTextContent("Bản ghi không còn tồn tại.");
    expect(screen.getByRole("dialog")).toBeInTheDocument(); expect(api.clubs.size).toBe(1);
  });
  test("IT-CLUB-02-LAST-ROW: xóa dòng cuối trang hai đưa về trang một", async () => {
    api = setupClubApi(Array.from({ length: 7 }, (_, i) => makeClub("CL00" + (i + 1))));
    const { router } = setupClub("/clubs?page=2"); const dialog = await openDelete(/CL007/);
    await userEvent.click(within(dialog).getByRole("button", { name: "Đồng ý" }));
    expect(await findClubRow()).toBeInTheDocument();
    expect(api.deletes).toEqual(["CL007"]);
    await waitFor(() => expect(router.state.location.search).toBe(""), { timeout: 5000 });
  });
});

describe("Club – thêm và gỡ liên kết thành viên", () => {
  test.each([
    ["individual", "Individual", "/5/", "/3/"],
    ["partner", "IndividualPartner", "/3/", "/5/"],
    ["partner", "CustomerPartner", "/4/", "/4/"],
  ])("IT-CLUB-03-TYPE: tab %s lấy đúng %s từ Search và count", async (kind, type, listType, countType) => {
    api = setupClubApi([makeClub()], [makeMember(1, type)]);
    setupClub(`/clubs/CL001/members/${kind}/new`);
    const table = await screen.findByRole("table", {}, { timeout: 5000 });
    expect(await within(table).findByText("DN001", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(api.searches.some(url => url.pathname.startsWith("/api/Search" + listType))).toBe(true);
    expect(api.counts.some(url => url.pathname.startsWith("/api/Search/count" + countType))).toBe(true);
  });
  test("IT-CLUB-03-EXISTING: loại toàn bộ mã đã có kể cả mã thứ bảy trước phân trang", async () => {
    const members = Array.from({ length: 8 }, (_, i) => makeMember(i + 1));
    api = setupClubApi([makeClub("CL001", { members: [members[0], members[6]] })], members);
    setupClub("/clubs/CL001/members/enterprise/new");
    const table = await screen.findByRole("table", {}, { timeout: 5000 });
    expect(await within(table).findByText("DN002", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(within(table).queryByText("DN001")).not.toBeInTheDocument();
    expect(within(table).queryByText("DN007")).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Phân trang" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Thêm" })).toBeDisabled();
    expect(api.searches[0].pathname).toContain("/2/");
  });
  test("IT-CLUB-03-MULTIPAGE: chọn qua hai trang, thêm từng mã một lần và tải lại danh sách", async () => {
    api = setupClubApi([makeClub()], Array.from({ length: 7 }, (_, i) => makeMember(i + 1)));
    const { router } = setupClub("/clubs/CL001/members/enterprise/new");
    const table = await screen.findByRole("table", {}, { timeout: 5000 });
    const first = await within(table).findByRole("row", { name: /DN001/ }, { timeout: 5000 });
    await userEvent.click(within(first).getByRole("checkbox"));
    await userEvent.click(within(screen.getByRole("navigation", { name: "Phân trang" })).getByRole("button", { name: "2" }));
    const last = await within(table).findByRole("row", { name: /DN007/ }, { timeout: 5000 });
    await userEvent.click(within(last).getByRole("checkbox"));
    screen.getAllByText(/^Đã chọn \d+$/).forEach((selectionSummary) => {
      expect(selectionSummary).toHaveTextContent(/^Đã chọn 2$/);
    });
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/clubs/CL001/members/enterprise"), { timeout: 5000 });
    await screen.findByRole("heading", { name: "Danh sách thành viên" }, { timeout: 5000 });
    expect(await within(screen.getByRole("table")).findByText("DN001", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getByText("DN007")).toBeInTheDocument();
    expect(api.adds).toEqual([{ code: "CL001", loginCode: "DN001" }, { code: "CL001", loginCode: "DN007" }]);
  });
  test("IT-CLUB-03-ALL: chọn tất cả, bỏ chọn và indeterminate", async () => {
    api = setupClubApi([makeClub()], [makeMember(1), makeMember(2)]);
    setupClub("/clubs/CL001/members/enterprise/new");
    const table = await screen.findByRole("table", {}, { timeout: 5000 }); await within(table).findByText("DN001", {}, { timeout: 5000 });
    const all = within(table).getByRole("checkbox", { name: "Tất cả" });
    await userEvent.click(all);
    screen.getAllByText(/^Đã chọn \d+$/).forEach((selectionSummary) => {
      expect(selectionSummary).toHaveTextContent(/^Đã chọn 2$/);
    });
    await userEvent.click(within(within(table).getByRole("row", { name: /DN001/ })).getByRole("checkbox"));
    expect(all).toBePartiallyChecked();
    await userEvent.click(all); await userEvent.click(all);
    screen.getAllByText(/^Đã chọn \d+$/).forEach((selectionSummary) => {
      expect(selectionSummary).toHaveTextContent(/^Đã chọn 0$/);
    });
    expect(screen.getByRole("button", { name: "Thêm" })).toBeDisabled();
  });

  test("IT-CLUB-03-ALL-PAGES: chọn tất cả chọn và bỏ chọn thành viên trên mọi trang", async () => {
    api = setupClubApi(
      [makeClub()],
      Array.from({ length: 8 }, (_, index) => makeMember(index + 1)),
    );
    setupClub("/clubs/CL001/members/enterprise/new");
    const table = await screen.findByRole("table", {}, { timeout: 5000 });
    await within(table).findByText("DN001", {}, { timeout: 5000 });
    const all = within(table).getByRole("checkbox", { name: "Tất cả" });
    await userEvent.click(all);
    screen.getAllByText(/^Đã chọn \d+$/).forEach((selectionSummary) => {
      expect(selectionSummary).toHaveTextContent(/^Đã chọn 8$/);
    });
    const pagination = within(
      screen.getByRole("navigation", { name: "Phân trang" }),
    );
    await userEvent.click(pagination.getByRole("button", { name: "2" }));
    const row7 = await within(table).findByRole("row", { name: /DN007/ });
    expect(within(row7).getByRole("checkbox")).toBeChecked();
    expect(within(table).getByRole("checkbox", { name: "Tất cả" })).toBeChecked();
    await userEvent.click(within(table).getByRole("checkbox", { name: "Tất cả" }));
    expect(within(row7).getByRole("checkbox")).not.toBeChecked();
    screen.getAllByText(/^Đã chọn \d+$/).forEach((selectionSummary) => {
      expect(selectionSummary).toHaveTextContent(/^Đã chọn 0$/);
    });
  });
  test("IT-CLUB-03-ADD-ERROR: thêm thất bại không điều hướng thành công", async () => {
    server.use(http.get("/api/Club/member/:code/:loginCode", () => new HttpResponse(null, { status: 500 })));
    const { router } = setupClub("/clubs/CL001/members/enterprise/new");
    const table = await screen.findByRole("table", {}, { timeout: 5000 });
    await userEvent.click(within(await within(table).findByRole("row", { name: /DN001/ }, { timeout: 5000 })).getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    expect(await screen.findByRole("status", {}, { timeout: 5000 })).toHaveTextContent(/Không thể thêm/);
    expect(router.state.location.pathname).toContain("/new");
    expect(api.clubs.get("CL001")?.members).toEqual([]);
  });
  test("IT-CLUB-03-REMOVE: xác nhận chỉ gỡ quan hệ đúng thành viên, không xóa hồ sơ", async () => {
    const member = makeMember(1); api = setupClubApi([makeClub("CL001", { members: [member] })], [member]);
    setupClub("/clubs/CL001/members/enterprise");
    const table = await screen.findByRole("table", {}, { timeout: 5000 }); const row = await within(table).findByRole("row", { name: /DN001/ }, { timeout: 5000 });
    await userEvent.click(within(row).getByRole("button", { name: "Mở menu hành động" }));
    await userEvent.click(screen.getByRole("button", { name: "Xóa khỏi câu lạc bộ" }));
    const dialog = await screen.findByRole("dialog", {}, { timeout: 5000 });
    await userEvent.click(within(dialog).getByRole("button", { name: "Đồng ý" }));
    expect(await within(table).findByText("Không có dữ liệu phù hợp", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(api.memberDeletes).toEqual([{ code: "CL001", loginCode: "DN001" }]);
    expect(api.members).toHaveLength(1);
  });
});

describe("Club – thao tác đang chờ và dữ liệu trả về sai thứ tự", () => {
  test("IT-CLUB-01-PENDING: nhấn Thêm liên tiếp chỉ gửi một POST", async () => {
    let finishRequest!: () => void;
    const pending = new Promise<void>(resolve => { finishRequest = resolve; });
    let posts = 0;
    server.use(http.post("/api/Club", async ({ request }) => {
      const body = await request.json() as ClubDto;
      posts += 1;
      await pending;
      api.clubs.set(body.code, body);
      return HttpResponse.json(body);
    }));
    setupClub("/clubs/new");
    await fillClub();
    try {
      await userEvent.dblClick(screen.getByRole("button", { name: "Thêm" }));
      await waitFor(() => expect(posts).toBe(1), { timeout: 5000 });
      expect(screen.getByRole("button", { name: "Thêm" })).toBeDisabled();
    } finally {
      await act(async () => { finishRequest(); });
    }
    expect(await findClubRow(/Đổi mới Sáng tạo/)).toBeInTheDocument();
    expect(posts).toBe(1);
  });
  test("IT-CLUB-02-RACE: GET Club cũ không ghi đè chi tiết Club mới", async () => {
    api = setupClubApi([makeClub(), makeClub("CL002", { nameVi: "Câu lạc bộ Thế hệ Mới" })]);
    let finishRequest!: () => void;
    const pending = new Promise<void>(resolve => { finishRequest = resolve; });
    let oldRequested = false;
    server.use(http.get("/api/Club/bycode/CL001", async () => {
      oldRequested = true; await pending;
      return HttpResponse.json(makeClub());
    }));
    const { router } = setupClub("/clubs/CL001");
    try {
      await waitFor(() => expect(oldRequested).toBe(true), { timeout: 5000 });
      await act(async () => { await router.navigate("/clubs/CL002"); });
      expect(await screen.findByRole("textbox", { name: /^Tên Tiếng Việt/ }, { timeout: 5000 })).toHaveTextContent("Câu lạc bộ Thế hệ Mới");
    } finally {
      await act(async () => { finishRequest(); });
    }
    expect(screen.getByRole("textbox", { name: /^Tên Tiếng Việt/ })).toHaveTextContent("Câu lạc bộ Thế hệ Mới");
  });
});

describe("Club – CSV tạo câu lạc bộ (không phải import thành viên)", () => {
  function setupImport(text: string) {
    const file = new File([text], "cau-lac-bo.csv", { type: "text/csv" });
    // File.text chưa có trong JSDOM; đọc thật bytes qua FileReader.
    Object.defineProperty(file, "text", { value: () => new Promise<string>((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsText(file);
    }) });
    return mountMainLayoutRoutes([{ path: "/clubs/import", element: <ClubImport file={file}
      categories={{ industries: [{ value: "IT", label: "Công nghệ thông tin" }], fields: [{ value: "SW", label: "Phần mềm", industryCode: "IT" }], markets: [{ value: "VN", label: "Việt Nam" }] }}
      existingCodes={["CL001"]} onClose={() => undefined} onSaved={() => undefined} /> }], ["/clubs/import"], clubUser);
  }
  test("IT-CLUB-04-CSV: BOM, tiếng Việt, parse, xác nhận rồi POST đúng dữ liệu", async () => {
    setupImport("\uFEFFMã câu lạc bộ,Tên câu lạc bộ,Ngành,Lĩnh vực,Thị trường\nCSV01,Câu lạc bộ Sáng tạo,IT,SW,VN");
    const table = await screen.findByRole("table", {}, { timeout: 5000 });
    expect(await within(table).findByText("Hợp lệ", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(api.posts).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Thêm" }));
    expect(await within(table).findByText("Đã lưu", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(api.posts[0]).toMatchObject({ code: "CSV01", nameVi: "Câu lạc bộ Sáng tạo", industry: "IT", field: "SW", market: "VN" });
  });
  test("IT-CLUB-04-HEADERS: thiếu cột không gửi request ghi", async () => {
    setupImport("Mã câu lạc bộ,Tên câu lạc bộ\nCSV01,CLB mới");
    expect(await screen.findByRole("status", {}, { timeout: 5000 })).toHaveTextContent("File CSV thiếu cột");
    expect(api.posts).toHaveLength(0);
  });
  test("IT-CLUB-04-EMPTY: CSV trống bị từ chối", async () => {
    setupImport("");
    expect(await screen.findByRole("status", {}, { timeout: 5000 })).toHaveTextContent("File CSV không có dữ liệu.");
    expect(api.posts).toHaveLength(0);
  });
});

