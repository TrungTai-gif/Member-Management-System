import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Button from "../Button/Button";

describe("Button", () => {
  test("defaults to a non-submitting form action", () => {
    const onClick = jest.fn();
    const onSubmit = jest.fn((event) => event.preventDefault());
    render(<form onSubmit={onSubmit}><Button text="Cancel" onClick={onClick} /></form>);

    userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("submits its enclosing form exactly once", () => {
    const onSubmit = jest.fn((event) => event.preventDefault());
    render(<form onSubmit={onSubmit}><Button text="Save" type="submit" /></form>);

    userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test("resets native form fields when type is reset", () => {
    render(<form><label>Name<input defaultValue="Original" /></label><Button text="Reset" type="reset" /></form>);
    userEvent.type(screen.getByRole("textbox", { name: "Name" }), " edited");

    userEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Original");
  });

  test.each(["{enter}", " "])("supports keyboard activation with %s", (key) => {
    const onClick = jest.fn();
    render(<Button text="Continue" onClick={onClick} />);

    userEvent.tab();
    expect(screen.getByRole("button", { name: "Continue" })).toHaveFocus();
    userEvent.keyboard(key);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test.each([{ disabled: true }, { loading: true }])("blocks pointer and keyboard actions while %j", (props) => {
    const onClick = jest.fn();
    const onSubmit = jest.fn((event) => event.preventDefault());
    render(<form onSubmit={onSubmit}><Button text="Save" type="submit" onClick={onClick} {...props} /><button type="button">Next</button></form>);
    const button = screen.getAllByRole("button")[0];

    expect(button).toBeDisabled();
    userEvent.click(button);
    userEvent.tab();
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
    userEvent.keyboard("{enter}");

    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("preserves its accessible name while loading", () => {
    const { rerender } = render(<Button text="Save member" />);
    const button = screen.getByRole("button", { name: "Save member" });

    rerender(<Button text="Save member" loading />);

    expect(button).toHaveAccessibleName("Save member");

    rerender(<Button text="Save changes" loading />);
    expect(button).toHaveAccessibleName("Save changes");
  });

  test("becomes actionable again after loading, respecting explicit disabled", () => {
    const onClick = jest.fn();
    const { rerender } = render(<Button text="Save" loading onClick={onClick} />);
    rerender(<Button text="Save" disabled onClick={onClick} />);
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();

    rerender(<Button text="Save" onClick={onClick} />);
    userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
