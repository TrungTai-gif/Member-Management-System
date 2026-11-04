import React, { useEffect, useId, useRef, useState } from "react";
import Checkbox from "../Checkbox/Checkbox";
import styles from "./Select.module.css";

export type SelectOption = {
  label: string;
  value: string;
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
  id,
}) => {
  const generatedId = useId();
  const selectId = id || generatedId;

  const [isOpen, setIsOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);

  const controlRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | HTMLInputElement | null)[]>([]);

  const selectedValues = Array.isArray(value) ? value : value ? [value] : [];

  const selectedOptions = options.filter((option) =>
    selectedValues.includes(option.value),
  );

  const displayValue = multiple
    ? selectedOptions.map((option) => option.label).join(", ")
    : selectedOptions[0]?.label || "";

  // Đóng dropdown khi Select ở chế độ readOnly
  useEffect(() => {
    if (readOnly) {
      setIsOpen(false);
    }
  }, [readOnly]);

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
      if (
        event.type === "scroll" &&
        event.target instanceof Node &&
        controlRef.current?.contains(event.target)
      ) {
        return;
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

  // Tự xác định hướng mở của dropdown
  const handleToggle = () => {
    if (readOnly) return;

    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();

      const dropdownHeight = Math.min(options.length * 38 + 20, 240);

      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;

      setOpenUp(spaceBelow < dropdownHeight && spaceAbove > spaceBelow);
    }

    setIsOpen((prev) => !prev);
  };

  // Chọn một giá trị hoặc nhiều giá trị
  const handleSelect = (optionValue: string) => {
    if (readOnly) return;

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

  // Điều hướng danh sách bằng bàn phím
  const handleOptionKeyDown = (
    event: React.KeyboardEvent<HTMLElement>,
    index: number,
  ) => {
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
          className={`${styles["select-trigger"]} ${isOpen ? styles["select-trigger-open"] : ""}`}
          onClick={handleToggle}
          aria-disabled={readOnly || undefined}
          aria-haspopup={multiple ? undefined : "listbox"}
          aria-expanded={isOpen}
          aria-controls={isOpen ? `${selectId}-options` : undefined}
          aria-label={label || placeholder}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              if (readOnly) return;

              event.preventDefault();

              if (!isOpen) {
                handleToggle();
              }
            }
          }}
        >
          <span
            className={`${styles["select-value"]} ${!displayValue ? styles["select-placeholder"] : ""}`}
          >
            {displayValue || (readOnly ? "-" : placeholder)}
          </span>

          <span
            className={`${styles["select-arrow"]} ${isOpen ? styles["select-arrow-open"] : ""}`}
            aria-hidden="true"
          />
        </button>

        {/* Dropdown tùy chỉnh cho cả hai chế độ */}
        {isOpen && (
          <div
            id={`${selectId}-options`}
            className={`${styles["select-options"]} ${openUp ? styles["select-options-up"] : ""}`}
            role={multiple ? "group" : "listbox"}
            aria-label={label || placeholder}
          >
            {options.map((option, index) => {
              const isSelected = selectedValues.includes(option.value);

              if (multiple) {
                return (
                  <div
                    key={option.value}
                    ref={(element) => {
                      optionRefs.current[index] =
                        element?.querySelector<HTMLInputElement>('input[type="checkbox"]') ?? null;
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleSelect(option.value);
                      } else {
                        handleOptionKeyDown(event, index);
                      }
                    }}
                  >
                    <Checkbox
                      id={`${selectId}-option-${index}`}
                      label={option.label}
                      value={option.value}
                      checked={isSelected}
                      disabled={readOnly}
                      onChange={() => handleSelect(option.value)}
                      className={`${styles["select-option"]} ${isSelected ? styles["select-option-selected"] : ""}`}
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
                  className={`${styles["select-option"]} ${isSelected ? styles["select-option-selected"] : ""}`}
                  role="option"
                  aria-selected={isSelected}
                  onKeyDown={(event) => handleOptionKeyDown(event, index)}
                  onClick={() => handleSelect(option.value)}
                >
                  <span className={styles["select-option-text"]}>{option.label}</span>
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
