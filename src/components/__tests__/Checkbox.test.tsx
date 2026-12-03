import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Checkbox from "../Checkbox/Checkbox";

describe("Checkbox", () => {
  test("associates generated labels with distinct inputs", () => {
    render(<><Checkbox label="Email" /><Checkbox label="SMS" /></>);
    const email = screen.getByRole("checkbox", { name: "Email" });
    const sms = screen.getByRole("checkbox", { name: "SMS" });

    expect(email.id).not.toBe(sms.id);
    userEvent.click(screen.getByText("SMS"));

    expect(sms).toBeChecked();
    expect(email).not.toBeChecked();
  });

  test("supports external labels through an explicit id", () => {
    render(<><label htmlFor="member">Select member</label><Checkbox id="member" /></>);
    userEvent.click(screen.getByText("Select member"));
    expect(screen.getByRole("checkbox", { name: "Select member" })).toBeChecked();
  });

  test("toggles uncontrolled state and reports checked, name and value", () => {
    const changes = jest.fn();
    render(<Checkbox label="Email" name="channel" value="email" defaultChecked
      onChange={(event) => changes(event.target.checked, event.target.name, event.target.value)} />);
    const checkbox = screen.getByRole("checkbox", { name: "Email" });
    expect(checkbox).toBeChecked();

    userEvent.click(checkbox);
    expect(checkbox).not.toBeChecked();
    userEvent.click(checkbox);

    expect(checkbox).toBeChecked();
    expect(changes.mock.calls).toEqual([[false, "channel", "email"], [true, "channel", "email"]]);
  });

  test("updates controlled selection through parent state", () => {
    function Controlled() {
      const [checked, setChecked] = useState(false);
      return <Checkbox label="Email" checked={checked} onChange={(event) => setChecked(event.target.checked)} />;
    }
    render(<Controlled />);
    userEvent.click(screen.getByText("Email"));
    expect(screen.getByRole("checkbox", { name: "Email" })).toBeChecked();
    userEvent.click(screen.getByText("Email"));
    expect(screen.getByRole("checkbox", { name: "Email" })).not.toBeChecked();
  });

  test("keeps controlled checked authoritative until the parent changes it", () => {
    const changes = jest.fn();
    const { rerender } = render(<Checkbox label="Email" checked={false} defaultChecked onChange={(event) => changes(event.target.checked)} />);
    const checkbox = screen.getByRole("checkbox", { name: "Email" });
    expect(checkbox).not.toBeChecked();
    userEvent.click(checkbox);
    expect(changes).toHaveBeenCalledWith(true);
    expect(checkbox).not.toBeChecked();

    rerender(<Checkbox label="Email" checked onChange={(event) => changes(event.target.checked)} />);
    expect(checkbox).toBeChecked();
  });

  test("supports Tab and Space without submitting the form", () => {
    const submit = jest.fn((event) => event.preventDefault());
    render(<form onSubmit={submit}><Checkbox label="Accept" /></form>);
    userEvent.tab();
    expect(screen.getByRole("checkbox", { name: "Accept" })).toHaveFocus();
    userEvent.keyboard(" ");
    expect(screen.getByRole("checkbox", { name: "Accept" })).toBeChecked();
    expect(submit).not.toHaveBeenCalled();
  });

  test("blocks changes and skips disabled controls in keyboard navigation", () => {
    const changes = jest.fn();
    render(<><Checkbox label="Locked" defaultChecked disabled onChange={changes} /><Checkbox label="Editable" /></>);
    userEvent.click(screen.getByText("Locked"));
    userEvent.tab();
    expect(screen.getByRole("checkbox", { name: "Editable" })).toHaveFocus();
    expect(screen.getByRole("checkbox", { name: "Locked" })).toBeChecked();
    expect(changes).not.toHaveBeenCalled();
  });

  test("includes only checked, enabled values in native form data", () => {
    render(<form aria-label="Preferences"><Checkbox label="Email" name="channel" value="email" defaultChecked />
      <Checkbox label="SMS" name="channel" value="sms" /><Checkbox label="Locked" name="channel" value="locked" defaultChecked disabled /></form>);
    const form = screen.getByRole("form", { name: "Preferences" }) as HTMLFormElement;
    expect(new FormData(form).getAll("channel")).toEqual(["email"]);
    userEvent.click(screen.getByText("SMS"));
    expect(new FormData(form).getAll("channel")).toEqual(["email", "sms"]);
  });

  test("participates in required validation and native reset", () => {
    render(<form aria-label="Consent"><Checkbox label="Accept" required /><button type="reset">Reset</button></form>);
    const checkbox = screen.getByRole("checkbox", { name: "Accept" }) as HTMLInputElement;
    expect(checkbox.checkValidity()).toBe(false);
    userEvent.click(checkbox);
    expect(checkbox.checkValidity()).toBe(true);
    userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(checkbox).not.toBeChecked();
    expect(checkbox.checkValidity()).toBe(false);
  });

  test("links each error to its input and removes stale error metadata", () => {
    const { rerender } = render(<><Checkbox label="Email" error="Choose email" /><Checkbox label="SMS" error="Choose SMS" /></>);
    const email = screen.getByRole("checkbox", { name: "Email" });
    const sms = screen.getByRole("checkbox", { name: "SMS" });
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription("Choose email");
    expect(sms).toHaveAccessibleDescription("Choose SMS");
    expect(email.getAttribute("aria-describedby")).not.toBe(sms.getAttribute("aria-describedby"));

    rerender(<><Checkbox label="Email" /><Checkbox label="SMS" error="Choose SMS" /></>);
    expect(email).not.toHaveAttribute("aria-invalid");
    expect(email).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByText("Choose email")).not.toBeInTheDocument();
  });

  test("tracks explicit transitions into and out of mixed state", () => {
    const changes = jest.fn();
    const { rerender } = render(<Checkbox label="Select all" checked={false} indeterminate onChange={(event) => changes(event.target.checked)} />);
    const checkbox = screen.getByRole("checkbox", { name: "Select all" });
    expect(checkbox).toBePartiallyChecked();
    userEvent.click(checkbox);
    expect(changes).toHaveBeenCalledWith(true);

    rerender(<Checkbox label="Select all" checked indeterminate={false} onChange={changes} />);
    expect(checkbox).toBeChecked();
    expect(checkbox).not.toBePartiallyChecked();
    rerender(<Checkbox label="Select all" checked={false} indeterminate onChange={changes} />);
    expect(checkbox).toBePartiallyChecked();
  });

  test("restores controlled mixed state after activation when the parent retains indeterminate=true", () => {
    const changes = jest.fn();
    const { rerender } = render(<Checkbox label="Select all" checked={false} indeterminate onChange={changes} />);
    const checkbox = screen.getByRole("checkbox", { name: "Select all" });
    expect(checkbox).toBePartiallyChecked();
    userEvent.click(checkbox);
    expect(changes).toHaveBeenCalledTimes(1);
    // Native activation clears indeterminate. Re-render with the same controlled
    // props to distinguish a one-shot initialization from a controlled state.
    rerender(<Checkbox label="Select all" checked={false} indeterminate onChange={changes} />);
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toBePartiallyChecked();
  });
});
