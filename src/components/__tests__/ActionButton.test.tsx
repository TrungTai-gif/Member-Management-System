import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ActionButton, { type ActionType } from "../ActionButton/ActionButton";

const actions: [ActionType, string][] = [
  ["add", "Thêm mới"], ["upload", "Tải file lên"], ["export", "Xuất file (.csv)"],
  ["delete", "Xóa"], ["edit", "Chỉnh sửa"], ["logout", "Đăng xuất"],
];

// The file input is intentionally hidden and has no accessible label in production.
function fileInput(container: HTMLElement): HTMLInputElement {
  // eslint-disable-next-line testing-library/no-node-access -- Hidden file inputs have no role or label to query.
  const input = container.querySelector('input[type="file"]');
  if (!(input instanceof HTMLInputElement)) throw new Error("Missing upload input");
  return input;
}

afterEach(() => jest.restoreAllMocks());

test.each(actions)("%s exposes its configured default label and decorative icon", (type, label) => {
  render(<ActionButton type={type} className="toolbar-action" />);
  const button = screen.getByRole("button", { name: label });
  expect(button).toHaveAttribute("type", "button");
  expect(button).toHaveClass("action-button", `action-button-${type}`, "toolbar-action");
  expect(within(button).getByAltText("")).toHaveAttribute("src");
});

test.each(actions.filter(([type]) => type !== "upload"))("%s calls its action once and does not submit an enclosing form", (type, label) => {
  const onClick = jest.fn();
  const onSubmit = jest.fn((event) => event.preventDefault());
  render(<form onSubmit={onSubmit}><ActionButton type={type} onClick={onClick} /></form>);
  userEvent.click(screen.getByRole("button", { name: label }));
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(onSubmit).not.toHaveBeenCalled();
});

test.each(["{Enter}", " "])("native keyboard activation with %s invokes the action", (key) => {
  const onClick = jest.fn();
  render(<ActionButton type="add" onClick={onClick} />);
  userEvent.tab();
  expect(screen.getByRole("button", { name: "Thêm mới" })).toHaveFocus();
  userEvent.keyboard(key);
  expect(onClick).toHaveBeenCalledTimes(1);
});

test("custom text and the latest action type and callback replace prior props", () => {
  const before = jest.fn();
  const after = jest.fn();
  const { rerender } = render(<ActionButton type="add" text="Create club" onClick={before} />);
  expect(screen.getByRole("button", { name: "Create club" })).toBeInTheDocument();
  rerender(<ActionButton type="delete" text="Delete club" onClick={after} />);
  const button = screen.getByRole("button", { name: "Delete club" });
  expect(button).toHaveClass("action-button-delete");
  expect(button).not.toHaveClass("action-button-add");
  userEvent.click(button);
  expect(after).toHaveBeenCalledTimes(1);
  expect(before).not.toHaveBeenCalled();
});

test("an optional click callback can be omitted", () => {
  render(<ActionButton type="export" />);
  userEvent.click(screen.getByRole("button", { name: "Xuất file (.csv)" }));
  expect(screen.getByRole("button", { name: "Xuất file (.csv)" })).toBeInTheDocument();
});

test("upload opens the native file input rather than calling the ordinary action callback", () => {
  const onClick = jest.fn();
  const onFileSelect = jest.fn();
  const { container } = render(<ActionButton type="upload" onClick={onClick} onFileSelect={onFileSelect} />);
  const input = fileInput(container);
  const chooseFile = jest.spyOn(input, "click");
  expect(input).toHaveAttribute("hidden");
  userEvent.click(screen.getByRole("button", { name: "Tải file lên" }));
  expect(chooseFile).toHaveBeenCalledTimes(1);
  expect(onClick).not.toHaveBeenCalled();
  expect(onFileSelect).not.toHaveBeenCalled();
});

test.each(["{Enter}", " "])("keyboard %s opens the upload chooser", (key) => {
  const { container } = render(<ActionButton type="upload" />);
  const chooseFile = jest.spyOn(fileInput(container), "click");
  userEvent.tab();
  userEvent.keyboard(key);
  expect(chooseFile).toHaveBeenCalledTimes(1);
});

test("delivers the actual File object, clears the input, and accepts the same file again", () => {
  const onFileSelect = jest.fn();
  const { container } = render(<ActionButton type="upload" onFileSelect={onFileSelect} />);
  const input = fileInput(container);
  const clearValue = jest.spyOn(input, "value", "set");
  const file = new File(["code,name\nCLB0001,HCA"], "clubs.csv", { type: "text/csv" });
  userEvent.upload(input, file);
  expect(onFileSelect).toHaveBeenCalledTimes(1);
  expect(onFileSelect.mock.calls[0][0]).toBe(file);
  expect(clearValue).toHaveBeenLastCalledWith("");
  expect(input.value).toBe("");
  // user-event 13 leaves an own `files` property after upload; assigning value=""
  // cannot clear that synthetic FileList. Dispatch the second native chooser change.
  fireEvent.change(input, { target: { files: [file] } });
  expect(onFileSelect).toHaveBeenCalledTimes(2);
  expect(onFileSelect.mock.calls[1][0]).toBe(file);
  expect(clearValue).toHaveBeenLastCalledWith("");
});

test("cancelling selection emits no file callback", () => {
  const onFileSelect = jest.fn();
  const { container } = render(<ActionButton type="upload" onFileSelect={onFileSelect} />);
  fireEvent.change(fileInput(container), { target: { files: [] } });
  expect(onFileSelect).not.toHaveBeenCalled();
});

test("selection with no callback still clears the input", () => {
  const { container } = render(<ActionButton type="upload" />);
  const input = fileInput(container);
  userEvent.upload(input, new File(["data"], "clubs.csv", { type: "text/csv" }));
  expect(input.value).toBe("");
});

test("switching from upload to an ordinary action removes the chooser and uses the new callback", () => {
  const onClick = jest.fn();
  const onFileSelect = jest.fn();
  const { container, rerender } = render(<ActionButton type="upload" onFileSelect={onFileSelect} />);
  expect(fileInput(container)).toBeInTheDocument();
  rerender(<ActionButton type="edit" onClick={onClick} />);
  // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access -- Verify removal of the inaccessible native chooser.
  expect(container.querySelector('input[type="file"]')).toBeNull();
  userEvent.click(screen.getByRole("button", { name: "Chỉnh sửa" }));
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(onFileSelect).not.toHaveBeenCalled();
});

test("hides label text and disables interaction while loading or disabled", () => {
  const onClick = jest.fn();
  const { rerender } = render(<ActionButton type="export" onClick={onClick} loading />);
  const button = screen.getByRole("button", { name: "Xuất file (.csv)" });
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute("aria-busy", "true");
  expect(within(button).queryByText("Xuất file (.csv)")).toBeNull();
  userEvent.click(button);
  expect(onClick).not.toHaveBeenCalled();

  rerender(<ActionButton type="export" onClick={onClick} disabled />);
  expect(screen.getByRole("button", { name: "Xuất file (.csv)" })).toBeDisabled();
  userEvent.click(screen.getByRole("button", { name: "Xuất file (.csv)" }));
  expect(onClick).not.toHaveBeenCalled();
});
