import { useId, useState, useRef, useEffect } from "react";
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

  const selectedOption = options.find((o) => o.value === value);
  const displayLabel = selectedOption?.label ?? options[0]?.label ?? "";

  const isActive = Boolean(
    value && (options.length === 0 || value !== options[0].value),
  );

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
          id={selectId}
          type="button"
          className={styles["filter-select"]}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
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
              <li key={`${opt.value}-${opt.label}-${index}`} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={value === opt.value}
                  className={`${styles["filter-option"]} ${
                    value === opt.value ? styles.selected : ""
                  }`}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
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
