import { http, HttpResponse } from "msw";
import { screen } from "@testing-library/react";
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
  test("hiển thị dữ liệu liên hệ mặc định ở FE mà không gọi API /api/Contact", async () => {
    const contactApiSpy = jest.fn();
    server.use(
      http.get("/api/Contact", () => {
        contactApiSpy();
        return HttpResponse.json({});
      }),
    );

    setupContactApp("/settings/contact");

    expect(
      await screen.findByRole("heading", { name: "Liên hệ" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Tổng đài")).toHaveTextContent(
      "(+84) 283 932 0999",
    );
    expect(screen.getByLabelText("Website")).toHaveTextContent(
      "www.hca.org.vn",
    );
    expect(screen.getByLabelText("Fanpage")).toHaveTextContent(
      "https://www.facebook.com/HCAVietNam",
    );
    expect(screen.getByLabelText("Email")).toHaveTextContent("hca@hca.org.vn");
    expect(screen.getByLabelText("Địa chỉ")).toHaveTextContent(
      "224 Điện Biên Phủ, Phường Võ Thị Sáu, Quận 3, Thành phố Hồ Chí Minh",
    );
    expect(screen.getByLabelText("Vĩ độ, kinh độ")).toHaveTextContent(
      "10.782095897064256, 106.68896174907589",
    );
    expect(contactApiSpy).not.toHaveBeenCalled();
  });

  test("bấm nút Chỉnh sửa giữ nguyên trang và hiển thị toast 'Tính năng đang phát triển'", async () => {
    const { router } = setupContactApp("/settings/contact", ["22.1", "22.2"]);

    const editBtn = await screen.findByRole("button", { name: "Chỉnh sửa" });
    userEvent.click(editBtn);

    expect(
      await screen.findByText("Tính năng đang phát triển"),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/settings/contact");
  });

  test("không có quyền 22.2 thì ẩn nút Chỉnh sửa; thiếu quyền 22.1 bị chuyển sang /403", async () => {
    const viewOnly = setupContactApp("/settings/contact", ["22.1"]);
    expect(
      await screen.findByRole("heading", { name: "Liên hệ" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Chỉnh sửa" }),
    ).not.toBeInTheDocument();
    viewOnly.unmount();

    setupContactApp("/settings/contact", []);
    expect(
      await screen.findByText("Không có quyền truy cập"),
    ).toBeInTheDocument();
  });
});
