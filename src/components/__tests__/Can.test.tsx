import { render, screen } from "@testing-library/react";
import Can from "../Guard/Can";

const mockUseAuth = jest.fn();
jest.mock("../../context/AuthContext", () => ({ useAuth: () => mockUseAuth() }));

// Kiểm tra với usePermission thật để tránh tự giả lập lại quy tắc phân quyền.
function grant(permisions: string[]) {
  mockUseAuth.mockReturnValue({ user: { fullName: "Tester", permisions }, isLoading: false });
}

describe("Can", () => {
  beforeEach(() => { grant([]); });

  test("renders children when no permission constraint is requested", () => {
    render(<Can><button>Thao tác công khai</button></Can>);
    expect(screen.getByRole("button", { name: "Thao tác công khai" })).toBeVisible();
  });

  test.each([true, false])("checks a single permission: granted=%s", (allowed) => {
    grant(allowed ? ["9.3"] : ["9.1"]);
    render(<Can permision="9.3" fallback={<p>Không được thêm</p>}><button>Thêm tài trợ</button></Can>);
    expect(Boolean(screen.queryByRole("button", { name: "Thêm tài trợ" }))).toBe(allowed);
    expect(Boolean(screen.queryByText("Không được thêm"))).toBe(!allowed);
  });

  test.each([["3.1"], ["4.1"], ["3.1", "4.1"]])("accepts any matching permission: %j", (...permisions) => {
    grant(permisions);
    render(<Can anyPermisions={["3.1", "4.1"]}><p>Danh sách khách hàng</p></Can>);
    expect(screen.getByText("Danh sách khách hàng")).toBeVisible();
  });

  test("hides content when none of the requested permissions match", () => {
    grant(["9.1"]);
    render(<Can anyPermisions={["3.1", "4.1"]}><p>Danh sách khách hàng</p></Can>);
    expect(screen.queryByText("Danh sách khách hàng")).not.toBeInTheDocument();
  });

  test.each([true, false])("requires every allPermisions entry: complete=%s", (complete) => {
    grant(complete ? ["2.1", "2.4"] : ["2.4"]);
    render(<Can allPermisions={["2.1", "2.4"]}><p>Thành viên câu lạc bộ</p></Can>);
    expect(Boolean(screen.queryByText("Thành viên câu lạc bộ"))).toBe(complete);
  });

  test("revokes displayed actions after the current user's permissions change", () => {
    grant(["9.3"]);
    const content = <Can permision="9.3"><button>Thêm tài trợ</button></Can>;
    const { rerender } = render(content);
    expect(screen.getByRole("button", { name: "Thêm tài trợ" })).toBeVisible();
    grant([]);
    rerender(<Can permision="9.3"><button>Thêm tài trợ</button></Can>);
    expect(screen.queryByRole("button", { name: "Thêm tài trợ" })).not.toBeInTheDocument();
  });

  test("does not grant protected actions to an absent user", () => {
    mockUseAuth.mockReturnValue({ user: null, isLoading: false });
    render(<Can permision="9.3"><button>Thêm tài trợ</button></Can>);
    expect(screen.queryByRole("button", { name: "Thêm tài trợ" })).not.toBeInTheDocument();
  });
});
