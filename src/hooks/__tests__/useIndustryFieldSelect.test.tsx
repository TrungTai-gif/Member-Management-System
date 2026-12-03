import { renderHook, act } from "@testing-library/react";
import { useIndustryFieldSelect, type UseIndustryFieldSelectProps } from "../useIndustryFieldSelect";
import type { FieldOption } from "../useCategoryOptions";

const mockFields: FieldOption[] = [
  { value: "LV001", label: "Trí tuệ nhân tạo", industryCode: "CN001" },
  { value: "LV002", label: "Phần mềm giáo dục", industryCode: "GD003" },
];

describe("useIndustryFieldSelect", () => {
  // Kiểm tra chọn Lĩnh vực trước tự động điền Ngành cha tương ứng.
  test("chọn Lĩnh vực tự động điền Ngành cha tương ứng", () => {
    const onIndustryChange = jest.fn();
    const onFieldChange = jest.fn();

    const { result } = renderHook(() =>
      useIndustryFieldSelect({
        fields: mockFields,
        industry: "",
        field: "",
        onIndustryChange,
        onFieldChange,
      }),
    );

    act(() => {
      result.current.handleFieldChange("LV001");
    });

    expect(onFieldChange).toHaveBeenCalledWith("LV001");
    expect(onIndustryChange).toHaveBeenCalledWith("CN001");
  });

  // Kiểm tra đổi Ngành khác với Ngành cha của Lĩnh vực đang chọn sẽ xóa Lĩnh vực.
  test("đổi Ngành khác tự động xóa Lĩnh vực không còn phù hợp", () => {
    const onIndustryChange = jest.fn();
    const onFieldChange = jest.fn();

    const { result } = renderHook(() =>
      useIndustryFieldSelect({
        fields: mockFields,
        industry: "CN001",
        field: "LV001",
        onIndustryChange,
        onFieldChange,
      }),
    );

    act(() => {
      result.current.handleIndustryChange("GD003");
    });

    expect(onIndustryChange).toHaveBeenCalledWith("GD003");
    expect(onFieldChange).toHaveBeenCalledWith("");
  });

  // Kiểm tra chế độ readOnly chặn mọi thay đổi.
  test("không gọi callback khi đang ở chế độ readOnly", () => {
    const onIndustryChange = jest.fn();
    const onFieldChange = jest.fn();

    const { result } = renderHook(() =>
      useIndustryFieldSelect({
        fields: mockFields,
        industry: "",
        field: "",
        readOnly: true,
        onIndustryChange,
        onFieldChange,
      }),
    );

    act(() => {
      result.current.handleIndustryChange("CN001");
      result.current.handleFieldChange("LV001");
    });

    expect(onIndustryChange).not.toHaveBeenCalled();
    expect(onFieldChange).not.toHaveBeenCalled();
  });
});

// Chạy hook thật với props có thể cập nhật như một form controlled.
function renderSelection(overrides: Partial<UseIndustryFieldSelectProps> = {}) {
  const props: UseIndustryFieldSelectProps = {
    fields: mockFields,
    industry: "CN001",
    field: "LV001",
    onIndustryChange: jest.fn(),
    onFieldChange: jest.fn(),
    ...overrides,
  };
  return { ...renderHook((values) => useIndustryFieldSelect(values), { initialProps: props }), props };
}

