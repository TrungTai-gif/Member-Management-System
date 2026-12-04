import { useState, type FormEvent, type KeyboardEvent } from "react";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Input, { type InputProps } from "../Input/Input";
import { createFormKeyDown } from "../../utils/handleFormEnter";

// Giữ component thật; chỉ tạo props mặc định để mỗi case nêu phần cần kiểm tra.
function renderInput(overrides: Partial<InputProps> = {}) {
  const props: InputProps = { label: "Thông tin", value: "", onChange: jest.fn(), ...overrides };
  return { ...render(<Input {...props} />), props };
}

// Lịch native cũng có tên truy cập; chọn riêng ô hiển thị liên kết với nhãn.
function visibleInput(label: string): HTMLInputElement {
  const input = screen.getAllByLabelText(label).find((element) =>
    element instanceof HTMLInputElement && element.type !== "date",
  );
  if (!(input instanceof HTMLInputElement)) throw new Error("Không tìm thấy ô hiển thị");
  return input;
}

// Form cha chấp nhận onChange để kiểm tra luồng controlled hoàn chỉnh.
function ControlledInput({ initialValue = "", onValueChange, ...props }: Omit<InputProps, "value" | "onChange"> & {
  initialValue?: string;
  onValueChange?: (value: string) => void;
}) {
  const [value, setValue] = useState(initialValue);
  return <Input {...props} value={value} onChange={(next) => { onValueChange?.(next); setValue(next); }} />;
}

// Native date không có role textbox; chọn qua giá trị và kiểu input thực tế.
function nativeDate(value: string): HTMLInputElement {
  const input = screen.getAllByDisplayValue(value).find((element) => element instanceof HTMLInputElement && element.type === "date");
  if (!(input instanceof HTMLInputElement)) throw new Error("Không tìm thấy native date input");
  return input;
}

// JSDOM không có showPicker; kiểm tra lời gọi/fallback, không giả lập popup lịch thành công.
function picker(input: HTMLInputElement, implementation: unknown) {
  Object.defineProperty(input, "showPicker", { configurable: true, value: implementation });
  return implementation;
}

// JSDOM không đo layout. Cung cấp rect cho đúng ba trường đang hiển thị để chạy utility điều hướng thật.
function keyboardForm() {
  render(
    <form aria-label="Form điều hướng" onKeyDown={createFormKeyDown()}>
      <Input label="Trước" name="before" value="" onChange={jest.fn()} />
      <Input label="Ngày sinh" name="birthday" type="date" value="2000-01-02" onChange={jest.fn()} />
      <Input label="Sau" name="after" value="" onChange={jest.fn()} />
    </form>,
  );
  const before = screen.getByRole("textbox", { name: "Trước" });
  const date = screen.getByRole("textbox", { name: "Ngày sinh" });
  const after = screen.getByRole("textbox", { name: "Sau" });
  const rect = { x: 0, y: 0, top: 0, left: 0, right: 240, bottom: 40, width: 240, height: 40, toJSON: () => ({}) };
  const rects = Object.assign([rect], { item: (index: number) => index === 0 ? rect : null });
  for (const field of [before, date, after]) {
    jest.spyOn(field, "getClientRects").mockReturnValue(rects as unknown as DOMRectList);
  }
  return { before, date, after };
}

afterEach(() => { jest.restoreAllMocks(); });

