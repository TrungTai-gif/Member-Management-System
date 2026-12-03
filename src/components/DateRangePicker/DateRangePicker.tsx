import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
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
  )
    return null;
  return `${year}-${month}-${day}`;
};

const formatDraft = (raw: string) => {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  return (
    digits.slice(0, 2) +
    (digits.length >= 2 ? "/" : "") +
    digits.slice(2, 4) +
    (digits.length >= 4 ? "/" : "") +
    digits.slice(4)
  );
};

type DateFieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  label: string;
  min?: string;
  max?: string;
  disabled: boolean;
  calendarId: string;
  expanded: boolean;
  onOpen: () => void;
  resetKey: number;
};

const DateField = ({
  id,
  value,
  onChange,
  label,
  min,
  max,
  disabled,
  calendarId,
  expanded,
  onOpen,
  resetKey,
}: DateFieldProps) => {
  const [text, setText] = useState(() => formatDate(value));
  const [touched, setTouched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const emittedValue = useRef(value);
  const lastReset = useRef(resetKey);
  const pendingCaret = useRef<number | null>(null);
  const parsed = parseDateInput(text);
  const error = !text
    ? ""
    : !parsed
      ? "Ngày không hợp lệ (DD/MM/YYYY)"
      : (min && parsed < min) || (max && parsed > max)
        ? "Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc"
        : "";
  const showError = Boolean(error && (touched || text.length === 10));

  useEffect(() => {
    if (value !== emittedValue.current || resetKey !== lastReset.current) {
      setText(formatDate(value));
      setTouched(false);
      emittedValue.current = value;
      lastReset.current = resetKey;
    }
  }, [value, resetKey]);

  useLayoutEffect(() => {
    if (pendingCaret.current !== null) {
      inputRef.current?.setSelectionRange(
        pendingCaret.current,
        pendingCaret.current,
      );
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
    const nextValue =
      date && (!min || date >= min) && (!max || date <= max) ? date : "";
    emittedValue.current = nextValue;
    onChange(nextValue);
  };

  return (
    <div className={styles.dateField}>
      {/* O chon ngay */}
      <div className={styles.datePicker} aria-disabled={disabled}>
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
            else
              updateText(
                event.target.value,
                event.target.selectionStart ?? event.target.value.length,
              );
          }}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={(event) => {
            composing.current = false;
            updateText(
              event.currentTarget.value,
              event.currentTarget.selectionStart ??
                event.currentTarget.value.length,
            );
          }}
          onBlur={() => setTouched(true)}
          onKeyDown={(event) => {
            if (event.altKey && event.key === "ArrowDown") {
              event.preventDefault();
              onOpen();
              return;
            }
            const input = event.currentTarget;
            const caret = input.selectionStart ?? 0;
            if (
              !composing.current &&
              event.key === "Backspace" &&
              caret === input.selectionEnd &&
              text[caret - 1] === "/"
            ) {
              event.preventDefault();
              updateText(
                text.slice(0, caret - 2) + text.slice(caret),
                Math.max(0, caret - 2),
              );
            }
          }}
        />
        <button
          type="button"
          className={styles.calendarButton}
          onClick={onOpen}
          disabled={disabled}
          aria-label={`Mở lịch ${label.toLowerCase()}`}
          aria-haspopup="dialog"
          aria-expanded={expanded}
          aria-controls={expanded ? calendarId : undefined}
        >
          <img src={Calendar} alt="" className={styles.dateIcon} />
        </button>
      </div>
      {showError && (
        <span id={`${id}-error`} role="alert" className={styles.error}>
          {error}
        </span>
      )}
    </div>
  );
};

const toDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);
  return date;
};