describe("useIndustryFieldSelect — lựa chọn và cập nhật props", () => {
  test.each(["CN001", "cn001", ["CN001", "GD003"]])("giữ lĩnh vực khi ngành cha vẫn khớp: %p", (value) => {
    const { result, props } = renderSelection();
    act(() => result.current.handleIndustryChange(value));
    expect(props.onIndustryChange).toHaveBeenCalledWith(Array.isArray(value) ? "CN001" : value);
    expect(props.onFieldChange).not.toHaveBeenCalled();
  });

  test.each(["", []])("xóa ngành thì xóa cả lĩnh vực đang chọn: %p", (value) => {
    const { result, props } = renderSelection();
    act(() => result.current.handleIndustryChange(value));
    expect(props.onIndustryChange).toHaveBeenCalledWith("");
    expect(props.onFieldChange).toHaveBeenCalledWith("");
  });

  test("chưa có lĩnh vực thì đổi ngành không phát sinh callback xóa dư", () => {
    const { result, props } = renderSelection({ field: "" });
    act(() => result.current.handleIndustryChange("GD003"));
    expect(props.onIndustryChange).toHaveBeenCalledWith("GD003");
    expect(props.onFieldChange).not.toHaveBeenCalled();
  });

  test("lĩnh vực cũ không còn trong danh mục phải được xóa khi đổi ngành", () => {
    const { result, props } = renderSelection({ field: "DELETED" });
    act(() => result.current.handleIndustryChange("GD003"));
    expect(props.onFieldChange).toHaveBeenCalledWith("");
  });

  test.each(["LV001", ["LV001", "LV002"]])("chọn lĩnh vực cùng ngành không cập nhật ngành dư: %p", (value) => {
    const { result, props } = renderSelection({ industry: "cn001" });
    act(() => result.current.handleFieldChange(value));
    expect(props.onFieldChange).toHaveBeenCalledWith("LV001");
    expect(props.onIndustryChange).not.toHaveBeenCalled();
  });

  test.each(["", []])("xóa lĩnh vực giữ nguyên ngành đã chọn: %p", (value) => {
    const { result, props } = renderSelection();
    act(() => result.current.handleFieldChange(value));
    expect(props.onFieldChange).toHaveBeenCalledWith("");
    expect(props.onIndustryChange).not.toHaveBeenCalled();
  });

  test("lĩnh vực không có ngành cha không được tự bịa ngành", () => {
    const { result, props } = renderSelection({ fields: [{ value: "FREE", label: "Chung" }] });
    act(() => result.current.handleFieldChange("FREE"));
    expect(props.onFieldChange).toHaveBeenCalledWith("FREE");
    expect(props.onIndustryChange).not.toHaveBeenCalled();
  });

  test("giá trị lĩnh vực không còn trong options không được tự bịa ngành", () => {
    const { result, props } = renderSelection({ fields: [] });
    act(() => result.current.handleFieldChange("MISSING"));
    expect(props.onFieldChange).toHaveBeenCalledWith("MISSING");
    expect(props.onIndustryChange).not.toHaveBeenCalled();
  });

  test("props mặc định cho phép chọn lĩnh vực trước ngành", () => {
    const { result, props } = renderSelection({ industry: undefined, field: undefined });
    act(() => result.current.handleFieldChange("LV002"));
    expect(props.onIndustryChange).toHaveBeenCalledWith("GD003");
  });

  test("chuyển sang readOnly chặn cả callback đã được render ở form sửa", () => {
    const { result, props, rerender } = renderSelection();
    rerender({ ...props, readOnly: true });
    act(() => {
      result.current.handleIndustryChange("GD003");
      result.current.handleFieldChange("LV002");
    });
    expect(props.onIndustryChange).not.toHaveBeenCalled();
    expect(props.onFieldChange).not.toHaveBeenCalled();
    rerender({ ...props, readOnly: false });
    act(() => result.current.handleFieldChange("LV002"));
    expect(props.onFieldChange).toHaveBeenCalledWith("LV002");
    expect(props.onIndustryChange).toHaveBeenCalledWith("GD003");
  });

  test("handler dùng callback và danh mục mới sau rerender", () => {
    const { result, props, rerender } = renderSelection();
    const onIndustryChange = jest.fn();
    const onFieldChange = jest.fn();
    rerender({ ...props, fields: [{ value: "NEW", label: "Mới", industryCode: "NEW_PARENT" }], onIndustryChange, onFieldChange });
    act(() => result.current.handleFieldChange("NEW"));
    expect(onFieldChange).toHaveBeenCalledWith("NEW");
    expect(onIndustryChange).toHaveBeenCalledWith("NEW_PARENT");
    expect(props.onIndustryChange).not.toHaveBeenCalled();
    expect(props.onFieldChange).not.toHaveBeenCalled();
  });

  test("handler đối chiếu lĩnh vực mới, không dùng lĩnh vực cũ sau rerender", () => {
    const { result, props, rerender } = renderSelection();
    rerender({ ...props, field: "LV002", industry: "GD003" });
    act(() => result.current.handleIndustryChange("GD003"));
    expect(props.onFieldChange).not.toHaveBeenCalled();
    act(() => result.current.handleIndustryChange("CN001"));
    expect(props.onFieldChange).toHaveBeenCalledWith("");
  });

  test("cập nhật field không dùng industry cũ sau rerender", () => {
    const { result, props, rerender } = renderSelection();
    rerender({ ...props, industry: "GD003" });
    act(() => result.current.handleFieldChange("LV002"));
    expect(props.onIndustryChange).not.toHaveBeenCalled();
  });

  test("không thay đổi mảng lựa chọn và props của form gọi hook", () => {
    const fields = Object.freeze(mockFields.map((item) => Object.freeze({ ...item })));
    const { result } = renderSelection({ fields: fields as unknown as FieldOption[] });
    act(() => {
      result.current.handleIndustryChange("GD003");
      result.current.handleFieldChange("LV002");
    });
    expect(fields).toEqual([
      { value: "LV001", label: "Trí tuệ nhân tạo", industryCode: "CN001" },
      { value: "LV002", label: "Phần mềm giáo dục", industryCode: "GD003" },
    ]);
  });
});

