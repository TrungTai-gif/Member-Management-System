import type { ChangeEvent } from "react";
import styles from "./Checkbox.module.css";

export interface CheckboxProps {
  checked?: boolean;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  defaultChecked?: boolean;
  label?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
  required?: boolean;
  className?: string;
  id?: string;
}

function Checkbox({
  checked,
  onChange,
  defaultChecked,
  label,
  disabled = false,
  name,
  value,
  required = false,
  className = "",
  id,
}: CheckboxProps) {
  return (
    <label
      className={`${styles.checkbox} ${disabled ? styles["checkbox--disabled"] : ""} ${className}`}
      htmlFor={id}
    >
      <input
        className={styles.checkbox__input}
        type="checkbox"
        id={id}
        name={name}
        value={value}
        checked={checked}
        defaultChecked={defaultChecked}
        disabled={disabled}
        required={required}
        onChange={onChange}
      />

      {label && <span className={styles.checkbox__label}>{label}</span>}
    </label>
  );
}

export default Checkbox;