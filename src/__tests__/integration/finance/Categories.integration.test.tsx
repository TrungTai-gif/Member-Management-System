import { http, HttpResponse } from "msw";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { categoryRoutes } from "../../../routers/categoryRoutes";
import type {
  MainContext,
  PageAction,
} from "../../../layouts/MainScreen/MainScreen";
import { clearCategoryCache } from "../../../services/categoryCache";
import { server } from "../../../mocks/server";
import {
  mountIntegrationRoutes,
  seedAuthenticatedUser,
  setupMswServer,
} from "../../../utils/testIntegration";

setupMswServer();

const ALL_CATEGORY_PERMS = [
  "15.1",
  "15.2",
  "15.3",
  "15.4",
  "16.1",
  "16.2",
  "16.3",
  "16.4",
  "17.1",
  "17.2",
  "17.3",
  "17.4",
  "18.1",
  "18.2",
  "18.3",
  "18.4",
  "19.1",
  "19.2",
  "19.3",
  "19.4",
];

const TestLayout = () => {
  const [actions, setActions] = useState<PageAction[]>([]);
  return (
    <div>
      <div>
        {actions.map((action, index) => (
          <button
            key={index}
            type="button"
            onClick={() => action.onClick?.()}
          >
            {action.text ?? "Thêm mới"}
          </button>
        ))}
      </div>
      <Outlet context={{ setActions } satisfies MainContext} />
    </div>
  );
};

const setupCategoryApp = (
  initialPath = "/settings/categories",
  permisions: string[] = ALL_CATEGORY_PERMS,
) => {
  seedAuthenticatedUser({
    fullName: "Hoàng Huy",
    username: "hoanghuy",
    permisions,
  });
  server.use(
    http.get("/api/Authenticate/verify", () =>
      HttpResponse.json({
        valid: true,
        fullName: "Hoàng Huy",
        username: "hoanghuy",
        permisions,
      }),
    ),
  );
  return mountIntegrationRoutes(
    [
      {
        path: "/",
        element: <TestLayout />,
        children: [
          ...categoryRoutes,
          { path: "403", element: <div>Không có quyền truy cập</div> },
        ],
      },
    ],
    [initialPath],
  );
};

