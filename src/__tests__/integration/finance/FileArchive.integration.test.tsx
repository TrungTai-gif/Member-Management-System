import { http, HttpResponse } from "msw";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Outlet } from "react-router-dom";
import { useState } from "react";
import Home from "../../../pages/Home/Home";
import type {
  MainContext,
  PageAction,
} from "../../../layouts/MainScreen/MainScreen";
import { server } from "../../../mocks/server";
import {
  mountIntegrationRoutes,
  seedAuthenticatedUser,
  setupMswServer,
} from "../../../utils/testIntegration";

setupMswServer();

const TestLayout = () => {
  const [actions, setActions] = useState<PageAction[]>([]);
  return (
    <div>
      <div>
        {actions.map((action, index) =>
          action.type === "upload" ? (
            <label key={index}>
              {action.text ?? "Tải file lên"}
              <input
                type="file"
                aria-label={action.text ?? "Tải file lên"}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) action.onFileSelect?.(file);
                }}
              />
            </label>
          ) : null,
        )}
      </div>
      <Outlet context={{ setActions } satisfies MainContext} />
    </div>
  );
};

const setupHomeApp = (permisions: string[] = ["1.1", "1.2", "1.3", "1.5"]) => {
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
        children: [{ index: true, element: <Home /> }],
      },
    ],
    ["/"],
  );
};

