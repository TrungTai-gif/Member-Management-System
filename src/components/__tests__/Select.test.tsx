import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Select, { type SelectProps } from "../Select/Select";

const options = [
  { label: "Alpha", value: "a" },
  { label: "Beta", value: "b" },
  { label: "Gamma", value: "c" },
];

function Controlled({ multiple = false, initial = multiple ? [] : "" }: {
  multiple?: boolean;
  initial?: string | string[];
}) {
  const [value, setValue] = useState(initial);
  return <Select label="Category" name="category" options={options}
    multiple={multiple} value={value} onChange={setValue} />;
}

function renderSelect(overrides: Partial<SelectProps> = {}) {
  const onChange = jest.fn();
  const props = { label: "Category", options, value: "", onChange, ...overrides };
  return { ...render(<Select {...props} />), onChange, props };
}

describe("Select", () => {
  test("labels the trigger, shows the required marker and connects the open list", () => {
    renderSelect({ required: true, id: "category" });
    const trigger = screen.getByRole("button", { name: "Category" });
    expect(screen.getByLabelText("Category *")).toBe(trigger);
    expect(trigger).toHaveTextContent("Vui lòng chọn");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    userEvent.click(screen.getByText("Category", { selector: "label" }));
    const list = screen.getByRole("listbox", { name: "Category" });
    expect(trigger).toHaveAttribute("aria-controls", list.id);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  test("external label opens the control and its accessible name identifies the field", () => {
    render(<><label htmlFor="external-category">Category</label>
      <Select id="external-category" options={options} value="" onChange={jest.fn()}
        placeholder="Choose a category" /></>);
    // Tên truy cập có thể là "Choose a category", không cần trùng nguyên văn label.
    expect(screen.getByLabelText("Category")).toHaveAccessibleName(/category/i);
    userEvent.click(screen.getByText("Category", { selector: "label" }));
    expect(screen.getByRole("listbox", { name: /category/i })).toBeInTheDocument();
  });

  test("emits a single value once and waits for the controlled value", () => {
    const { onChange, props, rerender } = renderSelect();
    const trigger = screen.getByRole("button", { name: "Category" });
    userEvent.click(trigger);
    expect(screen.getByRole("option", { name: "Alpha" })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
    userEvent.click(screen.getByRole("option", { name: "Beta" }));
    expect(onChange.mock.calls).toEqual([["b"]]);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveTextContent("Vui lòng chọn");
    rerender(<Select {...props} value="b" />);
    expect(trigger).toHaveTextContent("Beta");
    userEvent.click(trigger);
    expect(screen.getByRole("option", { name: "Beta" })).toHaveAttribute("aria-selected", "true");
  });

  test("clicking the selected single option clears it", () => {
    render(<Controlled initial="b" />);
    userEvent.click(screen.getByRole("button", { name: "Category" }));
    userEvent.click(screen.getByRole("option", { name: "Beta" }));
    expect(screen.getByRole("button", { name: "Category" })).toHaveTextContent("Vui lòng chọn");
  });

  test("keyboard opening/navigation does not select until Enter, and Enter retains the selected value", () => {
    const { onChange } = renderSelect({ value: "b" });
    userEvent.tab();
    userEvent.keyboard("{Enter}");
    expect(screen.getByRole("option", { name: "Beta" })).toHaveFocus();
    userEvent.keyboard("{End}");
    expect(screen.getByRole("option", { name: "Gamma" })).toHaveFocus();
    userEvent.keyboard("{Home}{ArrowDown}{ArrowUp}");
    expect(screen.getByRole("option", { name: "Alpha" })).toHaveFocus();
    userEvent.keyboard("{ArrowDown}");
    expect(onChange).not.toHaveBeenCalled();
    userEvent.keyboard("{Enter}");
    expect(onChange.mock.calls).toEqual([["b"]]);
    expect(screen.getByRole("button", { name: "Category" })).toHaveFocus();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  test("Escape closes without a change and returns focus", () => {
    const { onChange } = renderSelect();
    const trigger = screen.getByRole("button", { name: "Category" });
    userEvent.click(trigger);
    userEvent.keyboard("{ArrowDown}{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("outside click closes the list without changing the value", () => {
    const { onChange } = renderSelect();
    userEvent.click(screen.getByRole("button", { name: "Category" }));
    userEvent.click(document.body);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("multiple selection can reach all options then remove one, without closing", () => {
    render(<Controlled multiple />);
    const trigger = screen.getByRole("button", { name: "Category" });
    userEvent.click(trigger);
    const group = screen.getByRole("group", { name: "Category" });
    options.forEach(({ label }) => userEvent.click(within(group).getByRole("checkbox", { name: label })));
    expect(within(group).getAllByRole("checkbox").every((box) => (box as HTMLInputElement).checked)).toBe(true);
    expect(trigger).toHaveTextContent("Alpha, Beta, Gamma");
    userEvent.click(within(group).getByRole("checkbox", { name: "Beta" }));
    expect(trigger).toHaveTextContent("Alpha, Gamma");
    expect(within(group).getByRole("checkbox", { name: "Beta" })).not.toBeChecked();
    expect(within(group).getByRole("checkbox", { name: "Alpha" })).toBeChecked();
    expect(within(group).getByRole("checkbox", { name: "Gamma" })).toBeChecked();
    userEvent.click(within(group).getByRole("checkbox", { name: "Alpha" }));
    userEvent.click(within(group).getByRole("checkbox", { name: "Gamma" }));
    expect(trigger).toHaveTextContent("Vui lòng chọn");
    within(group).getAllByRole("checkbox").forEach((box) => expect(box).not.toBeChecked());
  });

  test("multiple toggles remain proposals until the parent accepts the controlled value", () => {
    const { onChange, props, rerender } = renderSelect({ multiple: true, value: ["a"] });
    const trigger = screen.getByRole("button", { name: "Category" });
    userEvent.click(trigger);
    const alpha = screen.getByRole("checkbox", { name: "Alpha" });
    const beta = screen.getByRole("checkbox", { name: "Beta" });
    userEvent.click(beta);
    expect(onChange.mock.calls).toEqual([[["a", "b"]]]);
    expect(alpha).toBeChecked();
    expect(beta).not.toBeChecked();
    expect(trigger).toHaveTextContent(/^Alpha$/);
    rerender(<Select {...props} value={["a", "b"]} />);
    expect(beta).toBeChecked();
    userEvent.click(alpha);
    expect(onChange).toHaveBeenLastCalledWith(["b"]);
    expect(alpha).toBeChecked();
    rerender(<Select {...props} value={["b"]} />);
    expect(alpha).not.toBeChecked();
    expect(beta).toBeChecked();
    expect(trigger).toHaveTextContent(/^Beta$/);
  });

  test("multiple checkbox Space toggles once; Enter commits and restores focus", () => {
    const { onChange, props, rerender } = renderSelect({ multiple: true, value: [] });
    userEvent.tab();
    userEvent.keyboard("{Enter}");
    expect(screen.getByRole("checkbox", { name: "Alpha" })).toHaveFocus();
    userEvent.keyboard(" ");
    expect(onChange.mock.calls).toEqual([[["a"]]]);
    rerender(<Select {...props} value={["a"]} />);
    userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onChange.mock.calls).toEqual([[["a"]], [["a", "b"]]]);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Category" })).toHaveFocus();
  });

  test.each([false, true])("controlled rerender updates display and form values (multiple=%s)", (multiple) => {
    const onChange = jest.fn();
    const { rerender } = render(<form aria-label="Details"><Select options={options}
      name="category" multiple={multiple} value={multiple ? ["a"] : "a"} onChange={onChange} /></form>);
    rerender(<form aria-label="Details"><Select options={options} name="category"
      multiple={multiple} value={multiple ? ["b", "c"] : "b"} onChange={onChange} /></form>);
    expect(screen.getByRole("button")).toHaveTextContent(multiple ? "Beta, Gamma" : "Beta");
    expect(new FormData(screen.getByRole("form") as HTMLFormElement).getAll("category"))
      .toEqual(multiple ? ["b", "c"] : ["b"]);
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each([false, true])("catalog changes update labels, ordering and choices without rewriting controlled values (multiple=%s)", (multiple) => {
    const { props, rerender, onChange } = renderSelect({ multiple, value: multiple ? ["b", "c"] : "b" });
    const trigger = screen.getByRole("button", { name: "Category" });
    userEvent.click(trigger);
    const updatedOptions = [
      { label: "Gamma renamed", value: "c" },
      { label: "Beta renamed", value: "b" },
      { label: "Delta", value: "d" },
    ];
    rerender(<Select {...props} options={updatedOptions} />);
    expect(trigger).toHaveTextContent(multiple ? "Gamma renamed, Beta renamed" : "Beta renamed");
    const role = multiple ? "checkbox" : "option";
    const gamma = screen.getByRole(role, { name: "Gamma renamed" });
    const beta = screen.getByRole(role, { name: "Beta renamed" });
    const delta = screen.getByRole(role, { name: "Delta" });
    expect(screen.getAllByRole(role)).toEqual([gamma, beta, delta]);
    expect(screen.getAllByRole(role, multiple ? { checked: true } : { selected: true }))
      .toEqual(multiple ? [gamma, beta] : [beta]);
    userEvent.keyboard("{Escape}");
    rerender(<Select {...props} options={[{ label: "Delta", value: "d" }]} />);
    expect(trigger).toHaveTextContent("Vui lòng chọn");
    userEvent.click(trigger);
    const choices = screen.getAllByRole(multiple ? "checkbox" : "option");
    expect(choices).toHaveLength(1);
    expect(choices[0]).toHaveAccessibleName("Delta");
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each([false, true])("a controlled selection resolves when async options arrive (multiple=%s)", (multiple) => {
    const { props, rerender, onChange } = renderSelect({ multiple, options: [], value: multiple ? ["b"] : "b" });
    const trigger = screen.getByRole("button", { name: "Category" });
    expect(trigger).toHaveTextContent("Vui lòng chọn");
    rerender(<Select {...props} options={options} />);
    expect(trigger).toHaveTextContent("Beta");
    userEvent.click(trigger);
    const selected = screen.getByRole(multiple ? "checkbox" : "option", { name: "Beta" });
    expect(selected).toHaveFocus();
    expect(screen.getByRole(multiple ? "checkbox" : "option", {
      name: "Beta", ...(multiple ? { checked: true } : { selected: true }),
    })).toBe(selected);
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each([false, true])("readOnly prevents mouse and keyboard opening, including after a prop change (multiple=%s)", (multiple) => {
    const { props, rerender, onChange } = renderSelect({ multiple, value: multiple ? ["a"] : "a" });
    const trigger = screen.getByRole("button", { name: "Category" });
    userEvent.click(trigger);
    expect(screen.getByRole(multiple ? "group" : "listbox")).toBeInTheDocument();
    rerender(<Select {...props} readOnly />);
    expect(screen.queryByRole(multiple ? "group" : "listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-disabled", "true");
    userEvent.click(trigger);
    userEvent.keyboard("{Enter} ");
    expect(screen.queryByRole(multiple ? "group" : "listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(trigger).toHaveTextContent("Alpha");
  });

  test("an empty readOnly Select shows its readOnly placeholder and cannot open", () => {
    const { onChange } = renderSelect({ readOnly: true });
    const trigger = screen.getByRole("button", { name: "Category" });
    expect(trigger).toHaveTextContent(/^-$/);
    userEvent.click(trigger);
    userEvent.keyboard("{Enter}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("empty options are safe to open and close with the keyboard", () => {
    const { onChange } = renderSelect({ options: [] });
    userEvent.tab();
    userEvent.keyboard("{Enter}{ArrowDown}{ArrowUp}");
    expect(screen.getByText("Không có lựa chọn")).toBeInTheDocument();
    userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  test("disables trigger and blocks opening dropdown while loading", () => {
    renderSelect({ loading: true, placeholder: "Đang tải lựa chọn..." });
    const trigger = screen.getByRole("button", { name: "Category" });
    expect(trigger).toBeDisabled();
    expect(trigger).toHaveAttribute("aria-busy", "true");
    userEvent.click(trigger);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
