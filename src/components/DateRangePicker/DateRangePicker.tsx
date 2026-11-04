import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Calendar from "../../assets/icons/Calendar.svg";
import arrowRight from "../../assets/icons/arrow-right.svg";
import styles from "./DateRangePicker.module.css";

export type DateRangeValue = { startDate: string; endDate: string };

export type DateRangePickerProps = {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
};

const formatDate = (value: string) => {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
};

// Chuyen ngay DD/MM/YYYY sang YYYY-MM-DD neu hop le
const parseDateInput = (value: string): string | null => {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(0);
  date.setFullYear(Number(year), Number(month) - 1, Number(day));
  if (
    Number(year) < 1 ||
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) return null;
  return `${year}-${month}-${day}`;
};

const formatDraft = (raw: string) => {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  return digits.slice(0, 2) + (digits.length >= 2 ? "/" : "") +
    digits.slice(2, 4) + (digits.length >= 4 ? "/" : "") + digits.slice(4);
};

type DateFieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  label: string;
  min?: string;
  max?: string;
  disabled: boolean;
};

const DateField = ({ id, value, onChange, label, min, max, disabled }: DateFieldProps) => {
  const [text, setText] = useState(() => formatDate(value));
  const [touched, setTouched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const nativeRef = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const emittedValue = useRef(value);
  const pendingCaret = useRef<number | null>(null);
  const parsed = parseDateInput(text);
  const error = !text ? "" : !parsed
    ? "Ngày không hợp lệ (DD/MM/YYYY)"
    : (min && parsed < min) || (max && parsed > max)
      ? "Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc"
      : "";
  const showError = Boolean(error && (touched || text.length === 10));

  useEffect(() => {
    if (value !== emittedValue.current) {
      setText(formatDate(value));
      setTouched(false);
      emittedValue.current = value;
    }
  }, [value]);

  useLayoutEffect(() => {
    if (pendingCaret.current !== null) {
      inputRef.current?.setSelectionRange(pendingCaret.current, pendingCaret.current);
      pendingCaret.current = null;
    }
  });

  const updateText = (raw: string, caret: number) => {
    const formatted = formatDraft(raw);
    const digitsBeforeCaret = raw.slice(0, caret).replace(/\D/g, "").length;
    let position = 0;
    let count = 0;
    while (position < formatted.length && count < digitsBeforeCaret) {
      if (/\d/.test(formatted[position])) count++;
      position++;
    }
    if (formatted[position] === "/") position++;
    pendingCaret.current = position;
    setText(formatted);
    const date = parseDateInput(formatted);
    const nextValue = date && (!min || date >= min) && (!max || date <= max) ? date : "";
    emittedValue.current = nextValue;
    onChange(nextValue);
  };

  const openPicker = () => {
    const input = nativeRef.current;
    if (!input || disabled) return;
    try {
      if (typeof input.showPicker === "function") input.showPicker();
      else { input.focus(); input.click(); }
    } catch { input.focus(); }
  };

  return (
    <div className={styles.dateField}>
      {/* O chon ngay */}
      <div className={styles.datePicker} aria-disabled={disabled}>
        <input
          ref={nativeRef}
          type="date"
          aria-label={`Chọn ${label.toLowerCase()} bằng lịch`}
          value={value}
          min={min || undefined}
          max={max || undefined}
          disabled={disabled}
          tabIndex={-1}
          className={styles.dateNative}
          onChange={(event) => {
            const date = event.target.value;
            if (date && ((min && date < min) || (max && date > max))) return;
            emittedValue.current = date;
            setText(formatDate(date));
            setTouched(false);
            onChange(date);
          }}
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          value={text}
          aria-label={label}
          aria-invalid={showError}
          aria-describedby={showError ? `${id}-error` : undefined}
          placeholder="DD/MM/YYYY"
          disabled={disabled}
          autoComplete="off"
          inputMode="numeric"
          className={styles.dateText}
          onChange={(event) => {
            if (composing.current) setText(event.target.value);
            else updateText(event.target.value, event.target.selectionStart ?? event.target.value.length);
          }}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={(event) => {
            composing.current = false;
            updateText(event.currentTarget.value, event.currentTarget.selectionStart ?? event.currentTarget.value.length);
          }}
          onBlur={() => setTouched(true)}
          onKeyDown={(event) => {
            const input = event.currentTarget;
            const caret = input.selectionStart ?? 0;
            if (!composing.current && event.key === "Backspace" && caret === input.selectionEnd && text[caret - 1] === "/") {
              event.preventDefault();
              updateText(text.slice(0, caret - 2) + text.slice(caret), Math.max(0, caret - 2));
            }
          }}
        />
        <button type="button" className={styles.calendarButton} onClick={openPicker} disabled={disabled} aria-label={`Mở lịch ${label.toLowerCase()}`}>
          <img src={Calendar} alt="" className={styles.dateIcon} />
        </button>
      </div>
      {showError && <span id={`${id}-error`} role="alert" className={styles.error}>{error}</span>}
    </div>
  );
};

const DateRangePicker = ({ value, onChange, label = "Thời gian", disabled = false, className = "" }: DateRangePickerProps) => {
  const id = useId();
  return (
    <div className={`${styles.dateFilter} ${className}`} role="group" aria-labelledby={`${id}-label`}>
      <label id={`${id}-label`} htmlFor={`${id}-start`} className={styles.dateFilterLabel}>{label}</label>
      <div className={styles.dateRange}>
        {["startDate", "endDate"].map((key, index) => (
          <Fragment key={key}>
            {index === 1 && <img src={arrowRight} alt="" className={styles.dateArrow} />}
            <DateField
              id={`${id}-${index === 0 ? "start" : "end"}`}
              label={index === 0 ? "Từ ngày" : "Đến ngày"}
              value={index === 0 ? value.startDate : value.endDate}
              max={index === 0 ? value.endDate : undefined}
              min={index === 1 ? value.startDate : undefined}
              disabled={disabled}
              onChange={(date) => onChange({ ...value, [key]: date })}
            />
          </Fragment>
        ))}
      </div>
    </div>
  );
};

export default DateRangePicker;
