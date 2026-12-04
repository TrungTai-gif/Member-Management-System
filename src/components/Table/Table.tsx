import type { Key, KeyboardEvent, ReactNode } from "react";
import LoadingState from "../LoadingState/LoadingState";
import styles from "./Table.module.css";

export interface TableColumn<T> {
  key: string;
  title: ReactNode;
  dataIndex?: keyof T;
  width?: number | string;
  align?: "left" | "center" | "right";
  render?: (
    value: T[keyof T] | undefined,
    record: T,
    index: number,
  ) => ReactNode;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  rowKey: keyof T | ((record: T) => Key);
  onRowClick?: (record: T, index: number) => void;
  className?: string;
  /**
   * Chế độ hiển thị trên màn hình Mobile (< 768px):
   * - "card" (Mặc định): Tự động chuyển đổi các hàng thành dạng Thẻ Card trực quan.
   * - "scroll": Giữ nguyên dạng bảng và cho phép cuộn ngang (thích hợp cho bảng số liệu kế toán/hội phí).
   */
  mobileMode?: "card" | "scroll";
  /**
   * Tùy chọn render giao diện thẻ riêng cho từng trang nếu không muốn dùng bố cục thẻ tự động.
   */
  renderMobileCard?: (record: T, index: number) => ReactNode;
  /**
   * Đánh dấu dòng cuối cùng là dòng Tổng cộng / Tổng kết.
   * - Trên Mobile: Dòng cuối sẽ tự động được hiển thị thành Khối Thẻ Tổng Kết (Summary Card)
   *   riêng biệt, lọc bỏ các trường rỗng và làm nổi bật số liệu tổng.
   */
  hasTotalRow?: boolean;
  loading?: boolean;
  error?: boolean;
  emptyText?: string;
}

function getRowKey<T>(record: T, rowKey: TableProps<T>["rowKey"]): Key {
  if (typeof rowKey === "function") return rowKey(record);
  return record[rowKey] as unknown as Key;
}

