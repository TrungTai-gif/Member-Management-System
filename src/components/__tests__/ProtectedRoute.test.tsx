import React from "react";
import { render, screen } from "@testing-library/react";
import ProtectedRoute from "../Guard/ProtectedRoute";

const mockUseAuth = jest.fn();
const mockHasPermission = jest.fn();
const mockHasAnyPermission = jest.fn();
const mockHasAllPermissions = jest.fn();

jest.mock("../../context/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock("../../hooks/usePermission", () => ({
  usePermission: () => ({
    hasPermission: mockHasPermission,
    hasAnyPermission: mockHasAnyPermission,
    hasAllPermissions: mockHasAllPermissions,
  }),
}));

jest.mock("react-router-dom", () => ({
  Navigate: ({ to }: { to: string }) => <div data-testid="navigate">{to}</div>,
}));

describe("ProtectedRoute", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({ isAuthenticated: true, isLoading: false });
  });

  // Chặn khi thiếu 2.1 dù có quyền nhánh trong allPermisions.
  test("redirects to /403 when missing 2.1 in allPermisions", () => {
    const granted = new Set(["2.4", "2.5"]);
    mockHasAllPermissions.mockImplementation((ids: string[]) =>
      ids.every((id) => granted.has(id)),
    );

    render(
      <ProtectedRoute allPermisions={["2.1", "2.4"]}>
        <div>Allowed</div>
      </ProtectedRoute>,
    );

    expect(mockHasAllPermissions).toHaveBeenCalledWith(["2.1", "2.4"]);
    expect(screen.getByTestId("navigate")).toHaveTextContent("/403");
    expect(screen.queryByText("Allowed")).not.toBeInTheDocument();
  });

  // Cho phép truy cập khi có đủ 2.1 và quyền nhánh tương ứng.
  test("renders children when allPermisions are satisfied", () => {
    const granted = new Set(["2.1", "2.4"]);
    mockHasAllPermissions.mockImplementation((ids: string[]) =>
      ids.every((id) => granted.has(id)),
    );

    render(
      <ProtectedRoute allPermisions={["2.1", "2.4"]}>
        <div>Allowed</div>
      </ProtectedRoute>,
    );

    expect(screen.getByText("Allowed")).toBeInTheDocument();
  });
});

