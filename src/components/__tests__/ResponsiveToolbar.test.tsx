import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../ResponsiveToolbar/ResponsiveToolbar";

describe("ResponsiveToolbar", () => {
  test("hiển thị nút Bộ lọc với số lượng lọc đang chọn và mở/đóng panel khi bấm", () => {
    const onRemoveStatus = jest.fn();
    const onClearFilters = jest.fn();
    const chips: ActiveFilterChip[] = [
      {
        key: "status",
        label: "Trạng thái",
        valueLabel: "Đang hoạt động",
        onRemove: onRemoveStatus,
      },
      {
        key: "city",
        label: "Địa chỉ",
        valueLabel: "TP.HCM",
        onRemove: jest.fn(),
      },
    ];

    render(
      <ResponsiveToolbar
        tabletLayout="grid-2"
        filters={<div>Bộ lọc nội dung</div>}
        search={<input placeholder="Từ khóa" />}
        activeFilters={chips}
        onClearFilters={onClearFilters}
      />,
    );

    const toggle = screen.getByRole("button", { name: /Bộ lọc/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("2");

    // Khi đóng, hiển thị chip bộ lọc đang áp dụng và nút Xóa lọc
    expect(
      screen.getByRole("button", {
        name: "Bỏ lọc Trạng thái: Đang hoạt động",
      }),
    ).toBeInTheDocument();

    userEvent.click(
      screen.getByRole("button", {
        name: "Bỏ lọc Trạng thái: Đang hoạt động",
      }),
    );
    expect(onRemoveStatus).toHaveBeenCalledTimes(1);

    userEvent.click(screen.getByRole("button", { name: "Xóa lọc" }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);

    // Bấm nút Bộ lọc để mở panel
    userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.queryByRole("button", {
        name: "Bỏ lọc Trạng thái: Đang hoạt động",
      }),
    ).not.toBeInTheDocument();

    // Nút Xóa lọc nằm bên trong panel đang mở
    userEvent.click(screen.getByRole("button", { name: "Xóa lọc" }));
    expect(onClearFilters).toHaveBeenCalledTimes(2);

    // Bấm nút Thu gọn bên trong panel để đóng lại
    userEvent.click(screen.getByRole("button", { name: "Thu gọn bộ lọc" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByRole("button", {
        name: "Bỏ lọc Trạng thái: Đang hoạt động",
      }),
    ).toBeInTheDocument();
  });

  test("ẩn nút Bộ lọc khi không có bộ lọc nào", () => {
    render(
      <ResponsiveToolbar
        hasFilters={false}
        search={<input placeholder="Từ khóa" />}
      />,
    );

    expect(
      screen.queryByRole("button", { name: /Bộ lọc/i }),
    ).not.toBeInTheDocument();
  });
});