describe("FileArchive Integration (IT-HOME-01)", () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    URL.createObjectURL = jest.fn(() => "blob:mock-url");
    URL.revokeObjectURL = jest.fn();
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  test("IT-HOME-01: tải danh sách, upload file mới, tải xuống Blob và xóa tài liệu", async () => {
    let docs = [
      {
        fileName: "DieuLeHCA",
        filePath: "/app/Documents/DieuLeHCA.pdf",
        fileUpload: null,
        fileExtension: ".pdf",
      },
    ];
    let postCalled = false;

    server.use(
      http.get("/api/Document", () => HttpResponse.json(docs)),
      http.post("/api/Document", () => {
        postCalled = true;
        docs = [
          {
            fileName: "tai-lieu-test",
            filePath: "/app/Documents/tai-lieu-test.pdf",
            fileUpload: null,
            fileExtension: ".pdf",
          },
          ...docs,
        ];
        return new HttpResponse("Uploaded", { status: 200 });
      }),
      http.get("/api/Document/download", () =>
        new HttpResponse(new Blob(["hello hca"]), {
          status: 200,
          headers: { "Content-Type": "application/pdf" },
        }),
      ),
      http.delete("/api/Document", ({ request }) => {
        const name = new URL(request.url).searchParams.get("fileName") ?? "";
        docs = docs.filter((d) => `${d.fileName}${d.fileExtension}` !== name);
        return new HttpResponse("true", { status: 200 });
      }),
    );

    setupHomeApp();

    expect(
      await screen.findByRole("heading", { name: "Tài liệu lưu trữ" }),
    ).toBeVisible();

    const fileInput = await screen.findByLabelText("Thêm file mới");
    const uploadedFile = new File(["hello hca"], "tai-lieu-test.pdf", {
      type: "application/pdf",
    });

    await userEvent.upload(fileInput, uploadedFile);

    expect(await screen.findByText("Đã thêm tài liệu.")).toBeVisible();
    expect(postCalled).toBe(true);
    const table = await screen.findByRole("table");
    expect(await within(table).findByText("tai-lieu-test")).toBeVisible();

    await userEvent.click(
      within(table).getByRole("button", { name: "Tải tai-lieu-test" }),
    );
    await waitFor(() => {
      expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    });

    await userEvent.click(
      within(table).getByRole("button", { name: "Xóa tai-lieu-test" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));

    expect(await screen.findByText("Đã xóa tài liệu.")).toBeVisible();
    await waitFor(() => {
      expect(within(table).queryByText("tai-lieu-test")).not.toBeInTheDocument();
    });
  });

  test("IT-HOME-01 (negative): BE trả HTTP 200 nhưng nội dung khác 'Uploaded' phải báo lỗi", async () => {
    setupHomeApp();
    await screen.findByRole("heading", { name: "Tài liệu lưu trữ" });

    server.use(
      http.post(
        "/api/Document",
        () => new HttpResponse("File vượt quá dung lượng", { status: 200 }),
      ),
    );

    const fileInput = await screen.findByLabelText("Thêm file mới");
    const badFile = new File(["x"], "qua-nang.pdf", {
      type: "application/pdf",
    });
    await userEvent.upload(fileInput, badFile);

    expect(await screen.findByText("File vượt quá dung lượng")).toBeVisible();
    expect(screen.queryByText("Đã thêm tài liệu.")).not.toBeInTheDocument();
  });

  test("IT-HOME-01 (negative): API GET /api/Document trả 500 hiện toast lỗi", async () => {
    server.use(
      http.get("/api/Document", () => new HttpResponse(null, { status: 500 })),
    );
    setupHomeApp();

    expect(
      await screen.findByText(/Lấy danh sách tài liệu thất bại/i),
    ).toBeVisible();
  });

  test("IT-HOME-01 (permission): user chỉ có quyền 1.1 không thấy nút thêm, tải, xóa", async () => {
    setupHomeApp(["1.1"]);

    await screen.findByRole("heading", { name: "Tài liệu lưu trữ" });
    await waitFor(() => {
      expect(screen.queryByLabelText("Thêm file mới")).not.toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: /^Tải / }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Xóa / }),
    ).not.toBeInTheDocument();
  });

  test("IT-HOME-01 (filter & search): lọc theo định dạng kết hợp tìm kiếm từ khóa và nhấn Enter", async () => {
    server.use(
      http.get("/api/Document", () =>
        HttpResponse.json([
          {
            fileName: "BaoCaoTaiChinh2025",
            filePath: "/app/Documents/BaoCaoTaiChinh2025.xlsx",
            fileUpload: null,
            fileExtension: ".xlsx",
          },
          {
            fileName: "DieuLeHCA",
            filePath: "/app/Documents/DieuLeHCA.pdf",
            fileUpload: null,
            fileExtension: ".pdf",
          },
          {
            fileName: "BaoCaoHoiVien",
            filePath: "/app/Documents/BaoCaoHoiVien.pdf",
            fileUpload: null,
            fileExtension: ".pdf",
          },
        ]),
      ),
    );

    setupHomeApp();
    const table = await screen.findByRole("table");
    expect(await within(table).findByText("BaoCaoTaiChinh2025")).toBeVisible();
    expect(within(table).getByText("DieuLeHCA")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: /Định dạng/i }));
    await userEvent.click(screen.getByRole("option", { name: ".pdf" }));

    await waitFor(() => {
      expect(
        within(table).queryByText("BaoCaoTaiChinh2025"),
      ).not.toBeInTheDocument();
    });
    expect(within(table).getByText("DieuLeHCA")).toBeVisible();
    expect(within(table).getByText("BaoCaoHoiVien")).toBeVisible();

    const searchInput = screen.getByPlaceholderText("Từ khóa");
    await userEvent.type(searchInput, "BaoCao{Enter}");

    await waitFor(() => {
      expect(within(table).queryByText("DieuLeHCA")).not.toBeInTheDocument();
    });
    expect(within(table).getByText("BaoCaoHoiVien")).toBeVisible();
  });

  test("IT-HOME-01 (negative): upload thất bại do HTTP 500 hiện toast lỗi", async () => {
    server.use(
      http.get("/api/Document", () => HttpResponse.json([])),
      http.post("/api/Document", () => new HttpResponse(null, { status: 500 })),
    );
    setupHomeApp();
    await screen.findByRole("heading", { name: "Tài liệu lưu trữ" });

    const fileInput = await screen.findByLabelText("Thêm file mới");
    const file = new File(["abc"], "loi-server.pdf", {
      type: "application/pdf",
    });
    await userEvent.upload(fileInput, file);

    expect(await screen.findByText(/Thêm tài liệu thất bại/i)).toBeVisible();
    expect(screen.queryByText("Đã thêm tài liệu.")).not.toBeInTheDocument();
  });

  test("IT-HOME-01 (edge): upload file không có phần mở rộng vẫn gọi POST /api/Document thành công", async () => {
    let postCalled = false;

    server.use(
      http.get("/api/Document", () => HttpResponse.json([])),
      http.post("/api/Document", () => {
        postCalled = true;
        return new HttpResponse("Uploaded", { status: 200 });
      }),
    );

    setupHomeApp();
    await screen.findByRole("heading", { name: "Tài liệu lưu trữ" });

    const fileInput = await screen.findByLabelText("Thêm file mới");
    const noExtFile = new File(["readme"], "README", { type: "text/plain" });
    await userEvent.upload(fileInput, noExtFile);

    expect(await screen.findByText("Đã thêm tài liệu.")).toBeVisible();
    expect(postCalled).toBe(true);
  });

  test("IT-HOME-01 (negative): tải xuống file lỗi 404/500 hiện toast lỗi và không tạo Blob URL", async () => {
    server.use(
      http.get("/api/Document", () =>
        HttpResponse.json([
          {
            fileName: "MatFile",
            filePath: "/app/Documents/MatFile.pdf",
            fileUpload: null,
            fileExtension: ".pdf",
          },
        ]),
      ),
      http.get("/api/Document/download", () =>
        new HttpResponse(null, { status: 404 }),
      ),
    );

    setupHomeApp();
    const table = await screen.findByRole("table");
    await userEvent.click(
      await within(table).findByRole("button", { name: "Tải MatFile" }),
    );

    expect(
      await screen.findByText(/Tải tài liệu thất bại \(404\)/i),
    ).toBeVisible();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  test("IT-HOME-01 (delete cancel & error): hủy xác nhận không gọi DELETE và lỗi 500 giữ nguyên tài liệu", async () => {
    let deleteCalls = 0;
    server.use(
      http.get("/api/Document", () =>
        HttpResponse.json([
          {
            fileName: "TaiLieuQuanTrong",
            filePath: "/app/Documents/TaiLieuQuanTrong.pdf",
            fileUpload: null,
            fileExtension: ".pdf",
          },
        ]),
      ),
      http.delete("/api/Document", () => {
        deleteCalls += 1;
        return new HttpResponse(null, { status: 500 });
      }),
    );

    setupHomeApp();
    const table = await screen.findByRole("table");
    const deleteBtn = await within(table).findByRole("button", {
      name: "Xóa TaiLieuQuanTrong",
    });

    await userEvent.click(deleteBtn);
    await userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(deleteCalls).toBe(0);
    expect(within(table).getByText("TaiLieuQuanTrong")).toBeVisible();

    await userEvent.click(deleteBtn);
    await userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));

    expect(await screen.findByText(/Xóa tài liệu thất bại/i)).toBeVisible();
    expect(deleteCalls).toBe(1);
    expect(within(table).getByText("TaiLieuQuanTrong")).toBeVisible();
  });

  test("IT-HOME-01 (RBAC granular): tách lẻ quyền 1.2 (chỉ tải), 1.3 (chỉ xóa), 1.5 (chỉ thêm)", async () => {
    server.use(
      http.get("/api/Document", () =>
        HttpResponse.json([
          {
            fileName: "DieuLeHCA",
            filePath: "/app/Documents/DieuLeHCA.pdf",
            fileUpload: null,
            fileExtension: ".pdf",
          },
        ]),
      ),
    );

    const view1 = setupHomeApp(["1.1", "1.2"]);
    const table1 = await screen.findByRole("table");
    expect(
      await within(table1).findByRole("button", { name: "Tải DieuLeHCA" }),
    ).toBeVisible();
    expect(
      within(table1).queryByRole("button", { name: "Xóa DieuLeHCA" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Thêm file mới")).not.toBeInTheDocument();
    view1.unmount();

    const view2 = setupHomeApp(["1.1", "1.3"]);
    const table2 = await screen.findByRole("table");
    expect(
      await within(table2).findByRole("button", { name: "Xóa DieuLeHCA" }),
    ).toBeVisible();
    expect(
      within(table2).queryByRole("button", { name: "Tải DieuLeHCA" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Thêm file mới")).not.toBeInTheDocument();
    view2.unmount();

    setupHomeApp(["1.1", "1.5"]);
    expect(await screen.findByLabelText("Thêm file mới")).toBeInTheDocument();
    const table3 = await screen.findByRole("table");
    await within(table3).findByText("DieuLeHCA");
    expect(
      within(table3).queryByRole("button", { name: "Tải DieuLeHCA" }),
    ).not.toBeInTheDocument();
    expect(
      within(table3).queryByRole("button", { name: "Xóa DieuLeHCA" }),
    ).not.toBeInTheDocument();
  });

  test("IT-HOME-01 (BUG-FE-21): file từ BE có fileExtension null không bị ghép thành 'READMEnull' khi xóa", async () => {
    let deletedFileName = "";
    server.use(
      http.get("/api/Document", () =>
        HttpResponse.json([
          {
            fileName: "README",
            filePath: "/app/Documents/README",
            fileUpload: null,
            fileExtension: null,
          },
        ]),
      ),
      http.delete("/api/Document", ({ request }) => {
        deletedFileName =
          new URL(request.url).searchParams.get("fileName") ?? "";
        return new HttpResponse("true", { status: 200 });
      }),
    );

    setupHomeApp();
    const table = await screen.findByRole("table");
    await userEvent.click(
      await within(table).findByRole("button", { name: "Xóa README" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));

    await waitFor(() => {
      expect(deletedFileName).toBe("README");
    });
  });
});
