
import { useEffect, useId, useRef, type ChangeEvent } from "react";
import styles from "./Checkbox.module.css";
import Check from "../../assets/icons/u_check.svg";

export interface CheckboxProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  label?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
  required?: boolean;
  className?: string;
  id?: string;
  indeterminate?: boolean;
  error?: string;
}

function Checkbox({
  checked,
  defaultChecked,
  onChange,
  label,
  disabled = false,
  name,
  value,
  required = false,
  className = "",
  id,
  indeterminate = false,
  error,
}: CheckboxProps) {
  const generatedId = useId();
  const generatedErrorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const inputId = id ?? generatedId;
  const errorId = error ? `${generatedErrorId}-error` : undefined;

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  const checkboxClassName = [
    styles.checkbox,
    disabled ? styles["checkbox--disabled"] : "",
    indeterminate ? styles["checkbox--indeterminate"] : "",
    error ? styles["checkbox--error"] : "",
  ]
    .filter(Boolean)
    .join(" ");

  const fieldClassName = [
    styles["checkbox-field"],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={fieldClassName}>
      <label className={checkboxClassName} htmlFor={inputId}>
        <span className={styles.checkbox__box}>
          <input
            ref={inputRef}
            className={styles.checkbox__input}
            type="checkbox"
            id={inputId}
            name={name}
            value={value}
            checked={checked}
            defaultChecked={
              checked === undefined ? defaultChecked : undefined
            }
            disabled={disabled}
            required={required}
            onChange={onChange}
            aria-invalid={error ? true : undefined}
            aria-describedby={errorId}
          />

          <img
            className={styles.checkbox__check}
            src={Check}
            alt=""
            aria-hidden="true"
          />

          <span
            className={styles.checkbox__indeterminate}
            aria-hidden="true"
          />
        </span>

        {label && (
          <span className={styles.checkbox__label}>
            {label}
          </span>
        )}
      </label>

      {error && (
        <span
          id={errorId}
          className={styles.checkbox__error}
          role="alert"
        >
          {error}
        </span>
      )}
    </div>
  );
}

export default Checkbox;
