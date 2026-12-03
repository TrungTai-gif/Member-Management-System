import { http, HttpResponse, passthrough } from "msw";
import { shouldPassthrough } from "../mockConfig";
import { initialMockClubs } from "../data/club.mock";
import type { ClubDto } from "../../types/typesClub";
import { mapFormToApiClub } from "../../utils/mapper/mapperClub";

const clubs = new Map<string, ClubDto>(initialMockClubs.map((club) => [club.code, {
  ...mapFormToApiClub(club), members: club.members ?? [], memberCount: club.members?.length ?? 0,
}]));

// Chỉ giả lập hợp đồng Club; không tạo hoặc xóa hồ sơ thành viên của module khác.
export const getMockClubs = (): ClubDto[] => Array.from(clubs.values());

export const clubHandlers = [
  http.get("/api/Club", () => {
    if (shouldPassthrough("club")) return passthrough();
    return HttpResponse.json(getMockClubs());
  }),
  http.get("/api/Club/bycode/:code", ({ params }) => {
    if (shouldPassthrough("club")) return passthrough();
    const club = clubs.get(String(params.code));
    return club ? HttpResponse.json(club) : new HttpResponse(null, { status: 404 });
  }),
  http.post("/api/Club", async ({ request }) => {
    if (shouldPassthrough("club")) return passthrough();
    const body = await request.json() as ClubDto;
    if (!body.code || !body.nameVi) return HttpResponse.json({ message: "Thiếu mã hoặc tên câu lạc bộ." }, { status: 400 });
    if (clubs.has(body.code)) return HttpResponse.json({ message: "Mã câu lạc bộ đã tồn tại." }, { status: 400 });
    const members = Array.from(new Set(body.members ?? []));
    const club = { ...body, members, memberCount: members.length };
    clubs.set(body.code, club);
    return HttpResponse.json(club);
  }),
  http.put("/api/Club/:code", async ({ params, request }) => {
    if (shouldPassthrough("club")) return passthrough();
    const code = String(params.code);
    const existing = clubs.get(code);
    if (!existing) return new HttpResponse(null, { status: 404 });
    const body = await request.json() as ClubDto;
    const members = Array.from(new Set(body.members ?? existing.members ?? []));
    const club = { ...existing, ...body, code, members, memberCount: members.length };
    clubs.set(code, club);
    return HttpResponse.json(club);
  }),
  http.delete("/api/Club/:code", ({ params }) => {
    if (shouldPassthrough("club")) return passthrough();
    return clubs.delete(String(params.code)) ? HttpResponse.json(true) : new HttpResponse(null, { status: 404 });
  }),
  http.get("/api/Club/member/:code/:loginCode", ({ params }) => {
    if (shouldPassthrough("club")) return passthrough();
    const club = clubs.get(String(params.code));
    if (!club) return new HttpResponse(null, { status: 404 });
    const loginCode = String(params.loginCode);
    const members = club.members ?? [];
    if (!members.some((member) => (typeof member === "string" ? member : member.loginCode) === loginCode)) {
      const updated = [...members, loginCode];
      clubs.set(club.code, { ...club, members: updated, memberCount: updated.length });
    }
    return HttpResponse.text(loginCode);
  }),
  http.delete("/api/Club/member/:code/:loginCode", ({ params }) => {
    if (shouldPassthrough("club")) return passthrough();
    const club = clubs.get(String(params.code));
    if (!club) return new HttpResponse(null, { status: 404 });
    const loginCode = String(params.loginCode);
    const members = (club.members ?? []).filter((member) => (typeof member === "string" ? member : member.loginCode) !== loginCode);
    if (members.length === (club.members ?? []).length) return HttpResponse.json(false);
    clubs.set(club.code, { ...club, members, memberCount: members.length });
    return HttpResponse.json(true);
  }),
];
