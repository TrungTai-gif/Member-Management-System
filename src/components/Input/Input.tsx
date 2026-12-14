import React, { useId, useRef } from "react";
import styles from "./Input.module.css";
import CalendarIcon from "../../assets/icons/Calendar.svg";

export type InputProps = {
  value?: string | number;
  defaultValue?: string | number;
  onChange: (value: string) => void;
  inputRef?: React.Ref<HTMLInputElement>;
  type?: React.HTMLInputTypeAttribute;
  name?: string;
  id?: string;
  label?: string;
  "aria-labelledby"?: string;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  className?: string;
  position?: "left" | "top";
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  max?: string;
};

// Chuyển YYYY-MM-DD sang DD/MM/YYYY để hiển thị
const formatDateToDisplay = (value: string): string => {
  if (!value) return "";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return value;
  const parts = value.slice(0, 10).split("-");
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return value;
};

/* Hiển thị ô nhập có nhãn liên kết truy cập được và giữ API onChange hiện có. */
const Input = ({
  value,
  defaultValue,
  onChange,
  inputRef,
  type = "text",
  name,
  id,
  label,
  "aria-labelledby": ariaLabelledBy,
  placeholder,
  required = false,
  readOnly = false,
  error,
  className = "",
  position = "left",
  onKeyDown,
  autoComplete,
  inputMode,
  max,
}: InputProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const labelId = `${inputId}-label`;
  const labelledBy = ariaLabelledBy ?? (label ? labelId : undefined);
  const errorId = error ? `${inputId}-error` : undefined;

  const isDate = type === "date";
  const isReadOnlyBox = !isDate && readOnly && type !== "password";
  const resolvedInputMode =
    inputMode ??
    (type === "number" ? "numeric" : type === "tel" ? "tel" : undefined);
  const resolvedAutoComplete =
    autoComplete ??
    (type === "password"
      ? "new-password"
      : type === "email"
        ? "email"
        : type === "tel"
          ? "tel"
          : "off");
  const strValue = String(value ?? "");

  const displayText = isDate ? formatDateToDisplay(strValue) : "";
  const nativeDateRef = useRef<HTMLInputElement>(null);

  const handleOpenPicker = () => {
    if (readOnly || !nativeDateRef.current) return;
    // iOS mở lịch theo focus, kể cả khi showPicker tồn tại nhưng không hoạt động.
    nativeDateRef.current.focus();
    try {
      if (typeof nativeDateRef.current.showPicker === "function") {
        nativeDateRef.current.showPicker();
      } else {
        nativeDateRef.current.focus();
        nativeDateRef.current.click();
      }
    } catch {
      nativeDateRef.current.focus();
    }
  };

  // Giữ callback của caller và các phím điều hướng/copy mặc định.
  const handleDateKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (event) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || readOnly || event.nativeEvent.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      onChange("");
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleOpenPicker();
    } else if (event.key.length === 1) {
      event.preventDefault();
    }
  };

  return (
    <div
      className={`${styles["input-field"]} ${
        styles[`input-position-${position}`]
      } ${className}`}
    >
      {label &&
        (isReadOnlyBox ? (
          <span id={labelId} className={styles["input-label"]}>
            {label}
            {required && <span className={styles["input-required"]}> *</span>}
          </span>
        ) : (
          <label
            id={labelId}
            className={styles["input-label"]}
            htmlFor={inputId}
          >
            {label}
            {required && <span className={styles["input-required"]}> *</span>}
          </label>
        ))}

      <div className={styles["input-control"]}>
        {isDate ? (
          <div className={styles["input-date-wrapper"]}>
            {/* Input date ẩn để hỗ trợ bật popup lịch */}
            <input
              ref={nativeDateRef}
              id={`${inputId}-native`}
              type="date"
              tabIndex={-1}
              autoComplete="off"
              value={strValue}
              max={max}
              disabled={readOnly}
              aria-labelledby={labelledBy}
              aria-label={labelledBy ? undefined : placeholder || "Chọn ngày"}
              aria-describedby={errorId}
              aria-invalid={Boolean(error)}
              className={styles["input-native-date"]}
              onChange={(event) => onChange(event.target.value)}
            />

            {/* Ô hiển thị DD/MM/YYYY; giá trị do form cha quản lý. */}
            <input
              id={inputId}
              type="text"
              name={name}
              value={displayText}
              placeholder={readOnly ? "-" : placeholder || "dd/mm/yyyy"}
              required={required}
              readOnly={readOnly}
              aria-labelledby={labelledBy}
              aria-invalid={Boolean(error)}
              aria-describedby={errorId}
              inputMode="none"
              autoComplete="off"
              className={`${styles["input-element"]} ${
                styles["input-element-date"]
              } ${error ? styles["input-error"] : ""} ${
                displayText ? styles["input-filled"] : ""
              }`}
              onClick={handleOpenPicker}
              onChange={() => {}}
              onKeyDown={handleDateKeyDown}
            />

            {!readOnly && (
              <button
                type="button"
                className={styles["input-date-button"]}
                onClick={handleOpenPicker}
                tabIndex={-1}
                aria-label="Chọn ngày"
              >
                <img src={CalendarIcon} alt="" />
              </button>
            )}
          </div>
        ) : isReadOnlyBox ? (
          <div
            id={inputId}
            role="textbox"
            tabIndex={0}
            aria-readonly="true"
            aria-labelledby={labelledBy}
            className={`${styles["input-element"]} ${styles["input-readonly"]} ${
              error ? styles["input-error"] : ""
            } ${strValue ? styles["input-filled"] : ""}`}
          >
            {strValue || "-"}
          </div>
        ) : (
          <input
            ref={inputRef}
            className={`${styles["input-element"]} ${
              error ? styles["input-error"] : ""
            } ${value ? styles["input-filled"] : ""}`}
            id={inputId}
            type={type}
            name={name}
            {...(value !== undefined ? { value } : { defaultValue: defaultValue ?? "" })}
            placeholder={readOnly ? "-" : placeholder}
            required={required}
            readOnly={readOnly}
            aria-labelledby={labelledBy}
            aria-invalid={Boolean(error)}
            aria-describedby={errorId}
            onChange={(event) => onChange(event.target.value)}
            spellCheck={false}
            onKeyDown={onKeyDown}
            autoComplete={resolvedAutoComplete}
            inputMode={resolvedInputMode}
            max={max}
          />
        )}

        {error && (
          <span id={errorId} className={styles["input-error-message"]} role="alert">{error}</span>
        )}
      </div>
    </div>
  );
};

export default Input;
