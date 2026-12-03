import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import ActionMenu, { type ActionMenuOption } from "../ActionMenu/ActionMenu";
import ActionMenuItem from "../ActionMenu/ActionMenuItem";
import ConfirmModal from "../ConfirmModal/ConfirmModal";

// Jest 27 cannot resolve react-router/dom; keep the real router exports and history.
jest.mock("react-router-dom", () => jest.requireActual("react-router"));

const items: ActionMenuOption[] = [
  { key: "detail", label: "Club details", path: "/clubs/CLB0001?tab=members#top", state: { from: "list" } },
  { key: "delete", label: "Delete", danger: true },
];

function Location() {
  const location = useLocation();
  return <output aria-label="Location">{JSON.stringify({ pathname: location.pathname, search: location.search, hash: location.hash, state: location.state })}</output>;
}

function renderMenu(props: Partial<Parameters<typeof ActionMenu>[0]> = {}, onParentClick = jest.fn()) {
  return { ...render(<MemoryRouter initialEntries={["/clubs"]}><div onClick={onParentClick}><ActionMenu items={items} {...props} /></div><Location /></MemoryRouter>), onParentClick };
}

function open() { userEvent.click(screen.getByRole("button", { name: "Mở menu hành động" })); }
function location() { return JSON.parse(screen.getByLabelText("Location").textContent!); }

afterEach(() => jest.restoreAllMocks());

