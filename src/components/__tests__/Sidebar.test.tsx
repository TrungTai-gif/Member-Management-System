import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import Sidebar from "../Sidebar/Sidebar";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));
const mockUseAuth = jest.fn();
jest.mock("../../context/AuthContext", () => ({ useAuth: () => mockUseAuth() }));

// Giữ usePermission thật; chỉ thay phiên đăng nhập tại ranh giới context.
function grant(permisions: string[]) {
  mockUseAuth.mockReturnValue({ user: { fullName: "Tester", permisions }, isLoading: false });
}
function Location() { return <output aria-label="Đường dẫn">{useLocation().pathname}</output>; }
function showSidebar(path = "/", onClose?: () => void) {
  return render(<MemoryRouter initialEntries={[path]}><Sidebar isOpen onClose={onClose} /><Location /></MemoryRouter>);
}

describe("Sidebar", () => {
  beforeEach(() => { grant([]); });

  test("does not expose modules to an account without permissions", () => {
    showSidebar();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cài đặt" })).not.toBeInTheDocument();
  });

  test("exposes only the permitted main module", () => {
    grant(["9.1"]);
    showSidebar();
    expect(screen.getByRole("link", { name: "Tài trợ" })).toHaveAttribute("href", "/sponsors");
    expect(screen.queryByRole("link", { name: "Câu lạc bộ" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  test.each(["3.1", "4.1", "5.1", "6.1"])("permits Customers & Partners with any supported permission: %s", (permission) => {
    grant([permission]);
    showSidebar();
    expect(screen.getByRole("link", { name: "Khách hàng & Đối tác" })).toBeVisible();
  });

  test("navigates and closes the mobile drawer after selecting a module", () => {
    const close = jest.fn();
    grant(["2.1", "9.1"]);
    showSidebar("/clubs", close);
    userEvent.click(screen.getByRole("link", { name: "Tài trợ" }));
    expect(screen.getByLabelText("Đường dẫn")).toHaveTextContent("/sponsors");
    expect(close).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Tài trợ" })).toHaveAttribute("aria-current", "page");
  });

  test("opens and closes the settings menu with its button", () => {
    grant(["14.1"]);
    showSidebar();
    const settings = screen.getByRole("button", { name: "Cài đặt" });
    expect(settings).toHaveAttribute("aria-expanded", "false");
    userEvent.click(settings);
    expect(settings).toHaveAttribute("aria-expanded", "true");
    userEvent.click(settings);
    expect(settings).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Quản lý người dùng" })).not.toBeInTheDocument();
  });

  test("shows Membership Levels link when granted permission 12.1", () => {
    grant(["12.1"]);
    showSidebar();
    userEvent.click(screen.getByRole("button", { name: "Cài đặt" }));
    expect(screen.getByRole("link", { name: "Hạng thành viên" })).toHaveAttribute(
      "href",
      "/settings/membership-levels",
    );
  });

  test.each(["Hạng thành viên", "Danh mục", "Liên hệ"])("does not leak an unauthorized settings link: %s", (label) => {
    grant(["14.1"]);
    showSidebar();
    userEvent.click(screen.getByRole("button", { name: "Cài đặt" }));
    expect(screen.getByRole("link", { name: "Quản lý người dùng" })).toBeVisible();
    expect(screen.queryByRole("link", { name: label })).not.toBeInTheDocument();
  });

  test.each([
    ["12.1", "Hạng thành viên"],
    ["14.1", "Quản lý người dùng"],
    ["19.1", "Danh mục"],
    ["22.1", "Liên hệ"],
  ])("shows only the settings link permitted by %s", (permission, label) => {
    grant([permission]);
    showSidebar();
    userEvent.click(screen.getByRole("button", { name: "Cài đặt" }));
    expect(screen.getByRole("link", { name: label })).toBeVisible();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  test("opens settings for a direct settings route and marks its current link", () => {
    grant(["22.1"]);
    showSidebar("/settings/contact");
    expect(screen.getByRole("button", { name: "Cài đặt" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Liên hệ" })).toHaveAttribute("aria-current", "page");
  });

  test("close button delegates to its owner without navigating", () => {
    const close = jest.fn();
    showSidebar("/clubs", close);
    userEvent.click(screen.getByRole("button", { name: "Đóng menu" }));
    expect(close).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Đường dẫn")).toHaveTextContent("/clubs");
  });

  test("removes links immediately after permissions are revoked", () => {
    grant(["9.1"]);
    const { rerender } = showSidebar();
    expect(screen.getByRole("link", { name: "Tài trợ" })).toBeVisible();
    grant([]);
    rerender(<MemoryRouter><Sidebar /></MemoryRouter>);
    expect(screen.queryByRole("link", { name: "Tài trợ" })).not.toBeInTheDocument();
  });
});