describe("Input — props, dữ liệu và validation", () => {
  test.each([
    { type: "text", readOnly: false },
    { type: "text", readOnly: true },
    { type: "password", readOnly: true },
    { type: "datetime-local", readOnly: false },
    { type: "date", readOnly: false },
    { type: "date", readOnly: true },
  ])("nhãn ngoài đặt tên truy cập cho type=$type readOnly=$readOnly", ({ type, readOnly }) => {
    render(<>
      <label id="external-label">Nhãn bên ngoài</label>
      <Input type={type} readOnly={readOnly} aria-labelledby="external-label" value="" onChange={jest.fn()} />
    </>);
    const fields = screen.getAllByLabelText("Nhãn bên ngoài");
    expect(fields).toHaveLength(type === "date" ? 2 : 1);
    fields.forEach((field) => expect(field).toHaveAccessibleName("Nhãn bên ngoài"));
  });

  test("ưu tiên nhãn ngoài và dùng lại nhãn nội bộ khi bỏ aria-labelledby", () => {
    const props: InputProps = { label: "Nhãn nội bộ", value: "An", onChange: jest.fn(), readOnly: true };
    const { rerender } = render(<>
      <label id="external-label">Nhãn bên ngoài</label>
      <Input {...props} aria-labelledby="external-label" />
    </>);
    expect(screen.getByRole("textbox", { name: "Nhãn bên ngoài" })).toHaveTextContent("An");
    rerender(<Input {...props} />);
    expect(screen.getByRole("textbox", { name: "Nhãn nội bộ" })).toHaveTextContent("An");
  });

  test("mặc định text, label liên kết id và bấm nhãn focus đúng ô", () => {
    renderInput({ label: "Họ và tên", value: "Nguyễn An", name: "fullName" });
    const input = screen.getByRole("textbox", { name: "Họ và tên" });
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveAttribute("name", "fullName");
    expect(input.id).not.toBe("");
    userEvent.click(screen.getByText("Họ và tên"));
    expect(input).toHaveFocus();
  });

  test("id do caller truyền vẫn liên kết được label, autocomplete và placeholder", () => {
    renderInput({ id: "mail", label: "Email", type: "email", name: "email", autoComplete: "email", placeholder: "Nhập email" });
    const input = visibleInput("Email");
    expect(input).toHaveAttribute("id", "mail");
    expect(input).toHaveAttribute("autocomplete", "email");
    expect(input).toHaveAttribute("placeholder", "Nhập email");
  });

  test("nhiều Input không trùng id và nhãn không trỏ nhầm sang ô khác", () => {
    render(<>
      <Input label="Tên" value="An" onChange={jest.fn()} />
      <Input label="Email" value="an@example.test" onChange={jest.fn()} />
      <Input label="Ngày sinh" type="date" value="2000-01-02" onChange={jest.fn()} />
    </>);
    const fields = [visibleInput("Tên"), visibleInput("Email"), visibleInput("Ngày sinh")];
    expect(new Set(fields.map((field) => field.id)).size).toBe(3);
    expect(fields[0]).toHaveValue("An");
    expect(fields[1]).toHaveValue("an@example.test");
    expect(fields[2]).toHaveValue("02/01/2000");
  });

  test("đổi label/value không làm mất id đã liên kết", () => {
    const { props, rerender } = renderInput({ label: "Cũ", value: "An" });
    const id = visibleInput("Cũ").id;
    rerender(<Input {...props} label="Mới" value="Bình" />);
    expect(visibleInput("Mới")).toHaveAttribute("id", id);
    expect(visibleInput("Mới")).toHaveValue("Bình");
  });

  test.each([
    { type: "text", value: "An" }, { type: "email", value: "an@example.test" },
    { type: "tel", value: "0901234567" }, { type: "password", value: "secret" },
    { type: "number", value: "0" }, { type: "datetime-local", value: "2026-11-29T10:30" },
    { type: "time", value: "10:30" },
  ])("chuyển đúng type=$type xuống input native", ({ type, value }) => {
    renderInput({ type, value });
    expect(visibleInput("Thông tin")).toHaveAttribute("type", type);
  });

  test.each([{ value: "", expected: "" }, { value: 0, expected: "0" }, { value: 42, expected: "42" }])("giữ nguyên giá trị $value, không biến số 0 thành trống", ({ value, expected }) => {
    renderInput({ value });
    expect(visibleInput("Thông tin")).toHaveValue(expected);
  });

  test("gõ tiếng Việt, dấu và khoảng trắng không bị component tự cắt/đổi", () => {
    const onValueChange = jest.fn();
    render(<ControlledInput label="Tên" onValueChange={onValueChange} />);
    userEvent.type(visibleInput("Tên"), "  Nguyễn Ánh & Alta  ");
    expect(visibleInput("Tên")).toHaveValue("  Nguyễn Ánh & Alta  ");
    expect(onValueChange).toHaveBeenLastCalledWith("  Nguyễn Ánh & Alta  ");
  });

  test("onChange nhận chuỗi mới, input text vẫn dùng value của form cha", () => {
    const { props } = renderInput({ value: "An" });
    fireEvent.change(visibleInput("Thông tin"), { target: { value: "Bình" } });
    expect(props.onChange).toHaveBeenCalledWith("Bình");
    expect(visibleInput("Thông tin")).toHaveValue("An");
  });

  test("type number phát chuỗi để caller tự xử lý và hỗ trợ max native", () => {
    const { props } = renderInput({ type: "number", value: 0, max: "100" });
    const input = screen.getByRole("spinbutton") as HTMLInputElement;
    expect(input).toHaveValue(0);
    fireEvent.change(input, { target: { value: "42" } });
    expect(props.onChange).toHaveBeenCalledWith("42");
    expect(input.max).toBe("100");
  });

  test("required được truyền xuống native validity và dấu sao chỉ xuất hiện khi bắt buộc", () => {
    const { props, rerender } = renderInput({ required: true });
    const input = screen.getByRole("textbox") as HTMLInputElement;
    expect(input.required).toBe(true);
    expect(input.checkValidity()).toBe(false);
    expect(screen.getByText("*")).toBeInTheDocument();
    rerender(<Input {...props} required={false} />);
    expect(input.required).toBe(false);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
  });

  test("error/aria-invalid cập nhật theo props và xóa thông báo cũ khi hợp lệ", () => {
    const { props, rerender } = renderInput({ error: "Vui lòng nhập tên" });
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Vui lòng nhập tên")).toBeInTheDocument();
    rerender(<Input {...props} error="Tên chưa hợp lệ" />);
    expect(screen.queryByText("Vui lòng nhập tên")).not.toBeInTheDocument();
    expect(screen.getByText("Tên chưa hợp lệ")).toBeInTheDocument();
    rerender(<Input {...props} error={undefined} />);
    expect(input).toHaveAttribute("aria-invalid", "false");
    expect(screen.queryByText("Tên chưa hợp lệ")).not.toBeInTheDocument();
  });

  test.each(["text", "date"])("type %s: thông báo lỗi phải liên kết với ô nhập cho trình đọc màn hình", (type) => {
    renderInput({ type, error: "Vui lòng nhập dữ liệu" });
    expect(visibleInput("Thông tin")).toHaveAccessibleDescription("Vui lòng nhập dữ liệu");
  });

  test("readOnly giữ dữ liệu, vẫn focus được và không phát onChange khi người dùng gõ", () => {
    const { props } = renderInput({ value: "An", readOnly: true });
    const field = screen.getByRole("textbox", { name: "Thông tin" });
    userEvent.click(field);
    userEvent.type(field, "Bình");
    expect(field).toHaveTextContent("An");
    expect(field).toHaveAttribute("aria-readonly", "true");
    expect(field).toHaveFocus();
    expect(props.onChange).not.toHaveBeenCalled();
  });

  test("readOnly text rỗng hiển thị dấu gạch và không gọi onChange", () => {
    const { props } = renderInput({ value: "", readOnly: true });
    const field = screen.getByRole("textbox", { name: "Thông tin" });
    expect(field).toHaveTextContent("-");
    expect(props.onChange).not.toHaveBeenCalled();
  });

  test.each(["Enter", "Tab", "Escape", "ArrowDown"])("text chuyển callback bàn phím %s cho caller", (key) => {
    const onKeyDown = jest.fn();
    renderInput({ onKeyDown });
    fireEvent.keyDown(screen.getByRole("textbox"), { key });
    expect(onKeyDown).toHaveBeenCalledWith(expect.objectContaining({ key }));
  });
});

