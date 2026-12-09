import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  UNSAVED_CANCEL_MESSAGE,
  toFormSnapshot,
  useUnsavedCancel,
} from "../useUnsavedCancel";

const Harness = ({
  isDirty,
  onConfirmCancel,
}: {
  isDirty: boolean;
  onConfirmCancel: () => void;
}) => {
  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty,
    onConfirmCancel,
  });

  return (
    <div>
      <button type="button" onClick={requestCancel}>
        Hủy
      </button>
      {cancelModal}
    </div>
  );
};

describe("useUnsavedCancel", () => {
  test("thoát ngay không mở ConfirmModal khi chưa có thay đổi", async () => {
    const onConfirmCancel = jest.fn();
    render(<Harness isDirty={false} onConfirmCancel={onConfirmCancel} />);

    await userEvent.click(screen.getByRole("button", { name: "Hủy" }));

    expect(onConfirmCancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("mở ConfirmModal khi có thay đổi và giữ lại dữ liệu nếu bấm Hủy trên popup", async () => {
    const onConfirmCancel = jest.fn();
    render(<Harness isDirty={true} onConfirmCancel={onConfirmCancel} />);

    await userEvent.click(screen.getByRole("button", { name: "Hủy" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(UNSAVED_CANCEL_MESSAGE);
    expect(onConfirmCancel).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole("button", { name: "Hủy" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onConfirmCancel).not.toHaveBeenCalled();
  });

  test("gọi onConfirmCancel khi người dùng xác nhận Đồng ý trên popup", async () => {
    const onConfirmCancel = jest.fn();
    render(<Harness isDirty={true} onConfirmCancel={onConfirmCancel} />);

    await userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Đồng ý" }),
    );

    expect(onConfirmCancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("toFormSnapshot phân biệt cả File đính kèm khác nhau", () => {
    const fileA = new File(["a"], "a.png", { lastModified: 100 });
    const fileB = new File(["bb"], "b.png", { lastModified: 200 });

    expect(toFormSnapshot({ file: fileA })).not.toBe(
      toFormSnapshot({ file: fileB }),
    );
    expect(toFormSnapshot({ file: fileA })).toBe(
      toFormSnapshot({ file: fileA }),
    );
  });
});

