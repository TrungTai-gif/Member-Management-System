import { useState } from "react";

import Eye from "../../../assets/icons/Eye.svg";
import EyeOff from "../../../assets/icons/EyeOff.svg";

import styles from "./AdminPassword.module.css";

type AdminPasswordProps = {
  id: string;
  name: string;
  label: string;
  value: string;
  placeholder: string;
  required?: boolean;
  error?: string;
  onChange: (value: string) => void;
};

function AdminPassword({
  id,
  name,
  label,
  value,
  placeholder,
  required,
  error,
  onChange,
}: AdminPasswordProps) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;

  const togglePassword = () => {
    setVisible((current) => !current);
  };

  return (
    <div className={styles.passwordRow}>
      <label className={styles.passwordLabel} htmlFor={id}>
        {label}
        {required && (
          <span className={styles.passwordRequired} aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>

      <div className={styles.passwordControl}>
        <div className={styles.passwordInputWrap}>
          <input
            id={id}
            name={name}
            className={`${styles.passwordInput} ${
              error ? styles.passwordInputError : ""
            }`}
            type={visible ? "text" : "password"}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            aria-required={required || undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            autoComplete="new-password"
          />

          <button
            type="button"
            className={styles.passwordToggle}
            onClick={togglePassword}
            aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            title={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          >
            <img src={visible ? Eye : EyeOff} alt="" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <span id={errorId} className={styles.errorMessage} role="alert">
            {error}
          </span>
        )}
      </div>
    </div>
  );
}

export default AdminPassword;
