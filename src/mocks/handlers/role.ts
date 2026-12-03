import { http, HttpResponse, delay } from "msw";
import { initialRoles, RoleBackendDto } from "../data/role.mock";

let roles: RoleBackendDto[] = [...initialRoles];

export const roleHandlers = [
  // 1. Lấy toàn bộ danh sách vai trò: GET /api/Role
  http.get("/api/Role", async () => {
    await delay(100);
    return HttpResponse.json(
      roles.map((r) => ({
        ...r,
        permissionIds: r.permisions || [],
      })),
    );
  }),

  // 2. Lấy chi tiết vai trò theo ID: GET /api/Role/byid/:id (và giữ /:id tương thích)
  http.get("/api/Role/byid/:id", async ({ params }) => {
    await delay(100);
    const id = Number(params.id);
    const found = roles.find((r) => r.id === id);
    if (!found) {
      return new HttpResponse("Không tìm thấy vai trò", { status: 404 });
    }
    return HttpResponse.json({
      ...found,
      permissionIds: found.permisions || [],
    });
  }),

  http.get("/api/Role/:id", async ({ params }) => {
    await delay(100);
    const id = Number(params.id);
    const found = roles.find((r) => r.id === id);
    if (!found) {
      return new HttpResponse("Không tìm thấy vai trò", { status: 404 });
    }
    return HttpResponse.json({
      ...found,
      permissionIds: found.permisions || [],
    });
  }),

  // 3. Tạo mới vai trò: POST /api/Role
  http.post("/api/Role", async ({ request }) => {
    await delay(100);
    const body = (await request.json()) as any;
    const code = body.code?.trim().toUpperCase() || "";
    const name = body.name?.trim() || "";
    const permisions = Array.isArray(body.permisions)
      ? body.permisions
      : Array.isArray(body.permissionIds)
        ? body.permissionIds
        : [];

    if (!code || !name) {
      return new HttpResponse("Mã và tên vai trò không được để trống", {
        status: 400,
      });
    }

    if (roles.some((r) => r.code.toUpperCase() === code)) {
      return new HttpResponse("Mã vai trò đã tồn tại", { status: 400 });
    }

    const nextId = Math.max(0, ...roles.map((r) => r.id)) + 1;
    const newRole: RoleBackendDto = {
      id: nextId,
      code,
      name,
      permisions,
    };
    roles.push(newRole);
    return HttpResponse.json(
      {
        ...newRole,
        permissionIds: permisions,
      },
      { status: 200 },
    );
  }),

  // 4. Cập nhật vai trò: PUT /api/Role/:id
  http.put("/api/Role/:id", async ({ params, request }) => {
    await delay(100);
    const id = Number(params.id);
    const index = roles.findIndex((r) => r.id === id);
    if (index === -1) {
      return new HttpResponse("Không tìm thấy vai trò", { status: 404 });
    }

    const body = (await request.json()) as any;
    const code = body.code?.trim().toUpperCase() || roles[index].code;
    const name = body.name?.trim() || roles[index].name;
    const permisions = Array.isArray(body.permisions)
      ? body.permisions
      : Array.isArray(body.permissionIds)
        ? body.permissionIds
        : roles[index].permisions;

    if (roles.some((r) => r.id !== id && r.code.toUpperCase() === code)) {
      return new HttpResponse("Mã vai trò đã tồn tại ở vai trò khác", {
        status: 400,
      });
    }

    roles[index] = {
      ...roles[index],
      code,
      name,
      permisions,
    };
    return HttpResponse.json(
      {
        ...roles[index],
        permissionIds: permisions,
      },
      { status: 200 },
    );
  }),

  // 5. Xóa vai trò: DELETE /api/Role (hỗ trợ cả query param ?roleId=... và path param /:id)
  http.delete("/api/Role", async ({ request }) => {
    await delay(100);
    const url = new URL(request.url);
    const roleIdParam = url.searchParams.get("roleId");
    if (!roleIdParam) {
      return new HttpResponse("Thiếu tham số roleId", { status: 400 });
    }
    const roleId = Number(roleIdParam);
    const index = roles.findIndex((r) => r.id === roleId);
    if (index === -1) {
      return new HttpResponse("Không tìm thấy vai trò để xóa", { status: 404 });
    }
    roles.splice(index, 1);
    return HttpResponse.json(true, { status: 200 });
  }),

  http.delete("/api/Role/:id", async ({ params }) => {
    await delay(100);
    const roleId = Number(params.id);
    const index = roles.findIndex((r) => r.id === roleId);
    if (index === -1) {
      return new HttpResponse("Không tìm thấy vai trò để xóa", { status: 404 });
    }
    roles.splice(index, 1);
    return HttpResponse.json(true, { status: 200 });
  }),
];
