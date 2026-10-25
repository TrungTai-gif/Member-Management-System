import React, { useId } from "react";
import styles from "./Input.module.css";

export type InputProps = {
  value: string;
  onChange: (value: string) => void;
  type?: React.HTMLInputTypeAttribute;
  name?: string;
  id?: string;
  label?: string;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  className?: string;
  position?: "left" | "top";
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  autoComplete?: string;
};

/* Hiển thị ô nhập có nhãn liên kết truy cập được và giữ API onChange hiện có. */
const Input = ({
  value,
  onChange,
  type = "text",
  name,
  id,
  label,
  placeholder,
  required = false,
  readOnly = false,
  error,
  className = "",
  position = "left",
  onKeyDown,
  autoComplete,
}: InputProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div
      className={`${styles["input-field"]} ${
        styles[`input-position-${position}`]
      } ${className}`}
    >
      {label && (
        <label className={styles["input-label"]} htmlFor={inputId}>
          {label}
          {required && <span className={styles["input-required"]}> *</span>}
        </label>
      )}

      <div className={styles["input-control"]}>
        <input
          className={`${styles["input-element"]} ${
            error ? styles["input-error"] : ""
          } ${value ? styles["input-filled"] : ""}`}
          id={inputId}
          type={type}
          name={name}
          value={value}
          placeholder={readOnly ? "-" : placeholder}
          required={required}
          readOnly={readOnly}
          aria-invalid={Boolean(error)}
          onChange={(event) => onChange(event.target.value)}
          spellCheck={false}
          onKeyDown={onKeyDown}
          autoComplete={autoComplete}
        />

        {error && (
          <span className={styles["input-error-message"]}>{error}</span>
        )}
      </div>
    </div>
  );
};

export default Input;
