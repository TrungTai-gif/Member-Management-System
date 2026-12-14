import React, { useEffect, useId, useRef, useState } from "react";
import Checkbox from "../Checkbox/Checkbox";
import styles from "./Select.module.css";

export type SelectOption = {
  label: string;
  value: string;
  disabled?: boolean;
};

export type SelectProps = {
  options: SelectOption[];
  value: string | string[];
  onChange: (value: string | string[]) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  multiple?: boolean;
  className?: string;
  name?: string;
  readOnly?: boolean;
  loading?: boolean;
  id?: string;
};

// Hiển thị Select chọn một hoặc chọn nhiều với checkbox
const Select: React.FC<SelectProps> = ({
  options,
  value,
  onChange,
  label,
  placeholder = "Vui lòng chọn",
  required = false,
  multiple = false,
  className = "",
  name,
  readOnly = false,
  loading = false,
  id,
}) => {
  const generatedId = useId();
  const selectId = id || generatedId;

  const [isOpen, setIsOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);

  const controlRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | HTMLInputElement | null)[]>(
    [],
  );
  const focusIndexOnOpen = useRef(0);

  const selectedValues = Array.isArray(value) ? value : value ? [value] : [];

  const selectedOptions = options.filter((option) =>
    selectedValues.includes(option.value),
  );

  const displayValue = multiple
    ? selectedOptions.map((option) => option.label).join(", ")
    : selectedOptions[0]?.label || "";

  // Đóng dropdown khi Select ở chế độ readOnly hoặc đang loading
  useEffect(() => {
    if (readOnly || loading) {
      setIsOpen(false);
    }
  }, [readOnly, loading]);

  // Đóng dropdown khi click bên ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!isOpen) return;

    // Đóng khi click ngoài vùng Select
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        controlRef.current &&
        !controlRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    // Đóng bằng phím Escape
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    // Giữ dropdown mở khi cuộn danh sách; chỉ đóng khi cuộn bên ngoài hoặc resize.
    const handleClose = (event: Event) => {
      if (event.type === "scroll") {
        const target = event.target;
        if (target instanceof Node && controlRef.current?.contains(target)) {
          return;
        }
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement
        ) {
          return;
        }
      }

      setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handleClose);
    window.addEventListener("scroll", handleClose, true);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handleClose);
      window.removeEventListener("scroll", handleClose, true);
    };
  }, [isOpen]);

  // Mở danh sách: focus vào lựa chọn đang chọn (hoặc đầu tiên), KHÔNG tự chọn
  useEffect(() => {
    if (isOpen) optionRefs.current[focusIndexOnOpen.current]?.focus();
  }, [isOpen]);

  // Tự xác định hướng mở của dropdown
  const handleToggle = () => {
    if (readOnly || loading) return;

    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();

      const dropdownHeight = Math.min(options.length * 38 + 20, 240);

      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;

      setOpenUp(spaceBelow < dropdownHeight && spaceAbove > spaceBelow);

      const selectedIndex = options.findIndex((option) =>
        selectedValues.includes(option.value),
      );
      focusIndexOnOpen.current = Math.max(selectedIndex, 0);
    }

    setIsOpen((prev) => !prev);
  };

  // Chọn một giá trị hoặc nhiều giá trị
  const handleSelect = (optionValue: string) => {
    if (readOnly || options.find((option) => option.value === optionValue)?.disabled)
      return;

    if (multiple) {
      const nextValues = selectedValues.includes(optionValue)
        ? selectedValues.filter((item) => item !== optionValue)
        : [...selectedValues, optionValue];

      onChange(nextValues);
    } else {
      onChange(selectedValues.includes(optionValue) ? "" : optionValue);
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  // Enter trên option: chọn, đóng danh sách, giữ focus ở Select
  const commitOption = (optionValue: string) => {
    if (readOnly || options.find((option) => option.value === optionValue)?.disabled)
      return;

    if (multiple) {
      onChange(
        selectedValues.includes(optionValue)
          ? selectedValues.filter((item) => item !== optionValue)
          : [...selectedValues, optionValue],
      );
    } else {
      onChange(optionValue); // luôn chọn, không bỏ chọn như khi click
    }

    setIsOpen(false);
    triggerRef.current?.focus();
  };

  // Điều hướng danh sách bằng bàn phím
  const handleOptionKeyDown = (
    event: React.KeyboardEvent<HTMLElement>,
    index: number,
  ) => {
    if (event.key === "Enter") {
      event.preventDefault(); // chặn click mặc định + báo form bỏ qua
      commitOption(options[index].value);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      optionRefs.current[Math.min(index + 1, options.length - 1)]?.focus();
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      optionRefs.current[Math.max(index - 1, 0)]?.focus();
    }

    if (event.key === "Home") {
      event.preventDefault();
      optionRefs.current[0]?.focus();
    }

    if (event.key === "End") {
      event.preventDefault();
      optionRefs.current[options.length - 1]?.focus();
    }
  };

  return (
    <div className={`${styles["select-field"]} ${className}`}>
      {label && (
        <label className={styles["select-label"]} htmlFor={selectId}>
          {label}
          {required && <span className={styles["select-required"]}> *</span>}
        </label>
      )}

      <div className={styles["select-control"]} ref={controlRef}>
        <button
          ref={triggerRef}
          id={selectId}
          type="button"
          data-select-trigger
          className={`${styles["select-trigger"]} ${isOpen ? styles["select-trigger-open"] : ""}`}
          onClick={handleToggle}
          disabled={loading}
          aria-busy={loading || undefined}
          aria-disabled={readOnly || loading || undefined}
          aria-haspopup={multiple ? undefined : "listbox"}
          aria-expanded={isOpen}
          aria-controls={isOpen ? `${selectId}-options` : undefined}
          aria-label={label || placeholder}
          onKeyDown={(event) => {
            // Select đóng: để ↑/↓ nổi lên form -> chuyển trường
            if (!isOpen) return;

            // Select mở mà focus còn ở trigger: đưa focus vào danh sách
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              optionRefs.current[
                event.key === "ArrowDown" ? 0 : options.length - 1
              ]?.focus();
            }
          }}
        >
          <span
            className={`${styles["select-value"]} ${!displayValue ? styles["select-placeholder"] : ""}`}
          >
            {displayValue || (readOnly ? "-" : placeholder)}
          </span>

          {loading ? (
            <span className={styles["select-spinner"]} aria-hidden="true" />
          ) : (
            <span
              className={`${styles["select-arrow"]} ${isOpen ? styles["select-arrow-open"] : ""}`}
              aria-hidden="true"
            />
          )}
        </button>

        {/* Dropdown tùy chỉnh cho cả hai chế độ */}
        {isOpen && (
          <div
            id={`${selectId}-options`}
            data-select-dropdown
            className={`${styles["select-options"]} ${openUp ? styles["select-options-up"] : ""}`}
            role={multiple ? "group" : "listbox"}
            aria-label={label || placeholder}
          >
            {options.map((option, index) => {
              const isSelected = selectedValues.includes(option.value);
              const optionDisabled = readOnly || Boolean(option.disabled);

              if (multiple) {
                return (
                  <div
                    key={option.value}
                    ref={(element) => {
                      optionRefs.current[index] =
                        element?.querySelector<HTMLInputElement>(
                          'input[type="checkbox"]',
                        ) ?? null;
                    }}
                    onKeyDown={(event) => handleOptionKeyDown(event, index)}
                  >
                    <Checkbox
                      id={`${selectId}-option-${index}`}
                      label={option.label}
                      value={option.value}
                      checked={isSelected}
                      disabled={optionDisabled}
                      onChange={() => handleSelect(option.value)}
                      className={`${styles["select-option"]} ${styles["select-option-multiple"]} ${isSelected ? styles["select-option-selected"] : ""}`}
                    />
                  </div>
                );
              }

              return (
                <button
                  key={option.value}
                  ref={(element) => {
                    optionRefs.current[index] = element;
                  }}
                  type="button"
                  disabled={Boolean(option.disabled)}
                  className={`${styles["select-option"]} ${isSelected ? styles["select-option-selected"] : ""}`}
                  role="option"
                  aria-selected={isSelected}
                  onKeyDown={(event) => handleOptionKeyDown(event, index)}
                  onClick={() => handleSelect(option.value)}
                >
                  <span className={styles["select-option-text"]}>
                    {option.label}
                  </span>
                </button>
              );
            })}

            {options.length === 0 && (
              <div className={styles["select-empty"]}>Không có lựa chọn</div>
            )}
          </div>
        )}

        {/* Lưu giá trị vào form khi có name */}
        {name &&
          (multiple ? (
            selectedValues.map((selectedValue) => (
              <input
                key={selectedValue}
                type="hidden"
                name={name}
                value={selectedValue}
                readOnly
              />
            ))
          ) : (
            <input
              type="hidden"
              name={name}
              value={selectedValues[0] || ""}
              readOnly
            />
          ))}
      </div>
    </div>
  );
};

export default Select;
