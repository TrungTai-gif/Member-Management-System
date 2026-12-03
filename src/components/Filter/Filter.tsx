import { useId, useState, useRef, useEffect, type KeyboardEvent } from "react";
import styles from "./Filter.module.css";
import Down from "../../assets/icons/Down.svg";

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterProps {
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  className?: string;
}

// Component bộ lọc dropdown lựa chọn theo FilterOption.
const Filter = ({
  options,
  value,
  onChange,
  label,
  className = "",
}: FilterProps) => {
  const selectId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<"ArrowDown" | "ArrowUp" | null>(null);

  const selectedOption = options.find((o) => o.value === value);
  const displayLabel = selectedOption?.label ?? options[0]?.label ?? "";

  const isActive = Boolean(
    value && (options.length === 0 || value !== options[0].value),
  );

  useEffect(() => {
    if (!isOpen || !pendingFocus.current) return;
    const buttons = wrapperRef.current?.querySelectorAll<HTMLButtonElement>(
      '[role="option"]',
    );
    const index = pendingFocus.current === "ArrowUp" ? (buttons?.length ?? 0) - 1 : 0;
    buttons?.[index]?.focus();
    pendingFocus.current = null;
  }, [isOpen]);

  // Điều hướng chỉ đổi focus; lựa chọn được xác nhận bằng Enter/Space hoặc click.
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
      triggerRef.current?.focus();
      return;
    }

    const isTrigger = event.currentTarget === triggerRef.current;
    if (
      !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) ||
      (isTrigger && (event.key === "Home" || event.key === "End"))
    ) return;

    event.preventDefault();
    if (!isOpen) {
      pendingFocus.current = event.key === "ArrowUp" ? "ArrowUp" : "ArrowDown";
      setIsOpen(true);
      return;
    }

    const buttons = Array.from(
      wrapperRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [],
    );
    const currentIndex = buttons.indexOf(event.currentTarget);
    const nextIndex = event.key === "Home" ? 0
      : event.key === "End" ? buttons.length - 1
      : isTrigger ? (event.key === "ArrowUp" ? buttons.length - 1 : 0)
      : currentIndex + (event.key === "ArrowUp" ? -1 : 1);
    buttons[Math.max(0, Math.min(nextIndex, buttons.length - 1))]?.focus();
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className={`${styles["filter-wrapper"]} ${className}`}>
      {label && (
        <label className={styles["filter-label"]} htmlFor={selectId}>
          {label}
        </label>
      )}

      <div
        ref={wrapperRef}
        className={`${styles["filter-select-wrapper"]} ${
          isActive ? styles["is-active"] : ""
        } ${isOpen ? styles["is-open"] : ""}`}
      >
        <button
          ref={triggerRef}
          id={selectId}
          type="button"
          className={styles["filter-select"]}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          onKeyDown={handleKeyDown}
        >
          <span className={styles["filter-select-value"]}>{displayLabel}</span>

          <img
            src={Down}
            className={styles["filter-icon"]}
            alt=""
            aria-hidden="true"
          />
        </button>

        {isOpen && (
          <ul className={styles["filter-options"]} role="listbox">
            {options.map((opt, index) => (
              <li
                key={`${opt.value}-${opt.label}-${index}`}
                role="presentation"
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={value === opt.value}
                  onKeyDown={handleKeyDown}
                  className={`${styles["filter-option"]} ${
                    value === opt.value ? styles.selected : ""
                  }`}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                    triggerRef.current?.focus();
                  }}
                >
                  {opt.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default Filter;
