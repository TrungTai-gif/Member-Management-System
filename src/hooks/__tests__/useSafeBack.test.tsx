import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { useSafeBack } from "../useSafeBack";

const TargetPage = ({ fallback }: { fallback: string }) => {
  const goBack = useSafeBack(fallback);
  return (
    <button type="button" onClick={() => goBack()}>
      Quay lại
    </button>
  );
};

describe("useSafeBack", () => {
  test("lùi về đúng trang và query params trước đó khi có lịch sử điều hướng", async () => {
    const router = createMemoryRouter(
      [
        { path: "/list", element: <div>Trang danh sách</div> },
        { path: "/detail", element: <TargetPage fallback="/fallback" /> },
      ],
      { initialEntries: ["/list?page=2&status=active", "/detail"], initialIndex: 1 },
    );

    render(<RouterProvider router={router} />);
    userEvent.click(screen.getByRole("button", { name: "Quay lại" }));

    expect(await screen.findByText("Trang danh sách")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/list");
    expect(router.state.location.search).toBe("?page=2&status=active");
  });

  test("fallback về đường dẫn mặc định với replace khi mở trực tiếp URL không có lịch sử", async () => {
    const router = createMemoryRouter(
      [
        { path: "/fallback", element: <div>Trang mặc định</div> },
        { path: "/detail", element: <TargetPage fallback="/fallback" /> },
      ],
      { initialEntries: ["/detail"] },
    );

    render(<RouterProvider router={router} />);
    userEvent.click(screen.getByRole("button", { name: "Quay lại" }));

    expect(await screen.findByText("Trang mặc định")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/fallback");
    expect(router.state.historyAction).toBe("REPLACE");
  });
});

