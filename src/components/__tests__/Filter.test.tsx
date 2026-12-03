import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Filter from "../Filter/Filter";

const options = [
  { label: "All", value: "" },
  { label: "Active", value: "1" },
  { label: "Inactive", value: "0" },
];

describe("Filter", () => {
  test("associates the visible label and does not change the value just by opening", () => {
    const onChange = jest.fn();
    render(<Filter label="Status" options={options} value="1" onChange={onChange} />);
    const trigger = screen.getByLabelText("Status");
    expect(trigger).toHaveAccessibleName("Status");
    expect(trigger).toHaveTextContent("Active");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    userEvent.click(screen.getByText("Status", { selector: "label" }));
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("option", { name: "Active" })).toHaveAttribute("aria-selected", "true");
    expect(onChange).not.toHaveBeenCalled();
  });

  test("emits exactly the selected string, including 0, and closes without optimistic state", () => {
    const onChange = jest.fn();
    const { rerender } = render(<Filter label="Status" options={options} value="1" onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Status" });
    userEvent.click(trigger);
    userEvent.click(screen.getByRole("option", { name: "Inactive" }));
    expect(onChange.mock.calls).toEqual([["0"]]);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent("Active");
    expect(trigger).toHaveFocus();
    rerender(<Filter label="Status" options={options} value="0" onChange={onChange} />);
    expect(trigger).toHaveTextContent("Inactive");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test("the default All option clears a real controlled filter through its callback", () => {
    const onChange = jest.fn();
    function Controlled() {
      const [value, setValue] = useState("1");
      return <Filter options={options} value={value} onChange={(next) => { onChange(next); setValue(next); }} />;
    }
    render(<Controlled />);
    userEvent.click(screen.getByRole("button", { name: "Active" }));
    userEvent.click(screen.getByRole("option", { name: "All" }));
    expect(onChange.mock.calls).toEqual([[""]]);
    expect(screen.getByRole("button", { name: "All" })).toBeInTheDocument();
  });

  test("external value and option-label updates are displayed without emitting a callback", () => {
    const onChange = jest.fn();
    const { rerender } = render(<Filter options={options} value="1" onChange={onChange} />);
    rerender(<Filter options={[{ label: "Archived", value: "2" }]} value="2" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Archived" })).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("outside click closes the list without emitting a filter change", () => {
    const onChange = jest.fn();
    render(<><Filter options={options} value="1" onChange={onChange} /><button>Outside</button></>);
    userEvent.click(screen.getByRole("button", { name: "Active" }));
    userEvent.click(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Outside" })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("empty options can open and close without a fabricated choice", () => {
    const onChange = jest.fn();
    render(<Filter label="Status" options={[]} value="" onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Status" });
    userEvent.click(trigger);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    userEvent.click(trigger);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("keyboard users can move into the list with ArrowDown without changing the filter", () => {
    const onChange = jest.fn();
    render(<Filter label="Status" options={options} value="1" onChange={onChange} />);
    userEvent.tab();
    userEvent.keyboard("{Enter}{ArrowDown}");
    // The initial option is a UX policy; arrow navigation must at least enter the list.
    const focusedOptions = screen.getAllByRole("option").filter((option) => option.matches(":focus"));
    expect(focusedOptions).toHaveLength(1);
    expect(onChange).not.toHaveBeenCalled();
  });

  test("Escape dismisses the list without changing the filter", () => {
    const onChange = jest.fn();
    render(<Filter options={options} value="1" onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Active" });
    userEvent.click(trigger);
    userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("keyboard selection calls onChange once and restores focus to the trigger", () => {
    const onChange = jest.fn();
    render(<Filter label="Status" options={options} value="1" onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Status" });
    userEvent.tab();
    userEvent.keyboard("{Enter}");
    // Tab reaches the first native option button even without arrow navigation.
    userEvent.tab();
    expect(screen.getByRole("option", { name: "All" })).toHaveFocus();
    userEvent.keyboard("{Enter}");
    expect(onChange.mock.calls).toEqual([[""]]);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  test.each(["ArrowDown", "ArrowUp"])("%s opens the closed list and focuses an option without selecting", (key) => {
    const onChange = jest.fn();
    render(<Filter label="Status" options={options} value="1" onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Status" });
    userEvent.tab();
    userEvent.keyboard(`{${key}}`);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("option").filter((option) => option.matches(":focus"))).toHaveLength(1);
    expect(screen.getByRole("option", { name: "Active" })).toHaveAttribute("aria-selected", "true");
    expect(onChange).not.toHaveBeenCalled();
  });

  test("arrows and Home/End move option focus without committing a selection, and Escape returns to the trigger", () => {
    const onChange = jest.fn();
    render(<Filter label="Status" options={options} value="1" onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Status" });
    userEvent.tab();
    userEvent.keyboard("{Enter}");
    userEvent.tab();
    userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: "Active" })).toHaveFocus();
    userEvent.keyboard("{ArrowUp}");
    expect(screen.getByRole("option", { name: "All" })).toHaveFocus();
    userEvent.keyboard("{End}");
    expect(screen.getByRole("option", { name: "Inactive" })).toHaveFocus();
    userEvent.keyboard("{Home}");
    expect(screen.getByRole("option", { name: "All" })).toHaveFocus();
    expect(screen.getByRole("option", { name: "Active" })).toHaveAttribute("aria-selected", "true");
    expect(trigger).toHaveTextContent("Active");
    expect(onChange).not.toHaveBeenCalled();
    userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each(["ArrowDown", "ArrowUp"])("%s safely opens an empty list and Escape restores trigger focus", (key) => {
    const onChange = jest.fn();
    render(<Filter label="Status" options={[]} value="" onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Status" });
    userEvent.tab();
    userEvent.keyboard(`{${key}}{${key}}`);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("keyboard navigation uses current options after the open list is emptied and replaced", () => {
    const onChange = jest.fn();
    const { rerender } = render(<Filter label="Status" options={options} value="1" onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Status" });
    userEvent.tab();
    userEvent.keyboard("{Enter}");
    rerender(<Filter label="Status" options={[]} value="1" onChange={onChange} />);
    userEvent.keyboard("{ArrowDown}");
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    rerender(<Filter label="Status" options={[{ label: "Archived", value: "2" }]} value="1" onChange={onChange} />);
    userEvent.keyboard("{ArrowUp}{Home}{End}");
    expect(screen.getByRole("option", { name: "Archived" })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
    userEvent.keyboard("{Enter}");
    expect(onChange.mock.calls).toEqual([["2"]]);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
