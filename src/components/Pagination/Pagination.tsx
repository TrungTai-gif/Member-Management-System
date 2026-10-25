import styles from "./Pagination.module.css";

export interface PaginationProps {
  total: number;
  currentPage: number;
  onChange: (page: number) => void;
  pageSize?: number;
  className?: string;
}

const ELLIPSIS = "...";

type PageItem = number | typeof ELLIPSIS;

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

function getPageItems(current: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) return range(1, totalPages);

  if (current <= 4) return [...range(1, 5), ELLIPSIS, totalPages];

  if (current >= totalPages - 3)
    return [1, ELLIPSIS, ...range(totalPages - 4, totalPages)];

  return [1, ELLIPSIS, current - 1, current, current + 1, ELLIPSIS, totalPages];
}

function Pagination({
  total,
  currentPage,
  onChange,
  pageSize = 10,
  className,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, currentPage), totalPages);

  const goTo = (target: number) => {
    if (target < 1 || target > totalPages || target === page) return;
    onChange(target);
  };

  return (
    <nav
      className={[styles.pagination, className].filter(Boolean).join(" ")}
      aria-label="Phân trang"
    >
      <button
        type="button"
        className={`${styles.button} ${styles.arrow}`}
        onClick={() => goTo(page - 1)}
        disabled={page <= 1}
        aria-label="Trang trước"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="8"
          height="12"
          viewBox="0 0 8 12"
          fill="none"
        >
          <path d="M7 1L1 6L7 11" fill="currentColor" />
          <path
            d="M7 1L1 6L7 11L7 1Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {getPageItems(page, totalPages).map((item, idx) =>
        item === ELLIPSIS ? (
          <span key={`ellipsis-${idx}`} className={styles.ellipsis}>
            {ELLIPSIS}
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={
              item === page
                ? `${styles.button} ${styles.active}`
                : styles.button
            }
            onClick={() => goTo(item)}
            aria-current={item === page ? "page" : undefined}
          >
            {item}
          </button>
        ),
      )}

      <button
        type="button"
        className={`${styles.button} ${styles.arrow}`}
        onClick={() => goTo(page + 1)}
        disabled={page >= totalPages}
        aria-label="Trang sau"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="8"
          height="12"
          viewBox="0 0 8 12"
          fill="none"
        >
          <path d="M1 11L7 6L1 1" fill="currentColor" />
          <path
            d="M1 11L7 6L1 1L1 11Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </nav>
  );
}

export default Pagination;
