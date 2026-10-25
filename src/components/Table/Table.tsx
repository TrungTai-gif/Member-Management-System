import type { Key, KeyboardEvent, ReactNode } from "react";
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
}: TableProps<T>) {
  const clickable = Boolean(onRowClick);

  const handleKeyDown = (
    e: KeyboardEvent<HTMLTableRowElement>,
    record: T,
    index: number,
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onRowClick?.(record, index);
    }
  };

  return (
    <div className={[styles.wrapper, className].filter(Boolean).join(" ")}>
      <table className={styles.table}>
        <colgroup>
          {columns.map((col) => (
            <col
              key={col.key}
              style={col.width !== undefined ? { width: col.width } : undefined}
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
              <td className={styles.empty} colSpan={columns.length}>
                Không có dữ liệu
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
                  clickable ? (e) => handleKeyDown(e, record, index) : undefined
                }
                tabIndex={clickable ? 0 : undefined}
              >
                {columns.map((col) => {
                  const value =
                    col.dataIndex !== undefined
                      ? record[col.dataIndex]
                      : undefined;
                  const content = col.render
                    ? col.render(value, record, index)
                    : value == null || String(value).trim() === ""
                      ? "--"
                      : String(value);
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
  );
}

export default Table;
