
import { useId, useState, useRef, useEffect } from "react";
import styles from "./Filter.module.css";
import Down from "../../assets/icons/Down.svg";

interface FilterProps {
  filters: string[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  className?: string;
}

const Filter = ({
  filters,
  value,
  onChange,
  label,
  className = "",
}: FilterProps) => {
  const selectId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const isActive = filters.length > 0 && value !== filters[0];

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
        className={`${styles["filter-select-wrapper"]} ${isActive ? styles["is-active"] : ""} ${isOpen ? styles["is-open"] : ""}`}
      >
        <button
          id={selectId}
          type="button"
          className={styles["filter-select"]}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
        >
          <span className={styles["filter-select-value"]}>{value}</span>

          <img
            src={Down}
            className={styles["filter-icon"]}
            alt=""
            aria-hidden="true"
          />
        </button>

        {isOpen && (
          <ul className={styles["filter-options"]} role="listbox">
            {filters.map((filter) => (
              <li key={filter} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={value === filter}
                  className={`${styles["filter-option"]} ${value === filter ? styles.selected : ""}`}
                  onClick={() => {
                    onChange(filter);
                    setIsOpen(false);
                  }}
                >
                  {filter}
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