function Table<T>({
  columns,
  data,
  rowKey,
  onRowClick,
  className,
  mobileMode = "card",
  renderMobileCard,
  hasTotalRow = false,
  loading = false,
  error = false,
  emptyText = "Không có dữ liệu phù hợp",
}: TableProps<T>) {
  const emptyContent = error
    ? "Không thể tải dữ liệu"
    : emptyText;
  const emptyBody = loading ? (
    <LoadingState variant="section" size="md" text="Đang tải dữ liệu..." />
  ) : (
    emptyContent
  );
  const clickable = Boolean(onRowClick);

  const handleKeyDown = (
    e: KeyboardEvent<HTMLDivElement | HTMLTableRowElement>,
    record: T,
    index: number,
  ) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onRowClick?.(record, index);
    }
  };

  // Helper phân loại cột cho Mobile Card
  const isCheckboxCol = (col: TableColumn<T>) =>
    col.key === "check" || col.key === "selection" || col.key === "select";

  const isIndexCol = (col: TableColumn<T>) =>
    col.key === "index" || col.key === "stt" || col.title === "STT";

  const isActionCol = (col: TableColumn<T>) =>
    col.key === "actions" ||
    col.key === "action" ||
    col.title === "Hành động" ||
    col.title === "Thao tác";

  const checkboxCol = columns.find(isCheckboxCol);
  const indexCol = columns.find(isIndexCol);
  const actionCol = columns.find(isActionCol);
  const contentCols = columns.filter(
    (col) => !isCheckboxCol(col) && !isIndexCol(col) && !isActionCol(col),
  );

  const primaryCol = contentCols[0];
  const remainingCols = contentCols.slice(1);

  const getColContent = (col: TableColumn<T>, record: T, index: number) => {
    const value =
      col.dataIndex !== undefined ? record[col.dataIndex] : undefined;
    return col.render
      ? col.render(value, record, index)
      : value == null || String(value).trim() === ""
        ? "--"
        : String(value);
  };

  const isNotEmpty = (val: ReactNode) =>
    val !== "" && val !== null && val !== undefined && val !== "--";

  // Tách dòng tổng cộng nếu hasTotalRow = true
  const isLastRowTotal = Boolean(hasTotalRow && data.length > 0);
  const regularRows = isLastRowTotal ? data.slice(0, -1) : data;
  const totalRow = isLastRowTotal ? data[data.length - 1] : null;

  return (
    <div
      className={[
        styles.wrapper,
        mobileMode === "card" ? styles.hasCardMode : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* 1. DESKTOP / TABLET: DẠNG BẢNG TRUYỀN THỐNG (Hoặc khi mobileMode="scroll") */}
      <div
        className={
          mobileMode === "card" ? styles.desktopTable : styles.scrollTable
        }
      >
        <table className={styles.table}>
          <colgroup>
            {columns.map((col) => (
              <col
                key={col.key}
                style={
                  col.width !== undefined ? { width: col.width } : undefined
                }
              />
            ))}
          </colgroup>
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={styles.th}
                  style={{ textAlign: col.align ?? "left" }}
                >
                  {col.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td
                  className={`${styles.empty} ${loading ? styles.emptyLoading : ""}`}
                  colSpan={columns.length}
                >
                  {emptyBody}
                </td>
              </tr>
            ) : (
              data.map((record, index) => (
                <tr
                  key={getRowKey(record, rowKey)}
                  className={clickable ? styles.rowClickable : styles.row}
                  onClick={
                    clickable ? () => onRowClick?.(record, index) : undefined
                  }
                  onKeyDown={
                    clickable
                      ? (e) => handleKeyDown(e, record, index)
                      : undefined
                  }
                  tabIndex={clickable ? 0 : undefined}
                >
                  {columns.map((col) => {
                    const content = getColContent(col, record, index);
                    const title =
                      typeof content === "string" || typeof content === "number"
                        ? String(content)
                        : undefined;
                    return (
                      <td
                        key={col.key}
                        className={styles.td}
                        style={{ textAlign: col.align ?? "left" }}
                        title={title}
                      >
                        {content}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 2. MOBILE: DẠNG THẺ (CARD VIEW) - CHỈ HIỂN THỊ KHI MOBILE VÀ mobileMode="card" */}
      {mobileMode === "card" && (
        <div className={styles.mobileCardList}>
          {data.length === 0 ? (
            <div
              className={`${styles.emptyCard} ${loading ? styles.emptyLoading : ""}`}
            >
              {emptyBody}
            </div>
          ) : (
            <>
              {/* Render danh sách thẻ thông thường */}
              {regularRows.map((record, index) => {
                const key = getRowKey(record, rowKey);

                if (renderMobileCard) {
                  return (
                    <div
                      key={key}
                      className={clickable ? styles.cardClickable : styles.card}
                      onClick={
                        clickable
                          ? () => onRowClick?.(record, index)
                          : undefined
                      }
                    >
                      {renderMobileCard(record, index)}
                    </div>
                  );
                }

                const primaryContent = primaryCol
                  ? getColContent(primaryCol, record, index)
                  : null;
                const actionContent = actionCol
                  ? getColContent(actionCol, record, index)
                  : null;
                const indexContent = indexCol
                  ? getColContent(indexCol, record, index)
                  : null;
                const checkboxContent = checkboxCol
                  ? getColContent(checkboxCol, record, index)
                  : null;

                // Lọc bỏ những cột không có nội dung để không hiện hàng rỗng
                const validRemainingCols = remainingCols.filter((col) =>
                  isNotEmpty(getColContent(col, record, index)),
                );

                return (
                  <div
                    key={key}
                    className={clickable ? styles.cardClickable : styles.card}
                    onClick={
                      clickable ? () => onRowClick?.(record, index) : undefined
                    }
                    onKeyDown={
                      clickable
                        ? (e) => handleKeyDown(e, record, index)
                        : undefined
                    }
                    tabIndex={clickable ? 0 : undefined}
                  >
                    {/* Card Top / Header */}
                    <div className={styles.cardHeader}>
                      <div className={styles.cardHeaderLeft}>
                        {checkboxContent && (
                          <div
                            className={styles.cardCheckbox}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {checkboxContent}
                          </div>
                        )}
                        {indexContent && (
                          <span className={styles.cardIndexBadge}>
                            #{indexContent}
                          </span>
                        )}
                        {primaryContent && (
                          <div className={styles.cardPrimaryTitle}>
                            {primaryContent}
                          </div>
                        )}
                      </div>

                      {actionContent && (
                        <div
                          className={styles.cardAction}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {actionContent}
                        </div>
                      )}
                    </div>

                    {/* Card Body */}
                    {validRemainingCols.length > 0 && (
                      <div className={styles.cardBody}>
                        {validRemainingCols.map((col) => {
                          const content = getColContent(col, record, index);
                          return (
                            <div key={col.key} className={styles.cardField}>
                              <span className={styles.cardLabel}>
                                {col.title}
                              </span>
                              <div className={styles.cardValue}>{content}</div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Render riêng Thẻ Tổng Kết nếu hasTotalRow === true */}
              {totalRow &&
                (() => {
                  const totalIndex = data.length - 1;
                  const totalKey = getRowKey(totalRow, rowKey);

                  // Tìm cột chứa tiêu đề Tổng cộng
                  let titleText: ReactNode = "Tổng cộng";
                  let titleKey: string | undefined = primaryCol?.key;

                  for (const col of contentCols) {
                    const c = getColContent(col, totalRow, totalIndex);
                    if (
                      typeof c === "string" &&
                      (c.includes("Tổng") || c.includes("Total"))
                    ) {
                      titleText = c;
                      titleKey = col.key;
                      break;
                    }
                  }

                  // Lọc các cột có giá trị thực sự cho thẻ tổng cộng (loại bỏ checkbox, index, action, titleKey)
                  const totalCols = columns.filter(
                    (col) =>
                      col.key !== titleKey &&
                      !isCheckboxCol(col) &&
                      !isIndexCol(col) &&
                      !isActionCol(col) &&
                      isNotEmpty(getColContent(col, totalRow, totalIndex)),
                  );

                  return (
                    <div key={totalKey} className={styles.totalCard}>
                      <div className={styles.totalCardHeader}>
                        <span className={styles.totalCardTitle}>
                          {titleText}
                        </span>
                      </div>
                      {totalCols.length > 0 && (
                        <div className={styles.totalCardBody}>
                          {totalCols.map((col) => {
                            const content = getColContent(
                              col,
                              totalRow,
                              totalIndex,
                            );
                            return (
                              <div
                                key={col.key}
                                className={styles.totalCardField}
                              >
                                <span className={styles.totalCardLabel}>
                                  {col.title}
                                </span>
                                <span className={styles.totalCardValue}>
                                  {content}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
            </>
          )}
        </div>
      )}

      {loading && data.length > 0 && (
        <div className={styles.loadingOverlay} aria-label="Đang tải dữ liệu">
          <LoadingState variant="section" size="md" text="Đang tải dữ liệu..." />
        </div>
      )}
    </div>
  );
}

export default Table;