describe("ActionMenu", () => {
  test("returns focus after a callback action opens and cancels a confirmation", () => {
    function MenuConfirmation() {
      const [confirming, setConfirming] = useState(false);
      return <>
        <ActionMenu items={[{ key: "delete", label: "Delete" }]} onSelect={() => setConfirming(true)} />
        <ConfirmModal open={confirming} message="Confirm removal" onConfirm={() => setConfirming(false)} onCancel={() => setConfirming(false)} />
      </>;
    }
    render(<MemoryRouter><MenuConfirmation /></MemoryRouter>);
    const trigger = screen.getByRole("button", { name: "Mở menu hành động" });
    userEvent.click(trigger);
    userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  test("returns focus when Escape closes the menu from an option", () => {
    renderMenu();
    open();
    screen.getByRole("button", { name: "Delete" }).focus();
    userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mở menu hành động" })).toHaveFocus();
  });
  test("opens a body portal, toggles expanded state, and does not activate its parent", () => {
    const { container, onParentClick } = renderMenu({ className: "club-actions" });
    const trigger = screen.getByRole("button", { name: "Mở menu hành động" });
    expect(trigger).toHaveAttribute("type", "button");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveClass("club-actions");
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    open();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(document.body).toContainElement(screen.getByRole("button", { name: "Delete" }));
    expect(container).not.toContainElement(screen.getByRole("button", { name: "Delete" }));
    open();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(onParentClick).not.toHaveBeenCalled();
  });

  test("selects a callback-only action once, closes, and leaves the route unchanged", () => {
    const onSelect = jest.fn();
    const { onParentClick } = renderMenu({ onSelect, variant: "secondary" });
    open();
    const item = screen.getByRole("button", { name: "Delete" });
    expect(item).toHaveClass("action-menu-item-secondary", "action-menu-item-danger");
    userEvent.click(item);
    expect(onSelect.mock.calls).toEqual([["delete"]]);
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    expect(location().pathname).toBe("/clubs");
    expect(onParentClick).not.toHaveBeenCalled();
  });

  test("invokes the selection callback before real navigation and preserves query, hash and state", () => {
    const onSelect = jest.fn(() => expect(location().pathname).toBe("/clubs"));
    renderMenu({ onSelect });
    open();
    userEvent.click(screen.getByRole("button", { name: "Club details" }));
    expect(onSelect).toHaveBeenCalledWith("detail");
    expect(location()).toEqual({ pathname: "/clubs/CLB0001", search: "?tab=members", hash: "#top", state: { from: "list" } });
    expect(screen.getByRole("button", { name: "Mở menu hành động" })).toHaveAttribute("aria-expanded", "false");
  });

  test("navigates without an onSelect callback and does not carry stale location state", () => {
    render(<MemoryRouter initialEntries={[{ pathname: "/clubs", state: { stale: true } }]}><ActionMenu items={[{ key: "detail", label: "Details", path: "/clubs/42" }]} /><Location /></MemoryRouter>);
    open();
    userEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(location()).toEqual({ pathname: "/clubs/42", search: "", hash: "", state: null });
  });

  test("resolves a relative action path against the real matched route", () => {
    render(<MemoryRouter initialEntries={["/clubs/42"]}><Routes><Route path="/clubs/:id/*" element={<ActionMenu items={[{ key: "members", label: "Members", path: "members" }]} />} /></Routes><Location /></MemoryRouter>);
    open();
    userEvent.click(screen.getByRole("button", { name: "Members" }));
    expect(location().pathname).toBe("/clubs/42/members");
  });

  test.each(["{Enter}", " "])("trigger and items support keyboard activation with %s", (key) => {
    const onSelect = jest.fn();
    renderMenu({ items: [{ key: "delete", label: "Delete" }], onSelect });
    userEvent.tab();
    expect(screen.getByRole("button", { name: "Mở menu hành động" })).toHaveFocus();
    userEvent.keyboard(key);
    expect(screen.getByRole("button", { name: "Mở menu hành động" })).toHaveAttribute("aria-expanded", "true");
    userEvent.tab();
    expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus();
    userEvent.keyboard(key);
    expect(onSelect.mock.calls).toEqual([["delete"]]);
  });

  test("outside mousedown closes while trigger and dropdown mousedown remain inside", () => {
    renderMenu();
    open();
    fireEvent.mouseDown(screen.getByRole("button", { name: "Mở menu hành động" }));
    fireEvent.mouseDown(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    open();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  test("Escape closes without selecting; unrelated keys leave the menu open", () => {
    const onSelect = jest.fn();
    renderMenu({ onSelect });
    open();
    userEvent.keyboard("a");
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    expect(onSelect).not.toHaveBeenCalled();
  });

  test.each(["scroll", "resize"])("%s closes the open menu without selecting an item", (type) => {
    const onSelect = jest.fn();
    renderMenu({ onSelect });
    open();
    fireEvent(window, new Event(type));
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    expect(onSelect).not.toHaveBeenCalled();
  });

  test("scrolling a nested container also closes the portal", () => {
    renderMenu();
    open();
    fireEvent.scroll(screen.getByLabelText("Location"));
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  test("positions the portal from the trigger rectangle with the eight-pixel right margin", () => {
    renderMenu();
    const trigger = screen.getByRole("button", { name: "Mở menu hành động" });
    jest.spyOn(trigger, "getBoundingClientRect").mockReturnValue({ top: 10, bottom: 40, left: 100, right: window.innerWidth - 2, width: 36, height: 30, x: 100, y: 10, toJSON: () => ({}) });
    open();
    // eslint-disable-next-line testing-library/no-node-access -- Portal positioning lives on a wrapper with no accessible role.
    expect(screen.getByRole("button", { name: "Delete" }).parentElement).toHaveStyle({ position: "fixed", top: "44px", right: "8px" });
  });

  test("uses updated items and callbacks on rerender and removes its portal on unmount", () => {
    const first = jest.fn();
    const second = jest.fn();
    const { rerender, unmount } = render(<MemoryRouter><ActionMenu items={items} onSelect={first} /></MemoryRouter>);
    open();
    rerender(<MemoryRouter><ActionMenu items={[{ key: "new", label: "New action" }]} onSelect={second} /></MemoryRouter>);
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    userEvent.click(screen.getByRole("button", { name: "New action" }));
    expect(second).toHaveBeenCalledWith("new");
    expect(first).not.toHaveBeenCalled();
    open();
    unmount();
    expect(screen.queryByRole("button", { name: "New action" })).not.toBeInTheDocument();
  });
});

describe("ActionMenuItem standalone", () => {
  test("renders a primary non-submit button and stops click propagation", () => {
    const onClick = jest.fn();
    const onParentClick = jest.fn();
    const onSubmit = jest.fn((event) => event.preventDefault());
    render(<form onSubmit={onSubmit} onClick={onParentClick}><ActionMenuItem label="Details" onClick={onClick} /></form>);
    const button = screen.getByRole("button", { name: "Details" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass("action-menu-item-primary");
    expect(button).not.toHaveClass("action-menu-item-danger");
    userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onParentClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test.each(["{Enter}", " "])("supports native keyboard activation with %s", (key) => {
    const onClick = jest.fn();
    render(<ActionMenuItem label="Delete" variant="secondary" danger onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Delete" });
    expect(button).toHaveClass("action-menu-item-secondary", "action-menu-item-danger");
    userEvent.tab();
    expect(button).toHaveFocus();
    userEvent.keyboard(key);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test("updates label, variant, danger and callback through props", () => {
    const before = jest.fn();
    const after = jest.fn();
    const { rerender } = render(<ActionMenuItem label="Before" danger onClick={before} />);
    rerender(<ActionMenuItem label="After" variant="secondary" onClick={after} />);
    expect(screen.queryByRole("button", { name: "Before" })).not.toBeInTheDocument();
    const button = screen.getByRole("button", { name: "After" });
    expect(button).not.toHaveClass("action-menu-item-danger");
    userEvent.click(button);
    expect(after).toHaveBeenCalledTimes(1);
    expect(before).not.toHaveBeenCalled();
  });
});
