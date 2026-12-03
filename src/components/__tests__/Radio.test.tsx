import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Radio from "../Radio/Radio";

const options = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

describe("Radio", () => {
  test("keeps error descriptions unique and removes them after correction", () => {
    const change = jest.fn();
    const { rerender } = render(<>
      <Radio label="Account status" name="status" options={options} value="" onChange={change} error="Choose account status" />
      <Radio label="Member status" name="member-status" options={options} value="" onChange={change} error="Choose member status" />
    </>);
    const account = screen.getByRole("radiogroup", { name: "Account status" });
    const member = screen.getByRole("radiogroup", { name: "Member status" });
    expect(account).toHaveAccessibleDescription("Choose account status");
    expect(member).toHaveAccessibleDescription("Choose member status");
    expect(account.getAttribute("aria-describedby")).not.toBe(member.getAttribute("aria-describedby"));
    expect(within(account).getByRole("radio", { name: "Active" })).toHaveAccessibleDescription("Choose account status");
    rerender(<>
      <Radio label="Account status" name="status" options={options} value="active" onChange={change} />
      <Radio label="Member status" name="member-status" options={options} value="" onChange={change} error="Choose member status" />
    </>);
    expect(account).not.toHaveAttribute("aria-describedby");
    expect(within(account).getByRole("radio", { name: "Active" })).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByText("Choose account status")).not.toBeInTheDocument();
    expect(member).toHaveAccessibleDescription("Choose member status");
  });
  test("labels the fieldset and its native options", () => {
    render(<Radio label="Account status" name="status" options={options} value="active" onChange={jest.fn()} />);
    const fieldset = screen.getByRole("group", { name: "Account status" });
    expect(within(fieldset).getByRole("radio", { name: "Active" })).toBeChecked();
    expect(within(fieldset).getByRole("radio", { name: "Inactive" })).not.toBeChecked();
  });

  test("updates controlled parent state and emits the option value once", () => {
    const changes = jest.fn();
    function Controlled() {
      const [value, setValue] = useState("active");
      return <Radio name="status" options={options} value={value} onChange={(next) => { changes(next); setValue(next); }} />;
    }
    render(<Controlled />);
    userEvent.click(screen.getByText("Inactive"));
    expect(changes).toHaveBeenCalledTimes(1);
    expect(changes).toHaveBeenCalledWith("inactive");
    expect(screen.getByRole("radio", { name: "Inactive" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Active" })).not.toBeChecked();
    userEvent.click(screen.getByText("Inactive"));
    expect(changes).toHaveBeenCalledTimes(1);
  });

  test("keeps the value prop authoritative until the parent updates it", () => {
    const changes = jest.fn();
    const { rerender } = render(<Radio name="status" options={options} value="active" onChange={changes} />);
    userEvent.click(screen.getByText("Inactive"));
    expect(changes).toHaveBeenCalledWith("inactive");
    expect(screen.getByRole("radio", { name: "Active" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Inactive" })).not.toBeChecked();

    rerender(<Radio name="status" options={options} value="inactive" onChange={changes} />);
    expect(screen.getByRole("radio", { name: "Inactive" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Active" })).not.toBeChecked();
  });

  test("keeps differently named groups independent in native form data", () => {
    render(<form aria-label="Accounts"><Radio label="First" name="first" options={options} value="active" onChange={jest.fn()} />
      <Radio label="Second" name="second" options={options} value="inactive" onChange={jest.fn()} /></form>);
    const form = screen.getByRole("form", { name: "Accounts" }) as HTMLFormElement;
    expect(new FormData(form).getAll("first")).toEqual(["active"]);
    expect(new FormData(form).getAll("second")).toEqual(["inactive"]);
    expect(within(screen.getByRole("group", { name: "First" })).getByRole("radio", { name: "Active" })).toBeChecked();
    expect(within(screen.getByRole("group", { name: "Second" })).getByRole("radio", { name: "Inactive" })).toBeChecked();
  });

  test("enforces native required validation until an option is selected", () => {
    const { rerender } = render(<form aria-label="Account"><Radio name="status" options={options} value="" required onChange={jest.fn()} /></form>);
    const form = screen.getByRole("form", { name: "Account" }) as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    expect(new FormData(form).has("status")).toBe(false);

    rerender(<form aria-label="Account"><Radio name="status" options={options} value="inactive" required onChange={jest.fn()} /></form>);
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).get("status")).toBe("inactive");
  });

  test("selects an unselected option with Tab and Space without submitting", () => {
    const submit = jest.fn((event) => event.preventDefault());
    function Controlled() {
      const [value, setValue] = useState("");
      return <form onSubmit={submit}><Radio name="status" options={options} value={value} onChange={setValue} /></form>;
    }
    render(<Controlled />);
    userEvent.tab();
    expect(screen.getByRole("radio", { name: "Active" })).toHaveFocus();
    userEvent.keyboard(" ");
    expect(screen.getByRole("radio", { name: "Active" })).toBeChecked();
    expect(submit).not.toHaveBeenCalled();
    // user-event 13 does not emulate native radio arrow-key navigation;
    // that behavior needs a browser check rather than synthetic key assertions.
  });

  test("prevents read-only label clicks from changing selection or notifying the parent", () => {
    const changes = jest.fn();
    render(<Radio name="status" options={options} value="active" readOnly onChange={changes} />);
    userEvent.click(screen.getByText("Inactive"));
    expect(screen.getByRole("radio", { name: "Active" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Inactive" })).not.toBeChecked();
    expect(changes).not.toHaveBeenCalled();
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-readonly", "true");
  });

  test("prevents read-only Space activation while preserving keyboard focus", () => {
    const changes = jest.fn();
    render(<Radio name="status" options={options} value="" readOnly onChange={changes} />);
    userEvent.tab();
    const active = screen.getByRole("radio", { name: "Active" });
    expect(active).toHaveFocus();
    userEvent.keyboard(" ");
    expect(active).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Inactive" })).not.toBeChecked();
    expect(changes).not.toHaveBeenCalled();
  });

  test("keeps the read-only selected value available to form submission", () => {
    render(<form aria-label="Account"><Radio name="status" options={options} value="active" readOnly onChange={jest.fn()} /></form>);
    const form = screen.getByRole("form", { name: "Account" }) as HTMLFormElement;
    expect(new FormData(form).get("status")).toBe("active");
  });

  test("associates validation feedback with the invalid radio group", () => {
    render(<Radio label="Account status" name="status" options={options} value="" error="Choose a status" onChange={jest.fn()} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a status");
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("radiogroup")).toHaveAccessibleDescription("Choose a status");
  });

  test("clears error feedback and read-only state when the parent clears them", () => {
    const { rerender } = render(<Radio name="status" options={options} value="" readOnly error="Choose a status" onChange={jest.fn()} />);
    rerender(<Radio name="status" options={options} value="active" onChange={jest.fn()} />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-invalid", "false");
    expect(screen.getByRole("radiogroup")).not.toHaveAttribute("aria-readonly");
    expect(screen.getByRole("radio", { name: "Active" })).toBeChecked();
  });

  test("does not silently select an option for an unmatched controlled value", () => {
    render(<form aria-label="Account"><Radio name="status" options={options} value="missing" onChange={jest.fn()} /></form>);
    for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
    expect(new FormData(screen.getByRole("form", { name: "Account" }) as HTMLFormElement).has("status")).toBe(false);
  });
});
