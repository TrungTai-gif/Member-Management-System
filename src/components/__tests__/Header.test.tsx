import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Outlet, RouterProvider } from "react-router-dom";
import Header from "../Header/Header";
import type { CurrentUser } from "../../types/auth";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));
const user: CurrentUser = { fullName: "Nguyễn An", roleName: "Nhân viên", avatar: "/avatar.png", permisions: ["1.1"] };

// Router thật cho cả breadcrumb theo handle và thao tác mở hồ sơ.
function showHeader(currentUser?: CurrentUser | null, onToggleSidebar?: () => void) {
  const router = createMemoryRouter([{ path: "/", element: <><Header user={currentUser} onToggleSidebar={onToggleSidebar} /><Outlet /></>, children: [
    { path: "clubs", element: <p>Nội dung Club</p>, handle: { breadcrumbs: [{ label: "Câu lạc bộ" }] } },
    { path: "profile", element: <p>Nội dung hồ sơ</p> },
  ] }], { initialEntries: ["/clubs"] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("Header", () => {
  test("renders the current user and route breadcrumb", () => {
    showHeader(user);
    expect(screen.getByText(user.fullName)).toBeVisible();
    expect(screen.getByText("Nhân viên")).toBeVisible();
    expect(screen.getByText("Câu lạc bộ")).toBeVisible();
    expect(screen.getByRole("img", { name: user.fullName })).toHaveAttribute("src", "/avatar.png");
  });

  test("renders safely while user details are absent", () => {
    showHeader(null);
    expect(screen.getByText("Người dùng")).toBeVisible();
    expect(screen.getByRole("img", { name: "Người dùng" })).toHaveAttribute("src");
  });

  test("delegates sidebar toggling without changing route", () => {
    const toggle = jest.fn();
    const router = showHeader(user, toggle);
    userEvent.click(screen.getByRole("button", { name: "Mở menu điều hướng" }));
    expect(toggle).toHaveBeenCalledTimes(1);
    expect(router.state.location.pathname).toBe("/clubs");
  });

  test("sidebar button supports keyboard activation", () => {
    const toggle = jest.fn();
    showHeader(user, toggle);
    userEvent.tab();
    expect(screen.getByRole("button", { name: "Mở menu điều hướng" })).toHaveFocus();
    userEvent.keyboard("{enter}");
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  test("opens the profile route from the avatar", async () => {
    const router = showHeader(user);
    userEvent.click(screen.getByRole("img", { name: user.fullName }));
    expect(await screen.findByText("Nội dung hồ sơ")).toBeVisible();
    expect(router.state.location.pathname).toBe("/profile");
  });
});
