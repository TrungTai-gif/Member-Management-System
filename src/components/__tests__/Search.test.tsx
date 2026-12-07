import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Search from "../Search/Search";

describe("Search", () => {
  test("typing preserves spaces, Vietnamese text and punctuation in controlled state", () => {
    const onChange = jest.fn();
    function Controlled() {
      const [value, setValue] = useState("");
      return <Search value={value} onChange={(next) => { onChange(next); setValue(next); }} />;
    }
    render(<Controlled />);
    const input = screen.getByRole("textbox");
    userEvent.type(input, "  Hội viên & Alta / #1  ");
    expect(input).toHaveValue("  Hội viên & Alta / #1  ");
    expect(onChange).toHaveBeenLastCalledWith("  Hội viên & Alta / #1  ");
  });

  test("emits a proposed value without replacing the parent's controlled value", () => {
    const onChange = jest.fn();
    const { rerender } = render(<Search value="Alta" onChange={onChange} />);
    const input = screen.getByRole("textbox");
    userEvent.type(input, "!");
    expect(onChange.mock.calls).toEqual([["Alta!"]]);
    expect(input).toHaveValue("Alta");
    rerender(<Search value="HCA" onChange={onChange} />);
    expect(input).toHaveValue("HCA");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test("clearing by normal text editing emits an empty string and clears controlled state", () => {
    const onChange = jest.fn();
    function Controlled() {
      const [value, setValue] = useState("Alta");
      return <Search value={value} onChange={(next) => { onChange(next); setValue(next); }} />;
    }
    render(<Controlled />);
    userEvent.clear(screen.getByRole("textbox"));
    expect(onChange.mock.calls).toEqual([[""]]);
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  test("external reset updates the input without emitting onChange", () => {
    const onChange = jest.fn();
    const { rerender } = render(<Search value="Alta" onChange={onChange} placeholder="Search members" />);
    expect(screen.getByPlaceholderText("Search members")).toHaveValue("Alta");
    rerender(<Search value="" onChange={onChange} placeholder="Search members" />);
    expect(screen.getByRole("textbox")).toHaveValue("");
    expect(onChange).not.toHaveBeenCalled();
  });

  test("forwards Enter and its current input value to the caller without changing text", () => {
    const onChange = jest.fn();
    const onEnter = jest.fn();
    render(<Search value="Alta" onChange={onChange} onKeyDown={(event) => {
      if (event.key === "Enter") onEnter(event.currentTarget.value);
    }} />);
    userEvent.tab();
    expect(screen.getByRole("textbox")).toHaveFocus();
    userEvent.keyboard("{Enter}");
    expect(onEnter.mock.calls).toEqual([["Alta"]]);
    expect(onChange).not.toHaveBeenCalled();
  });

  test("keeps the descriptive search hint after the controlled value changes", () => {
    const onChange = jest.fn();
    const { rerender } = render(<Search value="" onChange={onChange} />);
    const input = screen.getByPlaceholderText("Từ khóa");
    rerender(<Search value="Alta" onChange={onChange} />);
    // Chrome AX dùng placeholder làm tên dự phòng; JSDOM không mô phỏng fallback này.
    expect(screen.getByPlaceholderText("Từ khóa")).toBe(input);
    expect(input).toHaveValue("Alta");
    expect(onChange).not.toHaveBeenCalled();
  });

  test("renders default 'Tìm kiếm' label associated with input and allows overriding or hiding it", () => {
    const onChange = jest.fn();
    const { rerender } = render(<Search value="" onChange={onChange} />);
    expect(screen.getByLabelText("Tìm kiếm")).toBeInTheDocument();

    rerender(<Search value="" label="Lọc nhanh" onChange={onChange} />);
    expect(screen.queryByLabelText("Tìm kiếm")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Lọc nhanh")).toBeInTheDocument();

    rerender(<Search value="" label={false} onChange={onChange} />);
    expect(screen.queryByText("Lọc nhanh")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });
});
