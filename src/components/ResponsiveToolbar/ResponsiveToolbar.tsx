import React, { useId, useState } from "react";
import styles from "./ResponsiveToolbar.module.css";

export type TabletToolbarLayout =
  | "single"
  | "grid-2"
  | "grid-3"
  | "grid-4"
  | "grid-5"
  | "date-and-filter"
  | "filter-and-date";

export interface ActiveFilterChip {
  key: string;
  label: string;
  valueLabel: string;
  onRemove: () => void;
}

export interface ResponsiveToolbarProps {
  filters?: React.ReactNode;
  search?: React.ReactNode;
  tabletLayout?: TabletToolbarLayout;
  activeFilters?: ActiveFilterChip[];
  onClearFilters?: () => void;
  hasFilters?: boolean;
  className?: string;
}

const layoutClassMap: Record<TabletToolbarLayout, string> = {
  single: styles.tabletSingle,
  "grid-2": styles.tabletGrid2,
  "grid-3": styles.tabletGrid3,
  "grid-4": styles.tabletGrid4,
  "grid-5": styles.tabletGrid5,
  "date-and-filter": styles.tabletDateAndFilter,
  "filter-and-date": styles.tabletFilterAndDate,
};

const ResponsiveToolbar: React.FC<ResponsiveToolbarProps> = ({
  filters,
  search,
  tabletLayout = "single",
  activeFilters = [],
  onClearFilters,
  hasFilters,
  className = "",
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const panelId = useId();

  const showFilters =
    hasFilters !== undefined ? hasFilters : Boolean(filters);
  const activeCount = activeFilters.length;

  return (
    <div
      className={`${styles.toolbar} ${layoutClassMap[tabletLayout]}${
        className ? ` ${className}` : ""
      }`}
    >
      {showFilters && (
        <div
          id={panelId}
          className={`${styles.filtersPanel}${
            mobileOpen ? ` ${styles.filtersPanelOpen}` : ""
          }`}
        >
          <div className={styles.filtersInner}>{filters}</div>
          {mobileOpen && (
            <div className={styles.mobilePanelFooter}>
              {activeCount > 0 && onClearFilters ? (
                <button
                  type="button"
                  className={styles.clearFiltersBtn}
                  onClick={onClearFilters}
                >
                  Xóa lọc
                </button>
              ) : (
                <span aria-hidden="true" />
              )}
              <button
                type="button"
                className={styles.collapseFiltersBtn}
                aria-label="Thu gọn bộ lọc"
                onClick={() => setMobileOpen(false)}
              >
                <span>Thu gọn</span>
                <svg
                  className={styles.collapseIcon}
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path
                    d="M4 10L8 6L12 10"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          )}
        </div>
      )}

      {(search || showFilters) && (
        <div
          className={`${styles.searchRow}${
            !search ? ` ${styles.searchRowNoSearch}` : ""
          }`}
        >
          {search && <div className={styles.searchSlot}>{search}</div>}
          {showFilters && (
            <button
              type="button"
              className={`${styles.filterToggleBtn}${
                mobileOpen || activeCount > 0
                  ? ` ${styles.filterToggleActive}`
                  : ""
              }`}
              aria-expanded={mobileOpen}
              aria-controls={panelId}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <svg
                className={styles.filterToggleIcon}
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M3 5H21L14 13V19L10 21V13L3 5Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Bộ lọc</span>
              {activeCount > 0 && (
                <span className={styles.filterBadge}>{activeCount}</span>
              )}
            </button>
          )}
        </div>
      )}

      {showFilters && !mobileOpen && activeCount > 0 && (
        <div className={styles.activeChips} aria-label="Bộ lọc đang áp dụng">
          {activeFilters.map((chip) => (
            <button
              key={chip.key}
              type="button"
              className={styles.chip}
              aria-label={`Bỏ lọc ${chip.label}: ${chip.valueLabel}`}
              onClick={chip.onRemove}
            >
              <span className={styles.chipText}>
                {chip.label}: {chip.valueLabel}
              </span>
              <span className={styles.chipClose} aria-hidden="true">
                ×
              </span>
            </button>
          ))}
          {onClearFilters && activeCount > 1 && (
            <button
              type="button"
              className={styles.clearLink}
              onClick={onClearFilters}
            >
              Xóa lọc
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ResponsiveToolbar;
