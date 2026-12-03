import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import UserProfile from "../UserProfile/UserProfile";

const user = { name: "Nguyễn Văn An", role: "Nhân viên", avatar: "/avatar.png" };

describe("UserProfile", () => {
  test("shows the current identity and names the avatar", () => {
    render(<UserProfile user={user} />);
    expect(screen.getByText(user.name)).toBeVisible();
    expect(screen.getByText(user.role)).toBeVisible();
    expect(screen.getByRole("img", { name: user.name })).toHaveAttribute("src", user.avatar);
  });

  test("updates identity after the signed-in user changes", () => {
    const { rerender } = render(<UserProfile user={user} />);
    rerender(<UserProfile user={{ name: "Trần Bình", role: "Quản trị", avatar: "/new.png" }} />);
    expect(screen.queryByText(user.name)).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Trần Bình" })).toHaveAttribute("src", "/new.png");
    expect(screen.getByText("Quản trị")).toBeVisible();
  });

  test("opens profile once when the name is clicked", () => {
    const openProfile = jest.fn();
    render(<UserProfile user={user} onProfileClick={openProfile} />);
    userEvent.click(screen.getByText(user.name));
    expect(openProfile).toHaveBeenCalledTimes(1);
  });

  test("opens profile when the avatar is clicked", () => {
    const openProfile = jest.fn();
    render(<UserProfile user={user} onProfileClick={openProfile} />);
    userEvent.click(screen.getByRole("img", { name: user.name }));
    expect(openProfile).toHaveBeenCalledTimes(1);
  });

  test("can render without a click handler", () => {
    render(<UserProfile user={user} />);
    userEvent.click(screen.getByText(user.name));
    expect(screen.getByText(user.name)).toBeVisible();
  });

  test.each(["{enter}", " "])("profile action is reachable and operable by keyboard: %s", (key) => {
    const openProfile = jest.fn();
    render(<UserProfile user={user} onProfileClick={openProfile} />);
    userEvent.tab();
    // Thao tác mở hồ sơ phải có thể thực hiện mà không cần chuột.
    expect(document.body).not.toHaveFocus();
    userEvent.keyboard(key);
    expect(openProfile).toHaveBeenCalledTimes(1);
  });

  test("exposes a named action to assistive technology", () => {
    render(<UserProfile user={user} onProfileClick={jest.fn()} />);
    const action = screen.queryByRole("button", { name: new RegExp(user.name) })
      ?? screen.queryByRole("link", { name: new RegExp(user.name) });
    expect(action).toBeVisible();
  });
});
