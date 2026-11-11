import React, {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import styles from "./Input.module.css";
import CalendarIcon from "../../assets/icons/Calendar.svg";

export type InputProps = {
  value: string | number;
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

// Kiểm tra tính hợp lệ của ngày và trả về chuỗi YYYY-MM-DD
// const isValidDate = (day: string, month: string, year: string): string => {
//   const d = Number(day);
//   const m = Number(month);
//   const y = Number(year);
//   if (y < 1000 || y > 9999 || m < 1 || m > 12 || d < 1 || d > 31) return "";
//   const dateObj = new Date(0);
//   dateObj.setFullYear(y, m - 1, d);
//   if (
//     dateObj.getFullYear() !== y ||
//     dateObj.getMonth() !== m - 1 ||
//     dateObj.getDate() !== d
//   ) {
//     return "";
//   }
//   return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
// };

// Phân tích chuỗi người dùng nhập sang YYYY-MM-DD
// const parseDisplayToIso = (value: string): string => {
//   // Dạng dd/mm/yyyy hoặc d/m/yyyy
//   const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
//   if (match) {
//     return isValidDate(match[1], match[2], match[3]);
//   }
//   // Dạng 8 chữ số liền nhau: ddmmyyyy
//   const digitsOnly = value.replace(/\D/g, "");
//   if (digitsOnly.length === 8) {
//     return isValidDate(
//       digitsOnly.slice(0, 2),
//       digitsOnly.slice(2, 4),
//       digitsOnly.slice(4, 8)
//     );
//   }
//   return "";
// };

// Tự động chuẩn hóa khi người dùng rời khỏi ô nhập (onBlur)
// const formatOnBlur = (raw: string): { display: string; iso: string } => {
//   if (!raw.trim()) return { display: "", iso: "" };
//   const digitsOnly = raw.replace(/\D/g, "");
//   if (digitsOnly.length === 8) {
//     const d = digitsOnly.slice(0, 2);
//     const m = digitsOnly.slice(2, 4);
//     const y = digitsOnly.slice(4, 8);
//     const iso = isValidDate(d, m, y);
//     if (iso) {
//       return { display: `${d}/${m}/${y}`, iso };
//     }
//   }
//   const match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
//   if (match) {
//     const d = match[1].padStart(2, "0");
//     const m = match[2].padStart(2, "0");
//     const y = match[3];
//     const iso = isValidDate(d, m, y);
//     if (iso) {
//       return { display: `${d}/${m}/${y}`, iso };
//     }
//   }
//   return { display: raw, iso: parseDisplayToIso(raw) };
// };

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
  max,
}: InputProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const isDate = type === "date";
  const strValue = String(value ?? "");

  const [displayText, setDisplayText] = useState(() =>
    isDate ? formatDateToDisplay(strValue) : ""
  );
  const nativeDateRef = useRef<HTMLInputElement>(null);
  const lastEmittedIso = useRef(strValue);

  // Chỉ đồng bộ khi prop value từ bên ngoài thay đổi (load API, form reset)
  useEffect(() => {
    if (isDate) {
      if (strValue !== lastEmittedIso.current) {
        setDisplayText(formatDateToDisplay(strValue));
        lastEmittedIso.current = strValue;
      }
    }
  }, [strValue, isDate]);

  // Xử lý khi người dùng gõ vào ô text:
  // KHÔNG tự động chèn dấu "/" giữa chừng để tránh xung đột với Unikey/bộ gõ tiếng Việt
  // const handleDateTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  //   const raw = e.target.value;
  //   const sanitized = raw.replace(/[^0-9/]/g, "").slice(0, 10);
  //   setDisplayText(sanitized);

  //   const isoDate = parseDisplayToIso(sanitized);
  //   lastEmittedIso.current = isoDate;
  //   onChange(isoDate);
  // };

  // Chuẩn hóa định dạng khi người dùng click ra ngoài ô nhập
  // const handleBlur = () => {
  //   if (!isDate) return;
  //   const { display, iso } = formatOnBlur(displayText);
  //   if (display !== displayText) {
  //     setDisplayText(display);
  //   }
  //   if (iso !== lastEmittedIso.current) {
  //     lastEmittedIso.current = iso;
  //     onChange(iso);
  //   }
  // };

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

  return (
    <div
      className={`${styles["input-field"]} ${styles[`input-position-${position}`]
        } ${className}`}
    >
      {label && (
        <label className={styles["input-label"]} htmlFor={inputId}>
          {label}
          {required && <span className={styles["input-required"]}> *</span>}
        </label>
      )}

      <div className={styles["input-control"]}>
        {isDate ? (
          <div className={styles["input-date-wrapper"]}>
            {/* Input date ẩn để hỗ trợ bật popup lịch */}
            <input
              ref={nativeDateRef}
              type="date"
              tabIndex={-1}
              value={strValue}
              max={max}
              disabled={readOnly}
              className={styles["input-native-date"]}
              onChange={(e) => {
                const date = e.target.value;
                if (date) {
                  const display = formatDateToDisplay(date);
                  setDisplayText(display);
                  lastEmittedIso.current = date;
                  onChange(date);
                }
              }}
            />

            {/* Input hiển thị dd/mm/yyyy - gõ số tự do, không bị Unikey can thiệp */}
            <input
              id={inputId}
              type="text"
              name={name}
              value={readOnly && !displayText ? "-" : displayText}
              placeholder={readOnly ? "-" : placeholder || "dd/mm/yyyy"}
              required={required}
              readOnly={readOnly}
              aria-invalid={Boolean(error)}
              inputMode="none"
              autoComplete="off"
              className={`${styles["input-element"]} ${styles["input-element-date"]
                } ${error ? styles["input-error"] : ""} ${displayText ? styles["input-filled"] : ""
                }`}
              onClick={handleOpenPicker}
              onChange={() => { }}
              onKeyDown={(e) => {
                if (readOnly) return;
                if (e.key === "Backspace" || e.key === "Delete") {
                  setDisplayText("");
                  lastEmittedIso.current = "";
                  onChange("");
                  return;
                }
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleOpenPicker();
                  return;
                }
                if (e.key !== "Tab" && e.key !== "Escape") {
                  e.preventDefault();
                }
                if (onKeyDown) onKeyDown(e);
              }}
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
        ) : (
          <input
            className={`${styles["input-element"]} ${error ? styles["input-error"] : ""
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
            max={max}
          />
        )}

        {error && (
          <span className={styles["input-error-message"]}>{error}</span>
        )}
      </div>
    </div>
  );
};

export default Input;