// Dùng ngày địa phương để khoảng ngày không bị lệch bởi múi giờ hoặc DST.
const toDateValue = (date: Date) =>
  `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const monthLabel = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
});
const weekdays = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const DateRangePicker = ({
  value,
  onChange,
  label = "Thời gian",
  disabled = false,
  className = "",
}: DateRangePickerProps) => {
  const id = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [activeField, setActiveField] =
    useState<keyof DateRangeValue>("startDate");
  const [visibleMonth, setVisibleMonth] = useState(() =>
    toDate(value.startDate || toDateValue(new Date())),
  );
  const [focusedDate, setFocusedDate] = useState("");
  const calendarId = `${id}-calendar`;

  useEffect(() => {
    if (disabled) setIsOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen)
      calendarRef.current
        ?.querySelector<HTMLButtonElement>(`[data-date="${focusedDate}"]`)
        ?.focus();
  }, [isOpen, focusedDate]);

  const openCalendar = (field: keyof DateRangeValue) => {
    if (disabled) return;
    const selected =
      value[field] ||
      value.startDate ||
      value.endDate ||
      toDateValue(new Date());
    setActiveField(field);
    setVisibleMonth(toDate(selected));
    setFocusedDate(selected);
    setIsOpen(true);
  };

  const closeCalendar = () => {
    setIsOpen(false);
    document
      .getElementById(`${id}-${activeField === "startDate" ? "start" : "end"}`)
      ?.focus();
  };

  const selectDate = (date: string) => {
    if (activeField === "startDate" || !value.startDate) {
      onChange({ startDate: date, endDate: "" });
      setActiveField("endDate");
      setFocusedDate(date);
      setVisibleMonth(toDate(date));
      return;
    }
    onChange(
      date < value.startDate
        ? { startDate: date, endDate: value.startDate }
        : { ...value, endDate: date },
    );
    closeCalendar();
  };

  const moveMonth = (offset: number, anchor = visibleMonth) => {
    const next = toDate(toDateValue(anchor));
    next.setDate(1);
    next.setMonth(next.getMonth() + offset);
    if (next.getFullYear() >= 1 && next.getFullYear() <= 9999) {
      const lastDate = new Date(next.getTime());
      lastDate.setMonth(lastDate.getMonth() + 1, 0);
      next.setDate(Math.min(anchor.getDate(), lastDate.getDate()));
      setVisibleMonth(next);
      setFocusedDate(toDateValue(next));
    }
  };

  const firstDay = toDate(toDateValue(visibleMonth));
  firstDay.setDate(1);
  const offset = (firstDay.getDay() + 6) % 7;
  const lastDay = new Date(firstDay.getTime());
  lastDay.setMonth(lastDay.getMonth() + 1, 0);
  const dayCount = Math.ceil((offset + lastDay.getDate()) / 7) * 7;
  const days = Array.from({ length: dayCount }, (_, index) => {
    const date = new Date(firstDay.getTime());
    date.setDate(1 - offset + index);
    return date;
  });
  const title = monthLabel.format(visibleMonth);

  return (
    <div
      ref={wrapperRef}
      className={`${styles.dateFilter} ${isOpen ? styles.rangeOpen : ""} ${className}`}
      role="group"
      aria-labelledby={`${id}-label`}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget as Node)
        )
          setIsOpen(false);
      }}
      onKeyDown={(event) => {
        if (isOpen && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          closeCalendar();
        }
      }}
    >
      <label
        id={`${id}-label`}
        htmlFor={`${id}-start`}
        className={styles.dateFilterLabel}
      >
        {label}
      </label>
      <div className={styles.dateRange}>
        {["startDate", "endDate"].map((key, index) => (
          <Fragment key={key}>
            {index === 1 && (
              <img src={arrowRight} alt="" className={styles.dateArrow} />
            )}
            <DateField
              id={`${id}-${index === 0 ? "start" : "end"}`}
              label={index === 0 ? "Từ ngày" : "Đến ngày"}
              value={index === 0 ? value.startDate : value.endDate}
              max={index === 0 ? value.endDate : undefined}
              min={index === 1 ? value.startDate : undefined}
              disabled={disabled}
              calendarId={calendarId}
              expanded={isOpen}
              resetKey={resetKey}
              onOpen={() => openCalendar(index === 0 ? "startDate" : "endDate")}
              onChange={(date) => onChange({ ...value, [key]: date })}
            />
          </Fragment>
        ))}
      </div>
      {isOpen && !disabled && (
        <div
          ref={calendarRef}
          id={calendarId}
          className={styles.calendar}
          role="dialog"
          aria-label={`${label}: chọn ${activeField === "startDate" ? "ngày bắt đầu" : "ngày kết thúc"}`}
        >
          <div className={styles.calendarHeader}>
            <button
              type="button"
              className={styles.monthButton}
              aria-label="Tháng trước"
              disabled={
                firstDay.getFullYear() === 1 && firstDay.getMonth() === 0
              }
              onClick={() => moveMonth(-1)}
            >
              {"\u2039"}
            </button>
            <span className={styles.calendarTitle} aria-live="polite">
              {title}
            </span>
            <button
              type="button"
              className={styles.monthButton}
              aria-label="Tháng sau"
              disabled={
                firstDay.getFullYear() === 9999 && firstDay.getMonth() === 11
              }
              onClick={() => moveMonth(1)}
            >
              {"\u203a"}
            </button>
          </div>
          <div className={styles.weekdays} aria-hidden="true">
            {weekdays.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className={styles.days}>
            {days.map((date) => {
              const dateValue = toDateValue(date);
              const start = dateValue === value.startDate;
              const end = dateValue === value.endDate;
              const inRange = Boolean(
                value.startDate &&
                value.endDate &&
                dateValue > value.startDate &&
                dateValue < value.endDate,
              );
              return (
                <div
                  key={dateValue}
                  className={
                    value.startDate &&
                    value.endDate &&
                    (start || end || inRange)
                      ? styles.dayInRange
                      : undefined
                  }
                  data-range-start={start || undefined}
                  data-range-end={end || undefined}
                >
                  <button
                    type="button"
                    data-date={dateValue}
                    className={[
                      styles.day,
                      date.getMonth() !== visibleMonth.getMonth()
                        ? styles.dayOutside
                        : "",
                      start ? styles.dayStart : "",
                      end && !start ? styles.dayEnd : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    tabIndex={dateValue === focusedDate ? 0 : -1}
                    disabled={
                      date.getFullYear() < 1 || date.getFullYear() > 9999
                    }
                    aria-label={formatDate(dateValue)}
                    aria-pressed={start || end || inRange}
                    aria-current={
                      dateValue === toDateValue(new Date()) ? "date" : undefined
                    }
                    onClick={() => selectDate(dateValue)}
                    onKeyDown={(event) => {
                      if (event.key === "PageUp" || event.key === "PageDown") {
                        event.preventDefault();
                        moveMonth(event.key === "PageUp" ? -1 : 1, date);
                        return;
                      }
                      const movement: Record<string, number> = {
                        ArrowLeft: -1,
                        ArrowRight: 1,
                        ArrowUp: -7,
                        ArrowDown: 7,
                        Home: -((date.getDay() + 6) % 7),
                        End: 6 - ((date.getDay() + 6) % 7),
                      };
                      if (!(event.key in movement)) return;
                      event.preventDefault();
                      const next = new Date(date.getTime());
                      next.setDate(next.getDate() + movement[event.key]);
                      if (next.getFullYear() < 1 || next.getFullYear() > 9999)
                        return;
                      setVisibleMonth(next);
                      setFocusedDate(toDateValue(next));
                    }}
                  >
                    {date.getDate()}
                  </button>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            className={styles.clearButton}
            aria-label="Xóa khoảng ngày"
            onClick={() => {
              onChange({ startDate: "", endDate: "" });
              // Xóa cả nội dung ngày đang nhập dở hoặc chưa hợp lệ.
              setResetKey((previous) => previous + 1);
              closeCalendar();
            }}
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
};

export default DateRangePicker;
