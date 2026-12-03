import "./environment.cjs";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { clubRoutes } from "../../../routers/clubRoutes";
import { activityRoutes } from "../../../routers/activityRoutes";
import { calendarRoutes } from "../../../routers/calendarRoutes";
import { notificationRoutes } from "../../../routers/notificationRoutes";
import { server } from "../../../mocks/server";
import { mountMainLayoutRoutes, setupMswServer } from "../../../utils/testIntegration";

setupMswServer();
jest.setTimeout(60000);

const routes = [...clubRoutes, ...activityRoutes, ...calendarRoutes, ...notificationRoutes];
const user = {
  fullName: "Nguyễn Minh An", username: "engagement@example.test",
  permisions: ["2.1", "2.4", "7.1", "10.1", "10.4", "11.1"],
};
const member = {
  loginCode: "DN001", memberName: "Công ty Giải pháp Số Việt", email: "hoivien@example.test",
  memberType: "Enterprise", field: "IT", market: "VN", targetCustomers: "SME", size: "50-100",
};
let linked: boolean;
let clubReads: number;
let deletedRelations: string[];
let forbiddenReads: string[];

// Hai module đọc cùng một hội viên; DELETE Club chỉ thay quan hệ, không xóa hồ sơ.
beforeEach(() => {
  linked = true; clubReads = 0; deletedRelations = []; forbiddenReads = [];
  const club = () => ({ code: "CL001", nameVi: "Câu lạc bộ Công nghệ Việt", contacts: [], members: linked ? [member] : [], isActive: true });
  server.use(
    http.get("/api/Club", () => { clubReads += 1; return HttpResponse.json([club()]); }),
    http.get("/api/Club/bycode/CL001", () => HttpResponse.json(club())),
    http.delete("/api/Club/member/:code/:loginCode", ({ params }) => {
      deletedRelations.push(`${params.code}/${params.loginCode}`);
      if (params.code !== "CL001" || params.loginCode !== member.loginCode) return new HttpResponse(null, { status: 404 });
      linked = false; return HttpResponse.json(true);
    }),
    http.get("/api/Search/count/:type/:field/:market/:target/:size/:page/:pageSize", () => HttpResponse.json({ count: 1 })),
    http.get("/api/Search/:type/:field/:market/:target/:size/:page/:pageSize", () => HttpResponse.json([member])),
    http.get("/api/Field", () => HttpResponse.json([{ code: "IT", name: "Công nghệ thông tin", industryCode: "CN" }])),
    http.get("/api/Market", () => HttpResponse.json([{ code: "VN", name: "Việt Nam" }])),
    http.get("/api/Industry", () => HttpResponse.json([{ code: "CN", name: "Công nghệ" }])),
    http.get("/api/TargetCustomer", () => HttpResponse.json([{ code: "SME", name: "Doanh nghiệp nhỏ" }])),
    http.get("/api/Event/events/:from/:to/:page/:size", ({ request }) => { forbiddenReads.push(request.url); return HttpResponse.json([]); }),
    http.get("/api/Event/count/:from/:to", ({ request }) => { forbiddenReads.push(request.url); return HttpResponse.json({ count: 0 }); }),
    http.get("/api/Meeting/:month/:year/:code/:type", ({ request }) => { forbiddenReads.push(request.url); return HttpResponse.json([]); }),
    http.get("/api/Notification/:page/:size", ({ request }) => { forbiddenReads.push(request.url); return HttpResponse.json([]); }),
  );
});

test("IT-CLUB-03-X-NOTIF-02: gỡ thành viên khỏi Club không xóa người nhận thông báo trong Search", async () => {
  const { router } = mountMainLayoutRoutes(routes, ["/clubs/CL001/members/enterprise"], user);
  const table = await screen.findByRole("table", {}, { timeout: 5000 });
  const row = await within(table).findByRole("row", { name: /DN001/ }, { timeout: 5000 });
  expect(within(row).getByText(member.memberName)).toBeInTheDocument();
  await userEvent.click(within(row).getByRole("button", { name: "Mở menu hành động" }));
  await userEvent.click(screen.getByRole("button", { name: "Xóa khỏi câu lạc bộ" }));
  await userEvent.click(within(await screen.findByRole("dialog", {}, { timeout: 5000 })).getByRole("button", { name: "Đồng ý" }));
  expect(await within(table).findByText("Không có dữ liệu phù hợp", {}, { timeout: 5000 })).toBeInTheDocument();
  expect(deletedRelations).toEqual(["CL001/DN001"]);
  await act(async () => { await router.navigate("/notifications/create"); });
  await screen.findByRole("heading", { name: "Thêm thông báo mới" }, { timeout: 5000 });
  const recipient = await within(await screen.findByRole("table", {}, { timeout: 5000 })).findByRole("row", { name: /DN001/ }, { timeout: 5000 });
  expect(within(recipient).getByText(member.memberName)).toBeInTheDocument();
  expect(within(recipient).getByText(member.email)).toBeInTheDocument();
  await userEvent.click(within(recipient).getByRole("checkbox"));
  expect(within(recipient).getByRole("checkbox")).toBeChecked();
});

test("IT-CLUB-01-X-ACT-01-CAL-01-NOTIF-01: quyền của cùng phiên không tự mở rộng khi đổi module", async () => {
  const { router } = mountMainLayoutRoutes(routes, ["/clubs"], { ...user, permisions: ["2.1"] });
  expect(await within(await screen.findByRole("table", {}, { timeout: 5000 })).findByText("Câu lạc bộ Công nghệ Việt", {}, { timeout: 5000 })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Hoạt động" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Thông báo" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Lịch" })).not.toBeInTheDocument();
  for (const path of ["/activities", "/calendar", "/notifications"]) {
    await act(async () => { await router.navigate(path); });
    expect(await screen.findByText("Trang không có quyền", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/403");
  }
  expect(forbiddenReads).toEqual([]);
});

test("IT-NOTIF-01-X-CLUB-01: 401 ở Thông báo cũng khóa Club trong cùng AuthProvider", async () => {
  server.use(http.get("/api/Notification/:page/:size", () => new HttpResponse(null, { status: 401 })));
  const { router } = mountMainLayoutRoutes(routes, ["/notifications"], user);
  expect(await screen.findByText("Trang đăng nhập", {}, { timeout: 5000 })).toBeInTheDocument();
  expect(localStorage.getItem("currentUser")).toBeNull();
  await act(async () => { await router.navigate("/clubs"); });
  await waitFor(() => expect(router.state.location.pathname).toBe("/login"), { timeout: 5000 });
  expect(clubReads).toBe(0);
});
