import React, { useId } from "react";
import styles from "./Radio.module.css";

export type RadioOption = {
  label: string;
  value: string;
};

export type RadioProps = {
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
  name: string;
  label?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  className?: string;
};

const Radio = ({
  options,
  value,
  onChange,
  name,
  label,
  required = false,
  readOnly = false,
  error,
  className = "",
}: RadioProps) => {
  const groupId = useId();
  const errorId = error ? `${groupId}-error` : undefined;
  const handleChange = (optionValue: string) => {
    if (readOnly) return;
    onChange(optionValue);
  };

  return (
    <fieldset
      className={`${styles["radio-field"]} ${
        !label ? styles["radio-field--no-label"] : ""
      } ${className}`}
    >
      {label && (
        <legend id={`${groupId}-label`} className={styles["radio-label"]}>
          {label}
          {required && <span className={styles["radio-required"]}> *</span>}
        </legend>
      )}

      <div className={styles["radio-control"]}>
        <div
          className={styles["radio-options"]}
          role="radiogroup"
          aria-labelledby={label ? `${groupId}-label` : undefined}
          aria-describedby={errorId}
          aria-readonly={readOnly || undefined}
          aria-invalid={Boolean(error)}
        >
          {options.map((option) => (
            <label
              className={`${styles["radio-option"]} ${
                readOnly ? styles["radio-option--readonly"] : ""
              }`}
              key={option.value}
            >
              <input
                className={styles["radio-input"]}
                type="radio"
                name={name}
                value={option.value}
                checked={value === option.value}
                required={required}
                aria-describedby={errorId}
                onClick={(e) => {
                  if (readOnly) e.preventDefault();
                }}
                onChange={() => handleChange(option.value)}
              />

              <span className={styles["radio-circle"]} aria-hidden="true" />

              <span className={styles["radio-option-label"]}>
                {option.label}
              </span>
            </label>
          ))}
        </div>

        {error && (
          <span id={errorId} className={styles["radio-error"]} role="alert">
            {error}
          </span>
        )}
      </div>
    </fieldset>
  );
};

export default Radio;