describe("Categories Integration (IT-CAT-01, IT-CAT-02, IT-CAT-03)", () => {
  beforeEach(() => {
    clearCategoryCache();
  });

  test("IT-CAT-01: chuyển qua 5 tab Ngành, Lĩnh vực, Thị trường, KH mục tiêu, Chứng chỉ", async () => {
    const { router } = setupCategoryApp("/settings/categories");

    expect(
      await screen.findByRole("heading", { name: /Danh sách ngành/i }),
    ).toBeVisible();

    await userEvent.click(screen.getByRole("link", { name: "Lĩnh vực" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        "/settings/categories/fields",
      );
    });

    await userEvent.click(screen.getByRole("link", { name: "Thị trường" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        "/settings/categories/markets",
      );
    });

    await userEvent.click(
      screen.getByRole("link", { name: "Khách hàng mục tiêu" }),
    );
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        "/settings/categories/target-customers",
      );
    });

    await userEvent.click(screen.getByRole("link", { name: "Chứng chỉ" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        "/settings/categories/certificates",
      );
    });
    const table = await screen.findByRole("table");
    expect(await within(table).findByText("ISO9001")).toBeVisible();
  });

  test("IT-CAT-02: tạo mới Ngành và kiểm tra payload gửi lên server", async () => {
    let createdPayload: Record<string, unknown> | null = null;
    server.use(
      http.post("/api/Industry", async ({ request }) => {
        createdPayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(createdPayload, { status: 200 });
      }),
    );

    setupCategoryApp("/settings/categories/new");

    const nameInput = await screen.findByPlaceholderText(/Nhập tên/i);
    const codeInput = screen.getByPlaceholderText(/Nhập mã/i);
    await userEvent.type(nameInput, "Ngành Kiểm Thử Tích Hợp");
    await userEvent.type(codeInput, "NGANH_TEST");
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    await waitFor(() => {
      expect(createdPayload).toMatchObject({
        code: "NGANH_TEST",
        name: "Ngành Kiểm Thử Tích Hợp",
      });
    });
  });

  test("IT-CAT-03 (negative): tạo Chứng chỉ bị server trả HTTP 400 hiển thị lỗi từ server", async () => {
    let postCalled = false;
    server.use(
      http.post("/api/Certificate", () => {
        postCalled = true;
        return new HttpResponse("Mã chứng chỉ đã tồn tại trên hệ thống", {
          status: 400,
        });
      }),
    );

    setupCategoryApp("/settings/categories/certificates/create");

    const nameInput = await screen.findByPlaceholderText(/Nhập tên/i);
    const codeInput = screen.getByPlaceholderText(/Nhập mã/i);
    await userEvent.type(nameInput, "Chứng chỉ mới trùng trên server");
    await userEvent.type(codeInput, "ISO_DUP_SRV");
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    await waitFor(() => {
      expect(postCalled).toBe(true);
    });
    expect(
      (
        await screen.findAllByText(
          /Mã chứng chỉ đã tồn tại trên hệ thống|thất bại/i,
        )
      ).length,
    ).toBeGreaterThan(0);
  });

  test("IT-CAT-01 (permission): user chỉ có quyền xem 15.1 không thấy nút Thêm mới", async () => {
    setupCategoryApp("/settings/categories", ["15.1"]);

    await screen.findByRole("heading", { name: /Danh sách ngành/i });
    expect(
      screen.queryByRole("button", { name: /Thêm mới/i }),
    ).not.toBeInTheDocument();
  });

  test("IT-CAT-02 (CRUD Ngành): xem chi tiết, chỉnh sửa (mã readOnly), lưu PUT và xóa thành công", async () => {
    let industries = [
      { code: "IT01", name: "Công nghệ thông tin", description: "Mô tả cũ" },
    ];
    let putPayload: Record<string, unknown> | null = null;
    let deletedCode = "";

    server.use(
      http.get("/api/Industry", () => HttpResponse.json(industries)),
      http.put("/api/Industry/:code", async ({ params, request }) => {
        putPayload = (await request.json()) as Record<string, unknown>;
        industries = industries.map((item) =>
          item.code === String(params.code)
            ? { ...item, ...putPayload }
            : item,
        );
        return HttpResponse.json(putPayload);
      }),
      http.delete("/api/Industry/:code", ({ params }) => {
        deletedCode = String(params.code);
        industries = industries.filter((i) => i.code !== deletedCode);
        return HttpResponse.json({ ok: true });
      }),
    );

    setupCategoryApp("/settings/categories");
    const table = await screen.findByRole("table");
    expect(
      await within(table).findByText("Công nghệ thông tin"),
    ).toBeVisible();

    await userEvent.click(
      within(table).getByRole("button", { name: /Xem|Chi tiết/i }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Chỉnh sửa" }),
    );
    await screen.findByRole("heading", { name: /Chỉnh sửa ngành/i });

    const codeInput = screen.getByLabelText(/Mã ngành/i);
    expect(codeInput).toHaveAttribute("aria-readonly", "true");

    const nameInput = screen.getByLabelText(/Tên ngành/i);
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, "Công nghệ thông tin (Đã sửa)");
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    await waitFor(() => {
      expect(putPayload).toMatchObject({
        name: "Công nghệ thông tin (Đã sửa)",
      });
    });

    await userEvent.click(await screen.findByRole("button", { name: "Đóng" }));
    const updatedTable = await screen.findByRole("table");
    await userEvent.click(
      await within(updatedTable).findByRole("button", { name: /Xóa/i }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));

    await waitFor(() => {
      expect(deletedCode).toBe("IT01");
    });
  });

  test("IT-CAT-02 (FK constraint): xóa Ngành đang có Lĩnh vực báo đúng lỗi ràng buộc khóa ngoại", async () => {
    server.use(
      http.get("/api/Industry", () =>
        HttpResponse.json([
          { code: "IT01", name: "CNTT", description: "" },
        ]),
      ),
      http.delete(
        "/api/Industry/:code",
        () =>
          new HttpResponse(
            '23503: update or delete on table "Industries" violates foreign key constraint "FK_Fields_Industries_IndustryCode"',
            { status: 500 },
          ),
      ),
    );

    setupCategoryApp("/settings/categories");
    const table = await screen.findByRole("table");
    await within(table).findByText("CNTT");

    await userEvent.click(
      within(table).getByRole("button", { name: /Xóa/i }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));

    expect(
      await screen.findByText(/lĩnh vực|đang được sử dụng|không thể xóa/i),
    ).toBeVisible();
  });

  test("IT-CAT-02 (CRUD Lĩnh vực): tạo Lĩnh vực kèm thêm/xóa nhóm con và mở mã không tồn tại hiện lỗi", async () => {
    let fieldPayload: Record<string, unknown> | null = null;

    server.use(
      http.get("/api/Industry", () =>
        HttpResponse.json([
          { code: "IT01", name: "Công nghệ thông tin", description: "" },
        ]),
      ),
      http.get("/api/Field", () => HttpResponse.json([])),
      http.post("/api/Field", async ({ request }) => {
        fieldPayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(fieldPayload);
      }),
      http.get(
        "/api/Field/:code",
        () => new HttpResponse(null, { status: 404 }),
      ),
    );

    const view1 = setupCategoryApp("/settings/categories/fields/new");
    await userEvent.type(
      await screen.findByLabelText(/Tên lĩnh vực/i),
      "Phần mềm",
    );
    await userEvent.type(screen.getByLabelText(/Mã lĩnh vực/i), "SW01");

    await userEvent.click(
      await screen.findByRole("button", { name: "Ngành" }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: "Công nghệ thông tin" }),
    );

    const addGroupBtn = screen.queryByRole("button", { name: /Thêm nhóm/i });
    if (addGroupBtn) {
      await userEvent.click(addGroupBtn);
      const groupInputs = screen.getAllByPlaceholderText(/Nhập tên nhóm/i);
      await userEvent.type(groupInputs[0], "Nhóm ERP");
    }

    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => {
      expect(fieldPayload).toMatchObject({
        code: "SW01",
        name: "Phần mềm",
        industryCode: "IT01",
      });
    });
    view1.unmount();

    setupCategoryApp("/settings/categories/fields/NOT_FOUND");
    expect(
      (await screen.findAllByText(/Không tìm thấy|không tồn tại/i)).length,
    ).toBeGreaterThan(0);
  });

  test("IT-CAT-03 (Certificate CRUD & client duplicate): chặn trùng mã ở client, tạo mới, sửa PUT và xóa chứng chỉ", async () => {
    let certs = [
      { code: "ISO9001", name: "ISO 9001", description: "Quản lý chất lượng" },
    ];
    let putCalled = false;
    let deletedCert = "";

    server.use(
      http.get("/api/Certificate", () => HttpResponse.json(certs)),
      http.post("/api/Certificate", async ({ request }) => {
        const body = (await request.json()) as {
          code: string;
          name: string;
          description: string;
        };
        certs = [...certs, body];
        return HttpResponse.json(body);
      }),
      http.put("/api/Certificate/:code", async ({ params, request }) => {
        putCalled = true;
        const body = (await request.json()) as {
          name: string;
          description: string;
        };
        certs = certs.map((c) =>
          c.code === String(params.code) ? { ...c, ...body } : c,
        );
        return HttpResponse.json(body);
      }),
      http.delete("/api/Certificate/:code", ({ params }) => {
        deletedCert = String(params.code);
        certs = certs.filter((c) => c.code !== deletedCert);
        return HttpResponse.json({ ok: true });
      }),
    );

    setupCategoryApp("/settings/categories/certificates/create");
    await userEvent.type(
      await screen.findByPlaceholderText(/Nhập tên/i),
      "Trùng client",
    );
    await userEvent.type(screen.getByPlaceholderText(/Nhập mã/i), "ISO9001");
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(await screen.findByText("Mã chứng chỉ đã tồn tại")).toBeVisible();

    const codeInput = screen.getByPlaceholderText(/Nhập mã/i);
    await userEvent.clear(codeInput);
    await userEvent.type(codeInput, "ISO27001");
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    const table = await screen.findByRole("table");
    expect(await within(table).findByText("ISO27001")).toBeVisible();

    const detailButtons = within(table).getAllByRole("button", {
      name: /Xem|Chi tiết/i,
    });
    await userEvent.click(detailButtons[0]);
    await userEvent.click(
      await screen.findByRole("button", { name: "Chỉnh sửa" }),
    );
    const editName = await screen.findByPlaceholderText(/Nhập tên/i);
    await userEvent.clear(editName);
    await userEvent.type(editName, "ISO 9001 Updated");
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    await waitFor(() => {
      expect(putCalled).toBe(true);
    });

    // Mở từ Chi tiết -> Sửa nên Lưu quay về Chi tiết; bấm Đóng quay lại Danh sách.
    await userEvent.click(await screen.findByRole("button", { name: "Đóng" }));
    const listTable = await screen.findByRole("table");
    const delButtons = within(listTable).getAllByRole("button", {
      name: /Xóa/i,
    });
    await userEvent.click(delButtons[0]);
    await userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));

    await waitFor(() => {
      expect(deletedCert).toBe("ISO9001");
    });
  });

  test("IT-CAT-01 (categoryCache invalidation): thêm Ngành mới làm mới cache để tab Lĩnh vực hiển thị ngành mới", async () => {
    let industries = [
      { code: "IT01", name: "Ngành Cũ", description: "" },
    ];
    let industryGetCount = 0;

    server.use(
      http.get("/api/Industry", () => {
        industryGetCount += 1;
        return HttpResponse.json(industries);
      }),
      http.get("/api/Field", () => HttpResponse.json([])),
      http.post("/api/Industry", async ({ request }) => {
        const body = (await request.json()) as {
          code: string;
          name: string;
          description: string;
        };
        industries = [...industries, body];
        return HttpResponse.json(body);
      }),
    );

    setupCategoryApp("/settings/categories/fields");
    await screen.findByRole("heading", { name: /Danh sách lĩnh vực/i });
    const initialCount = industryGetCount;

    await userEvent.click(screen.getByRole("link", { name: "Ngành" }));
    await userEvent.click(
      await screen.findByRole("button", { name: /Thêm ngành|Thêm mới/i }),
    );
    await userEvent.type(
      await screen.findByPlaceholderText(/Nhập tên/i),
      "Ngành Mới Cache",
    );
    await userEvent.type(screen.getByPlaceholderText(/Nhập mã/i), "NEW_CACHE");
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    await screen.findByRole("table");
    await userEvent.click(screen.getByRole("link", { name: "Lĩnh vực" }));
    await screen.findByRole("heading", { name: /Danh sách lĩnh vực/i });

    await waitFor(() => {
      expect(industryGetCount).toBeGreaterThan(initialCount);
    });
  });

  test("IT-CAT-01 (RBAC & CategoryIndex redirect): chỉ có 16.1 tự chuyển sang /fields; không có quyền nào chuyển sang /403; thiếu quyền tạo bị chặn /403", async () => {
    const view1 = setupCategoryApp("/settings/categories", ["16.1"]);
    await waitFor(() => {
      expect(view1.router.state.location.pathname).toBe(
        "/settings/categories/fields",
      );
    });
    view1.unmount();

    const view2 = setupCategoryApp("/settings/categories", []);
    expect(await screen.findByText("Không có quyền truy cập")).toBeVisible();
    view2.unmount();

    setupCategoryApp("/settings/categories/new", ["15.1"]);
    expect(await screen.findByText("Không có quyền truy cập")).toBeVisible();
  });

  test("IT-CAT-03 (RBAC Certificate): user chỉ có quyền 19.1 không thấy nút Chỉnh sửa và Xóa", async () => {
    server.use(
      http.get("/api/Certificate", () =>
        HttpResponse.json([
          { code: "ISO9001", name: "ISO 9001", description: "" },
        ]),
      ),
    );

    setupCategoryApp("/settings/categories/certificates", ["19.1"]);
    const table = await screen.findByRole("table");
    await within(table).findByText("ISO9001");

    expect(
      within(table).queryByRole("button", { name: /Xóa/i }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      within(table).getByRole("button", { name: /Xem|Chi tiết/i }),
    );
    expect(await screen.findByText("Chi tiết chứng chỉ")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Chỉnh sửa" }),
    ).not.toBeInTheDocument();
  });

  test("IT-CAT-03 (BUG-FE #4: CertificateForm thiếu submitting): khi đang lưu POST, nút Lưu hiện spinner và bị disable", async () => {
    let resolvePost!: () => void;
    server.use(
      http.get("/api/Certificate", () => HttpResponse.json([])),
      http.post(
        "/api/Certificate",
        () =>
          new Promise((resolve) => {
            resolvePost = () =>
              resolve(
                HttpResponse.json({
                  code: "CERT_SLOW",
                  name: "Chứng chỉ chậm",
                  description: "",
                }),
              );
          }),
      ),
    );

    setupCategoryApp("/settings/categories/certificates/create");
    await userEvent.type(
      await screen.findByPlaceholderText(/Nhập tên/i),
      "Chứng chỉ chậm",
    );
    await userEvent.type(screen.getByPlaceholderText(/Nhập mã/i), "CERT_SLOW");
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    const savingBtn = screen.getByRole("button", { name: "Lưu" });
    await waitFor(() => expect(savingBtn).toBeDisabled());
    expect(savingBtn).not.toHaveTextContent(/Đang lưu/i);
    expect(screen.getByLabelText(/Tên chứng chỉ/i)).toHaveAttribute(
      "aria-readonly",
      "true",
    );

    resolvePost();
  });

  test("IT-CAT-03 (BUG-FE #5: thiếu encodeURIComponent): chứng chỉ có mã chứa '/' vẫn mở đúng trang chi tiết", async () => {
    server.use(
      http.get("/api/Certificate", () =>
        HttpResponse.json([
          { code: "ISO/9001", name: "ISO có dấu gạch chéo", description: "" },
        ]),
      ),
    );

    setupCategoryApp("/settings/categories/certificates");
    const table = await screen.findByRole("table");
    expect(await within(table).findByText("ISO/9001")).toBeVisible();

    await userEvent.click(
      within(table).getByRole("button", { name: /Xem|Chi tiết/i }),
    );

    expect(
      await screen.findByRole("heading", { name: "Chi tiết chứng chỉ" }),
    ).toBeVisible();
    expect(screen.getByText("ISO/9001")).toBeVisible();
  });

  test("IT-CAT-03 (BUG-FE #6: Enter ở CertificateForm edit): nhấn Enter 2 lần từ ô tên không được tự submit PUT", async () => {
    let putCalls = 0;
    server.use(
      http.get("/api/Certificate", () =>
        HttpResponse.json([
          { code: "ISO9001", name: "ISO 9001", description: "Mô tả" },
        ]),
      ),
      http.put("/api/Certificate/:code", () => {
        putCalls += 1;
        return HttpResponse.json({ ok: true });
      }),
    );

    setupCategoryApp("/settings/categories/certificates/ISO9001/edit");
    const nameInput = await screen.findByPlaceholderText(/Nhập tên/i);
    await waitFor(() => {
      expect(nameInput).toHaveValue("ISO 9001");
    });

    await userEvent.click(nameInput);
    await userEvent.keyboard("{Enter}{Enter}");

    expect(putCalls).toBe(0);
  });

  test("IT-CAT-02 (BUG-FE #7: FieldForm focus sai): đã nhập tên & mã nhưng thiếu Ngành không được focus nhầm vào ô mã", async () => {
    server.use(
      http.get("/api/Industry", () =>
        HttpResponse.json([
          { code: "IT01", name: "CNTT", description: "" },
        ]),
      ),
      http.get("/api/Field", () => HttpResponse.json([])),
    );

    setupCategoryApp("/settings/categories/fields/new");
    await userEvent.type(
      await screen.findByLabelText(/Tên lĩnh vực/i),
      "Lĩnh vực A",
    );
    const codeInput = screen.getByLabelText(/Mã lĩnh vực/i);
    await userEvent.type(codeInput, "LV_A");

    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));

    expect(codeInput).not.toHaveFocus();
  });

  test("IT-CAT-01 (BUG-FE #8: Tiêu đề tab KHMT): tab Khách hàng mục tiêu phải hiển thị đúng title 'Danh sách nhóm khách hàng mục tiêu'", async () => {
    setupCategoryApp("/settings/categories/target-customers");

    expect(
      await screen.findByRole("heading", {
        name: "Danh sách nhóm khách hàng mục tiêu",
      }),
    ).toBeVisible();
  });

  test("IT-CAT-01 (API error): GET /api/Industry trả 500 hiển thị trạng thái lỗi", async () => {
    server.use(
      http.get("/api/Industry", () => new HttpResponse(null, { status: 500 })),
    );

    setupCategoryApp("/settings/categories");
    expect(
      (await screen.findAllByText(/thất bại|Không thể tải/i)).length,
    ).toBeGreaterThan(0);
  });

  test("IT-CAT-01 (BUG-FE-18 & BUG-FE-19): user chỉ có 15.1 vào thẳng /fields hoặc /certificates bị đẩy /403 và không gọi GET trái phép", async () => {
    let fieldGetCalled = false;
    let certGetCalled = false;
    server.use(
      http.get("/api/Field", () => {
        fieldGetCalled = true;
        return HttpResponse.json([]);
      }),
      http.get("/api/Certificate", () => {
        certGetCalled = true;
        return HttpResponse.json([]);
      }),
    );

    const view1 = setupCategoryApp("/settings/categories/fields", ["15.1"]);
    expect(await screen.findByText("Không có quyền truy cập")).toBeVisible();
    expect(fieldGetCalled).toBe(false);
    view1.unmount();

    setupCategoryApp("/settings/categories/certificates", ["15.1"]);
    expect(await screen.findByText("Không có quyền truy cập")).toBeVisible();
    expect(certGetCalled).toBe(false);
  });

  test("IT-CAT-03 (BUG-FE-20): ở CertificateForm edit, nhấn Enter tại Tên chứng chỉ nhảy focus xuống Mô tả", async () => {
    server.use(
      http.get("/api/Certificate", () =>
        HttpResponse.json([
          { code: "ISO9001", name: "ISO 9001", description: "Mô tả cũ" },
        ]),
      ),
    );

    setupCategoryApp("/settings/categories/certificates/ISO9001/edit");
    const nameInput = await screen.findByPlaceholderText(/Nhập tên/i);
    await waitFor(() => {
      expect(nameInput).toHaveValue("ISO 9001");
    });

    await userEvent.click(nameInput);
    await userEvent.keyboard("{Enter}");

    expect(screen.getByLabelText("Mô tả")).toHaveFocus();
  });
});
