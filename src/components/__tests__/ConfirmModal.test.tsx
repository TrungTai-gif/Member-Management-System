import { StrictMode, useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ConfirmModal from "../ConfirmModal/ConfirmModal";

const message = "Delete this member?";

function renderOpen() {
  const onConfirm = jest.fn();
  const onCancel = jest.fn();
  const view = render(<ConfirmModal open message={message} onConfirm={onConfirm} onCancel={onCancel} />);
  return { ...view, onConfirm, onCancel };
}

function Launcher({ onCancel = jest.fn() }: { onCancel?: () => void }) {
  const [open, setOpen] = useState(false);
  return <>
    <button>Before</button>
    <button onClick={() => setOpen(true)}>Open confirmation</button>
    <button>After</button>
    <ConfirmModal open={open} message={message} onConfirm={() => setOpen(false)}
      onCancel={() => { onCancel(); setOpen(false); }} />
  </>;
}

// The fallback lets focus checks expose independent defects even while the
// current implementation is missing a dialog role. It contains both actions.
function modalContent() {
  return screen.queryByRole("dialog") ?? screen.queryByRole("alertdialog") ?? screen.getByText(message).parentElement;
}

describe("ConfirmModal", () => {
  test("renders no content or actions while closed", () => {
    render(<ConfirmModal open={false} message={message} onConfirm={jest.fn()} onCancel={jest.fn()} />);
    expect(screen.queryByText(message)).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  test.each(["warning", "danger"] as const)("shows the message and both named actions for %s", (type) => {
    render(<ConfirmModal open type={type} message={message} onConfirm={jest.fn()} onCancel={jest.fn()} />);
    expect(screen.getByText(message)).toBeVisible();
    expect(screen.getByRole("button", { name: "Hủy" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Đồng ý" })).toBeEnabled();
  });

  test("confirms exactly once without also canceling or closing itself", () => {
    const { onConfirm, onCancel } = renderOpen();
    userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByText(message)).toBeInTheDocument();
  });

  test("cancels exactly once without also confirming", () => {
    const { onConfirm, onCancel } = renderOpen();
    userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test("does not cancel on a click inside the message or icon", () => {
    const { onConfirm, onCancel } = renderOpen();
    userEvent.click(screen.getByText(message));
    userEvent.click(screen.getByRole("img", { name: "warning icon" }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });

  test("cancels on a backdrop click without confirming", () => {
    const { container, onConfirm, onCancel } = renderOpen();
    // The backdrop is intentionally outside the accessibility tree.
    // eslint-disable-next-line testing-library/no-node-access -- Backdrop has no role or visible text to query.
    userEvent.click(container.firstElementChild as HTMLElement);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test("does not submit an enclosing form from either action", () => {
    const submit = jest.fn((event) => event.preventDefault());
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    render(<form onSubmit={submit}><ConfirmModal open message={message} onConfirm={onConfirm} onCancel={onCancel} /></form>);
    userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(submit).not.toHaveBeenCalled();
  });

  test("reflects parent changes to message and open", () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    const { rerender } = render(<ConfirmModal open message={message} onConfirm={onConfirm} onCancel={onCancel} />);
    rerender(<ConfirmModal open message="Deleting member..." onConfirm={onConfirm} onCancel={onCancel} />);
    expect(screen.queryByText(message)).not.toBeInTheDocument();
    expect(screen.getByText("Deleting member...")).toBeVisible();
    rerender(<ConfirmModal open={false} message="Deleting member..." onConfirm={onConfirm} onCancel={onCancel} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test.each([
    ["Hủy", "{enter}", "cancel"],
    ["Đồng ý", " ", "confirm"],
  ])("activates %s with the keyboard", (name, key, action) => {
    const { onConfirm, onCancel } = renderOpen();
    screen.getByRole("button", { name }).focus();
    userEvent.keyboard(key);
    expect(action === "cancel" ? onCancel : onConfirm).toHaveBeenCalledTimes(1);
    expect(action === "cancel" ? onConfirm : onCancel).not.toHaveBeenCalled();
  });

  test("exposes a named modal dialog to assistive technology", () => {
    renderOpen();
    const dialog = screen.queryByRole("dialog") ?? screen.queryByRole("alertdialog");
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleName(message);
  });

  test("moves focus into the modal when opened from a trigger", () => {
    render(<Launcher />);
    userEvent.click(screen.getByRole("button", { name: "Open confirmation" }));
    // eslint-disable-next-line testing-library/no-node-access -- Check actual focus, including a focusable dialog container.
    expect(modalContent()).toContainElement(document.activeElement as HTMLElement);
  });

  test("initially focuses Cancel rather than the destructive confirmation", () => {
    render(<Launcher />);
    userEvent.click(screen.getByRole("button", { name: "Open confirmation" }));
    expect(screen.getByRole("button", { name: "Hủy" })).toHaveFocus();
  });

  test("uses the latest Escape callback without resetting focus on rerender", () => {
    const { rerender, onCancel, onConfirm } = renderOpen();
    const latestCancel = jest.fn();
    const confirm = screen.getByRole("button", { name: "Đồng ý" });
    confirm.focus();
    rerender(<ConfirmModal open message="Updated confirmation" onConfirm={onConfirm} onCancel={latestCancel} />);
    expect(confirm).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "Updated confirmation" })).toBeInTheDocument();
    userEvent.keyboard("{esc}");
    expect(latestCancel).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test("cancels with Escape without confirming", () => {
    const { onConfirm, onCancel } = renderOpen();
    screen.getByRole("button", { name: "Hủy" }).focus();
    userEvent.keyboard("{esc}");
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test("keeps forward Tab navigation inside the open modal", () => {
    render(<Launcher />);
    userEvent.click(screen.getByRole("button", { name: "Open confirmation" }));
    screen.getByRole("button", { name: "Đồng ý" }).focus();
    userEvent.tab();
    // eslint-disable-next-line testing-library/no-node-access -- Focus may legitimately land on the dialog itself.
    expect(modalContent()).toContainElement(document.activeElement as HTMLElement);
    expect(screen.getByRole("button", { name: "Hủy" })).toHaveFocus();
    userEvent.tab();
    expect(screen.getByRole("button", { name: "Đồng ý" })).toHaveFocus();
  });

  test("keeps backward Tab navigation inside the open modal", () => {
    render(<Launcher />);
    userEvent.click(screen.getByRole("button", { name: "Open confirmation" }));
    screen.getByRole("button", { name: "Hủy" }).focus();
    userEvent.tab({ shift: true });
    // eslint-disable-next-line testing-library/no-node-access -- Verify focus remains anywhere inside the modal.
    expect(modalContent()).toContainElement(document.activeElement as HTMLElement);
    expect(screen.getByRole("button", { name: "Đồng ý" })).toHaveFocus();
    userEvent.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Hủy" })).toHaveFocus();
  });

  test("returns focus to the trigger after cancellation closes the modal", () => {
    render(<Launcher />);
    const trigger = screen.getByRole("button", { name: "Open confirmation" });
    userEvent.click(trigger);
    userEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(screen.queryByText(message)).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  test.each(["confirm", "Escape"])("returns focus to the trigger after closing through %s", (action) => {
    render(<Launcher />);
    const trigger = screen.getByRole("button", { name: "Open confirmation" });
    userEvent.click(trigger);
    if (action === "confirm") userEvent.click(screen.getByRole("button", { name: "Đồng ý" }));
    else userEvent.keyboard("{esc}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  test("restores trigger focus and removes keyboard handling on unmount in StrictMode", () => {
    render(<button>External trigger</button>);
    const trigger = screen.getByRole("button", { name: "External trigger" });
    trigger.focus();
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    const { unmount } = render(<StrictMode>
      <ConfirmModal open message={message} onConfirm={onConfirm} onCancel={onCancel} />
    </StrictMode>);
    expect(screen.getByRole("button", { name: "Hủy" })).toHaveFocus();
    userEvent.keyboard("{esc}");
    expect(onCancel).toHaveBeenCalledTimes(1);
    unmount();
    expect(trigger).toHaveFocus();
    userEvent.keyboard("{esc}");
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test("does not handle Escape after it is closed", () => {
    const { rerender, onConfirm, onCancel } = renderOpen();
    rerender(<ConfirmModal open={false} message={message} onConfirm={onConfirm} onCancel={onCancel} />);
    userEvent.keyboard("{esc}");
    expect(onCancel).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