describe("Input date — đồng bộ, lịch và dữ liệu submit", () => {
  test.each([
    { iso: "2000-01-02", display: "02/01/2000" },
    { iso: "2024-02-29", display: "29/02/2024" },
    { iso: "1999-12-31", display: "31/12/1999" },
  ])("hiển thị $display nhưng native value vẫn là $iso, không phát change khi mount", ({ iso, display }) => {
    const { props } = renderInput({ type: "date", value: iso });
    expect(visibleInput("Thông tin")).toHaveValue(display);
    expect(nativeDate(iso)).toHaveValue(iso);
    expect(props.onChange).not.toHaveBeenCalled();
  });

  test("parent tải/reset/clear dữ liệu date thì hiển thị đồng bộ, không tự gọi onChange", () => {
    const { props, rerender } = renderInput({ type: "date", value: "" });
    expect(visibleInput("Thông tin")).toHaveValue("");
    rerender(<Input {...props} value="2026-11-29" />);
    expect(visibleInput("Thông tin")).toHaveValue("29/11/2026");
    rerender(<Input {...props} value="2000-01-02" />);
    expect(visibleInput("Thông tin")).toHaveValue("02/01/2000");
    rerender(<Input {...props} value="" />);
    expect(visibleInput("Thông tin")).toHaveValue("");
    expect(props.onChange).not.toHaveBeenCalled();
  });

  test("chọn ngày phát đúng ISO và đồng bộ cả ô hiển thị/native khi parent chấp nhận", () => {
    const onValueChange = jest.fn();
    render(<ControlledInput label="Ngày sinh" type="date" initialValue="2000-01-02" onValueChange={onValueChange} />);
    fireEvent.change(nativeDate("2000-01-02"), { target: { value: "2026-11-29" } });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("2026-11-29");
    expect(visibleInput("Ngày sinh")).toHaveValue("29/11/2026");
    expect(nativeDate("2026-11-29")).toHaveValue("2026-11-29");
  });

  test("xóa giá trị từ native date phải phát onChange rỗng để form cha xóa ngày", () => {
    const onValueChange = jest.fn();
    render(<ControlledInput label="Ngày sinh" type="date" initialValue="2000-01-02" onValueChange={onValueChange} />);
    fireEvent.change(nativeDate("2000-01-02"), { target: { value: "" } });
    expect(onValueChange).toHaveBeenCalledWith("");
    expect(visibleInput("Ngày sinh")).toHaveValue("");
  });

  test("parent không chấp nhận ngày mới thì hiển thị phải giữ value của parent", () => {
    const { props } = renderInput({ type: "date", value: "2000-01-02" });
    fireEvent.change(nativeDate("2000-01-02"), { target: { value: "2026-11-29" } });
    expect(props.onChange).toHaveBeenCalledWith("2026-11-29");
    expect(visibleInput("Thông tin")).toHaveValue("02/01/2000");
    expect(nativeDate("2000-01-02")).toHaveValue("2000-01-02");
  });

  test("parent không chấp nhận xóa ngày thì hiển thị không được tự rỗng", () => {
    renderInput({ type: "date", value: "2000-01-02" });
    fireEvent.keyDown(visibleInput("Thông tin"), { key: "Backspace" });
    expect(visibleInput("Thông tin")).toHaveValue("02/01/2000");
  });

  test("đổi type từ text sang date cùng value vẫn phải hiện ngày đang có", () => {
    const { props, rerender } = renderInput({ type: "text", value: "2000-01-02" });
    rerender(<Input {...props} type="date" />);
    expect(visibleInput("Thông tin")).toHaveValue("02/01/2000");
    expect(nativeDate("2000-01-02")).toHaveValue("2000-01-02");
  });

  test.each(["Backspace", "Delete"])("%s xóa ngày khi form cha cập nhật value", (key) => {
    const onValueChange = jest.fn();
    render(<ControlledInput label="Ngày sinh" type="date" initialValue="2000-01-02" onValueChange={onValueChange} />);
    fireEvent.keyDown(visibleInput("Ngày sinh"), { key });
    expect(onValueChange).toHaveBeenCalledWith("");
    expect(visibleInput("Ngày sinh")).toHaveValue("");
    expect(nativeDate("")).toHaveValue("");
  });

  test("max áp dụng cho lịch native: đúng giới hạn hợp lệ, vượt giới hạn bị native validity từ chối", () => {
    const { props, rerender } = renderInput({ type: "date", value: "2026-11-29", max: "2026-11-29" });
    expect(nativeDate("2026-11-29").max).toBe("2026-11-29");
    expect(nativeDate("2026-11-29").checkValidity()).toBe(true);
    rerender(<Input {...props} value="2026-11-30" />);
    expect(nativeDate("2026-11-30").checkValidity()).toBe(false);
  });

  test.each([false, true])("date readOnly=%p giữ name của ô hiển thị và ISO ở input native", (readOnly) => {
    render(<form aria-label="Dữ liệu"><Input label="Ngày sinh" name="birthday" type="date" value="2000-01-02" onChange={jest.fn()} readOnly={readOnly} /></form>);
    // Form hiện dùng state/onChange; handler bàn phím vẫn cần name của ô hiển thị.
    const field = visibleInput("Ngày sinh");
    expect(field).toHaveAttribute("name", "birthday");
    expect(field).toHaveValue("02/01/2000");
    expect(nativeDate("2000-01-02")).toHaveValue("2000-01-02");
  });

  test("readOnly date rỗng phải giữ value rỗng, không biến thành dữ liệu dấu gạch", () => {
    renderInput({ type: "date", value: "", readOnly: true });
    expect(visibleInput("Thông tin")).toHaveValue("");
  });

  test("readOnly date không mở lịch hoặc xóa dữ liệu bằng bàn phím", () => {
    const { props } = renderInput({ type: "date", value: "2000-01-02", readOnly: true });
    const input = nativeDate("2000-01-02");
    const showPicker = jest.fn();
    picker(input, showPicker);
    userEvent.click(visibleInput("Thông tin"));
    fireEvent.keyDown(visibleInput("Thông tin"), { key: "Delete" });
    expect(input).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Chọn ngày" })).not.toBeInTheDocument();
    expect(visibleInput("Thông tin")).toHaveValue("02/01/2000");
    expect(showPicker).not.toHaveBeenCalled();
    expect(props.onChange).not.toHaveBeenCalled();
  });

  test.each(["icon", "ô nhập"])("bấm %s gọi showPicker và focus native date", (target) => {
    renderInput({ type: "date", value: "2000-01-02" });
    const input = nativeDate("2000-01-02");
    const showPicker = jest.fn();
    picker(input, showPicker);
    userEvent.click(target === "icon" ? screen.getByRole("button", { name: "Chọn ngày" }) : visibleInput("Thông tin"));
    expect(showPicker).toHaveBeenCalledTimes(1);
    expect(input).toHaveFocus();
  });

  test("không có showPicker dùng focus/click fallback, không submit form", () => {
    const onSubmit = jest.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    render(<form onSubmit={onSubmit}><Input label="Ngày sinh" type="date" value="2000-01-02" onChange={jest.fn()} /></form>);
    const input = nativeDate("2000-01-02");
    picker(input, undefined);
    const nativeClick = jest.spyOn(input, "click");
    userEvent.click(screen.getByRole("button", { name: "Chọn ngày" }));
    expect(nativeClick).toHaveBeenCalledTimes(1);
    expect(input).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("showPicker ném lỗi không làm component crash và vẫn giữ dữ liệu/focus", () => {
    renderInput({ type: "date", value: "2000-01-02" });
    const input = nativeDate("2000-01-02");
    picker(input, () => { throw new DOMException("Unavailable", "NotAllowedError"); });
    expect(() => userEvent.click(screen.getByRole("button", { name: "Chọn ngày" }))).not.toThrow();
    expect(input).toHaveFocus();
    expect(visibleInput("Thông tin")).toHaveValue("02/01/2000");
  });

  test("native date được focus phải giữ tên trường cho trình đọc màn hình", () => {
    renderInput({ label: "Ngày sinh", type: "date", value: "2000-01-02" });
    const input = nativeDate("2000-01-02");
    picker(input, jest.fn());
    userEvent.click(screen.getByRole("button", { name: "Chọn ngày" }));
    expect(input).toHaveFocus();
    expect(input).toHaveAccessibleName("Ngày sinh");
  });
});

describe("Input date — bàn phím và tương thích form chung", () => {
  test("caller có thể chặn thao tác mở lịch bằng preventDefault", () => {
    const onKeyDown = jest.fn((event: KeyboardEvent<HTMLInputElement>) => event.preventDefault());
    renderInput({ type: "date", value: "2000-01-02", onKeyDown });
    const showPicker = picker(nativeDate("2000-01-02"), jest.fn());
    fireEvent.keyDown(visibleInput("Thông tin"), { key: "Enter" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(showPicker).not.toHaveBeenCalled();
  });
  test.each(["Enter", " ", "Backspace", "Delete", "Tab", "Escape", "ArrowDown"])("prop onKeyDown phải nhận được sự kiện %p của date", (key) => {
    const onKeyDown = jest.fn();
    renderInput({ type: "date", value: "2000-01-02", onKeyDown });
    picker(nativeDate("2000-01-02"), jest.fn());
    fireEvent.keyDown(visibleInput("Thông tin"), { key });
    expect(onKeyDown).toHaveBeenCalledWith(expect.objectContaining({ key }));
  });

  test("readOnly date vẫn chuyển Tab cho callback của caller như input text", () => {
    const onKeyDown = jest.fn();
    renderInput({ type: "date", readOnly: true, onKeyDown });
    fireEvent.keyDown(visibleInput("Thông tin"), { key: "Tab" });
    expect(onKeyDown).toHaveBeenCalledWith(expect.objectContaining({ key: "Tab" }));
  });

  test.each([
    { key: "a", ctrlKey: true, metaKey: false }, { key: "c", ctrlKey: true, metaKey: false },
    { key: "a", ctrlKey: false, metaKey: true }, { key: "c", ctrlKey: false, metaKey: true },
  ])("date không chặn phím select-all/copy $key ctrl=$ctrlKey meta=$metaKey", (keys) => {
    renderInput({ type: "date", value: "2000-01-02" });
    const input = visibleInput("Thông tin");
    const event = createEvent.keyDown(input, { ...keys, cancelable: true });
    fireEvent(input, event);
    expect(event.defaultPrevented).toBe(false);
  });

  test("form chung chuyển từ input text xuống date được", () => {
    const { before, date } = keyboardForm();
    before.focus();
    fireEvent.keyDown(before, { key: "ArrowDown" });
    expect(date).toHaveFocus();
  });

  test.each(["ArrowDown", "ArrowUp"])("date không chặn utility chung điều hướng %s sang ô kế cận", (key) => {
    const { before, date, after } = keyboardForm();
    date.focus();
    fireEvent.keyDown(date, { key });
    expect(key === "ArrowDown" ? after : before).toHaveFocus();
  });

  test("truyền inputMode xuống thẻ input và tự gán cho type number/tel", () => {
    const { unmount } = renderInput({ inputMode: "numeric" });
    expect(screen.getByLabelText("Thông tin")).toHaveAttribute("inputmode", "numeric");
    unmount();

    const { unmount: unmountNumber } = renderInput({ type: "number" });
    expect(screen.getByLabelText("Thông tin")).toHaveAttribute("inputmode", "numeric");
    unmountNumber();

    renderInput({ type: "tel" });
    expect(screen.getByLabelText("Thông tin")).toHaveAttribute("inputmode", "tel");
  });
});
