import { http, HttpResponse, passthrough } from "msw";
import type { Level, LevelValues } from "../../types/typesLevel";
import { shouldPassthrough } from "../mockConfig";
import { initialMembershipLevels } from "../data/membershipLevel.mock";

const levels: Level[] = initialMembershipLevels.map((item) => ({ ...item }));

// Thiết lập MSW handlers cho Hạng thành viên (GET danh sách, chi tiết, PUT cập nhật)
export const membershipLevelHandlers = [
  http.get("/api/MembershipLevel", () => {
    if (shouldPassthrough("membershipLevel")) return passthrough();
    return HttpResponse.json(levels.map((item) => ({ ...item })));
  }),

  http.get("/api/MembershipLevel/:id", ({ params }) => {
    if (shouldPassthrough("membershipLevel")) return passthrough();
    const id = String(params.id);
    const level = levels.find((item) => item.id === id);
    if (!level) {
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    }
    return HttpResponse.json({ ...level });
  }),

  http.put("/api/MembershipLevel/:id", async ({ params, request }) => {
    if (shouldPassthrough("membershipLevel")) return passthrough();
    const id = String(params.id);
    const index = levels.findIndex((item) => item.id === id);
    if (index === -1) {
      return new HttpResponse(null, { status: 404, statusText: "Not Found" });
    }
    const body = (await request.json()) as Partial<LevelValues>;
    const current = levels[index];
    const updated: Level = {
      id,
      name:
        typeof body.name === "string" ? body.name.trim() : current.name,
      description:
        typeof body.description === "string"
          ? body.description
          : current.description,
      monthlyFee:
        body.monthlyFee !== undefined
          ? Number(body.monthlyFee)
          : current.monthlyFee,
      minimumContribution:
        body.minimumContribution !== undefined
          ? Number(body.minimumContribution)
          : current.minimumContribution,
    };
    levels[index] = updated;
    return HttpResponse.json({ ...updated });
  }),
];

