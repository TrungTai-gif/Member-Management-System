import { http, HttpResponse } from "msw";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { contactRoutes } from "../../../routers/contactRoutes";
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
        {actions.map((action, index) => (
          <button
            key={index}
            type="button"
            onClick={() => action.onClick?.()}
          >
            {action.text ?? "Chỉnh sửa"}
          </button>
        ))}
      </div>
      <Outlet context={{ setActions } satisfies MainContext} />
    </div>
  );
};

const setupContactApp = (
  initialPath = "/settings/contact",
  permisions: string[] = ["22.1", "22.2"],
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
          ...contactRoutes,
          { path: "403", element: <div>Không có quyền truy cập</div> },
        ],
      },
    ],
    [initialPath],
  );
};

describe("Contact Integration (IT-CONTACT-01)", () => {
  test("IT-CONTACT-01: xem Liên hệ, mở Chỉnh sửa, báo lỗi khi sai email, sửa đúng và lưu thành công", async () => {
    let putPayload: Record<string, unknown> | null = null;
    const putSpy = jest.fn();
    server.use(
      http.put("/api/Contact", async ({ request }) => {
        putSpy();
        putPayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(putPayload);
      }),
    );

    const { router } = setupContactApp("/settings/contact");

    const editBtn = await screen.findByRole("button", { name: "Chỉnh sửa" });
    await userEvent.click(editBtn);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/settings/contact/edit");
    });

    const emailInput = await screen.findByDisplayValue(/@/);
    await userEvent.clear(emailInput);
    await userEvent.type(emailInput, "email-khong-hop-le");
    await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));

    expect(putSpy).not.toHaveBeenCalled();

    await userEvent.clear(emailInput);
    await userEvent.type(emailInput, "lienhe-moi@hca.org.vn");
    await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledTimes(1);
    });
    expect(putPayload).toMatchObject({ email: "lienhe-moi@hca.org.vn" });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/settings/contact");
    });
  });

  test("IT-CONTACT-01 (negative): API PUT /api/Contact trả 500 giữ nguyên trang sửa và báo lỗi", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      server.use(
        http.put("/api/Contact", () => new HttpResponse(null, { status: 500 })),
      );

      const { router } = setupContactApp("/settings/contact/edit");
      await screen.findByDisplayValue(/@/);
      await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));

      expect(
        await screen.findByText(/Không thể cập nhật thông tin liên hệ|thất bại/i),
      ).toBeVisible();
      expect(router.state.location.pathname).toBe("/settings/contact/edit");
    } finally {
      errorSpy.mockRestore();
    }
  });

  test("IT-CONTACT-01 (permission): user chỉ có quyền 22.1 không thấy nút Chỉnh sửa", async () => {
    setupContactApp("/settings/contact", ["22.1"]);

    await screen.findByRole("heading", { name: /Thông tin liên hệ|Liên hệ/i });
    expect(
      screen.queryByRole("button", { name: "Chỉnh sửa" }),
    ).not.toBeInTheDocument();
  });

  test("IT-CONTACT-01 (validation): kiểm tra bắt buộc và định dạng các trường hotline, website, fanpage, email, coordinates rỗng vẫn hợp lệ", async () => {
    const putSpy = jest.fn();
    server.use(
      http.put("/api/Contact", async ({ request }) => {
        putSpy();
        return HttpResponse.json(await request.json());
      }),
    );

    setupContactApp("/settings/contact/edit");
    await screen.findByDisplayValue(/@/);
    const hotline = screen.getByLabelText("Tổng đài");
    const website = screen.getByLabelText("Website");
    const fanpage = screen.getByLabelText("Fanpage");
    const address = screen.getByLabelText("Địa chỉ");
    const coords = screen.getByLabelText("Vĩ độ, kinh độ");

    await userEvent.clear(hotline);
    await userEvent.clear(website);
    await userEvent.type(website, "khong-phai-url");
    await userEvent.clear(fanpage);
    await userEvent.type(fanpage, "not-a-link");
    await userEvent.clear(address);
    await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));

    expect(putSpy).not.toHaveBeenCalled();

    await userEvent.type(hotline, "02839320999");
    await userEvent.clear(website);
    await userEvent.type(website, "https://hca.org.vn");
    await userEvent.clear(fanpage);
    await userEvent.type(fanpage, "https://facebook.com/HCAVietNam");
    await userEvent.type(address, "224 Điện Biên Phủ");
    await userEvent.clear(coords);
    await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledTimes(1);
    });
  });

  test("IT-CONTACT-01 (Enter key navigation): Enter tại ô sai giữ focus và báo lỗi; ô đúng chuyển focus xuống ô kế tiếp", async () => {
    setupContactApp("/settings/contact/edit");
    await screen.findByDisplayValue(/@/);
    const hotline = screen.getByLabelText("Tổng đài");
    const website = screen.getByLabelText("Website");

    await userEvent.clear(hotline);
    await userEvent.keyboard("{Enter}");
    expect(hotline).toHaveFocus();

    await userEvent.type(hotline, "02839320999{Enter}");
    expect(website).toHaveFocus();
  });

  test("IT-CONTACT-01 (cancel): nhấn Hủy quay về /settings/contact, không gọi PUT và giữ nguyên dữ liệu cũ", async () => {
    const putSpy = jest.fn();
    server.use(
      http.put("/api/Contact", () => {
        putSpy();
        return HttpResponse.json({});
      }),
    );

    const { router } = setupContactApp("/settings/contact");
    await userEvent.click(
      await screen.findByRole("button", { name: "Chỉnh sửa" }),
    );
    const emailInput = await screen.findByDisplayValue(/@/);
    await userEvent.clear(emailInput);
    await userEvent.type(emailInput, "tam-thoi@hca.org.vn");

    await userEvent.click(screen.getByRole("button", { name: "Hủy" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/settings/contact");
    });
    expect(putSpy).not.toHaveBeenCalled();
  });

  test("IT-CONTACT-01 (GET error & RBAC routes): GET /api/Contact trả 500 báo lỗi; thiếu quyền 22.2 vào /edit bị đẩy /403", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      server.use(
        http.get("/api/Contact", () => new HttpResponse(null, { status: 500 })),
      );

      const view1 = setupContactApp("/settings/contact/edit");
      expect(
        await screen.findByText("Không thể tải thông tin liên hệ."),
      ).toBeVisible();
      view1.unmount();

      const view2 = setupContactApp("/settings/contact/edit", ["22.1"]);
      expect(await screen.findByText("Không có quyền truy cập")).toBeVisible();
      view2.unmount();

      setupContactApp("/settings/contact", []);
      expect(await screen.findByText("Không có quyền truy cập")).toBeVisible();
    } finally {
      errorSpy.mockRestore();
    }
  });

  test("IT-CONTACT-01 (BUG-FE #9: nhãn Vĩ độ, kinh độ khớp validator): nhập tọa độ VN theo đúng nhãn (10.782095, 106.688961) phải hợp lệ", async () => {
    const putSpy = jest.fn();
    server.use(
      http.put("/api/Contact", async ({ request }) => {
        putSpy();
        return HttpResponse.json(await request.json());
      }),
    );

    setupContactApp("/settings/contact/edit");
    await screen.findByDisplayValue(/@/);
    const coords = screen.getByLabelText("Vĩ độ, kinh độ");
    await userEvent.clear(coords);
    await userEvent.type(coords, "10.782095, 106.688961");
    await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledTimes(1);
    });
  });

  test("IT-CONTACT-01 (BUG-FE #10: ContactEdit lock & trim): đang PUT phải khóa input và payload gửi lên phải đã trim khoảng trắng", async () => {
    let resolvePut!: () => void;
    let capturedPayload: Record<string, unknown> | null = null;

    server.use(
      http.put("/api/Contact", async ({ request }) => {
        capturedPayload = (await request.json()) as Record<string, unknown>;
        return new Promise((resolve) => {
          resolvePut = () => resolve(HttpResponse.json(capturedPayload));
        });
      }),
    );

    setupContactApp("/settings/contact/edit");
    const emailInput = await screen.findByDisplayValue(/@/);
    await userEvent.clear(emailInput);
    await userEvent.type(emailInput, "  lienhe@hca.org.vn  ");
    await userEvent.click(screen.getByRole("button", { name: "Cập nhật" }));

    await waitFor(() => {
      expect(capturedPayload).not.toBeNull();
    });

    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "aria-readonly",
      "true",
    );
    expect(capturedPayload).toMatchObject({ email: "lienhe@hca.org.vn" });

    resolvePut();
  });

  test("IT-CONTACT-01 (BUG-FE-13): khi mở trực tiếp /edit lúc GET đang tải, input readOnly và nút Cập nhật bị disable", async () => {
    let resolveGet!: () => void;
    server.use(
      http.get(
        "/api/Contact",
        () =>
          new Promise((resolve) => {
            resolveGet = () =>
              resolve(
                HttpResponse.json({
                  hotline: "02839320999",
                  website: "https://hca.org.vn",
                  fanpage: "https://facebook.com/HCAVietNam",
                  email: "hca@hca.org.vn",
                  address: "224 Điện Biên Phủ",
                  coordinates: "10.782095, 106.688961",
                }),
              );
          }),
      ),
    );

    setupContactApp("/settings/contact/edit");
    const submitBtn = await screen.findByRole("button", { name: "Cập nhật" });
    expect(submitBtn).toBeDisabled();
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "aria-readonly",
      "true",
    );

    resolveGet();
    await waitFor(() => {
      expect(submitBtn).not.toBeDisabled();
    });
    expect(screen.getByDisplayValue("hca@hca.org.vn")).toBeVisible();
  });

  test("IT-CONTACT-01 (BUG-FE-14): bấm Hủy khi vào từ state rỗng vẫn giữ dữ liệu initialLoaded trên trang xem", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      let getCount = 0;
      server.use(
        http.get("/api/Contact", () => {
          getCount += 1;
          if (getCount === 1) {
            return HttpResponse.json({
              hotline: "19006363",
              website: "https://hca.org.vn",
              fanpage: "https://facebook.com/HCAVietNam",
              email: "loaded@hca.org.vn",
              address: "224 Điện Biên Phủ",
              coordinates: "10.782095, 106.688961",
            });
          }
          return new HttpResponse(null, { status: 500 });
        }),
      );

      seedAuthenticatedUser({
        fullName: "Hoàng Huy",
        username: "hoanghuy",
        permisions: ["22.1", "22.2"],
      });
      server.use(
        http.get("/api/Authenticate/verify", () =>
          HttpResponse.json({
            valid: true,
            fullName: "Hoàng Huy",
            username: "hoanghuy",
            permisions: ["22.1", "22.2"],
          }),
        ),
      );

      mountIntegrationRoutes(
        [
          {
            path: "/",
            element: <TestLayout />,
            children: [...contactRoutes],
          },
        ],
        [
          {
            pathname: "/settings/contact/edit",
            state: {
              contactInfo: {
                hotline: "",
                website: "",
                fanpage: "",
                email: "",
                address: "",
                coordinates: "",
              },
            },
          } as unknown as string,
        ],
      );

      expect(await screen.findByDisplayValue("19006363")).toBeVisible();
      await userEvent.click(screen.getByRole("button", { name: "Hủy" }));

      expect(await screen.findByText("19006363")).toBeVisible();
    } finally {
      errorSpy.mockRestore();
    }
  });

  test("IT-CONTACT-01 (BUG-FE-17): breadcrumb 'Cài đặt' trên contactRoutes trỏ tới route hợp lệ /settings/categories", () => {
    contactRoutes.forEach((route) => {
      const breadcrumbs = (
        route.handle as { breadcrumbs?: Array<{ label: string; to?: string }> }
      )?.breadcrumbs;
      const settingsCrumb = breadcrumbs?.find((b) => b.label === "Cài đặt");
      expect(settingsCrumb?.to).toBe("/settings/categories");
    });
  });
});
