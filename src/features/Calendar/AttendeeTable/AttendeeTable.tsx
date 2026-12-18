import React, { useMemo } from "react";
import styles from "./AttendeeTable.module.css";
import Table from "../../../components/Table/Table";
import type { TableColumn } from "../../../components/Table/Table";
import Status from "../../../components/Status/Status";
import Checkbox from "../../../components/Checkbox/Checkbox";
import MemberStatusTag from "../../MembershipFee/MemberStatusTag";
import {
  attendeeColumns,
  confirmLabel,
  confirmType,
} from "../../../constants/meeting";
import type { Attendee, AttendeeConfirm } from "../../../types/typesMeeting";

type AttendeeTableProps = {
  attendees: Attendee[];
  loading?: boolean; // đang tải danh sách từ API
  mode: "view" | "select"; // view: xem chi tiết (có cột xác nhận), select: chọn người tham dự (có checkbox)
  selectedIds?: string[]; // mode select
  lockedIds?: string[] | Set<string>; // mode select: IDs đã mời trước đó không được bỏ chọn khi sửa
  allSelected?: boolean; // đã chọn hết toàn bộ mọi trang
  someSelected?: boolean; // có ít nhất 1 mục khớp được chọn (trạng thái indeterminate)
  selectAllDisabled?: boolean;
  onToggle?: (id: string) => void; // mode select: chọn 1 dòng
  onToggleAll?: (checked: boolean) => void; // mode select: chọn tất cả các trang
  extraEmails?: string[]; // mode view: email ngoài danh sách (hàng "Khác")
  externalConfirms?: Record<string, AttendeeConfirm>; // mode view: xác nhận tham gia theo email khách ngoài
  extra?: React.ReactNode; // mode select: vùng nhập email ("Khác") đặt dưới bảng
  startIndex?: number; // Số thứ tự của dòng đầu (khi phân trang: (trang - 1) * số dòng mỗi trang)
  pagination?: React.ReactNode; // Phân trang đặt ngay dưới bảng
};

/** Bảng người tham dự: dùng lại Table chung, thêm cột checkbox / xác nhận theo mode */
const AttendeeTable: React.FC<AttendeeTableProps> = ({
  attendees,
  loading = false,
  mode,
  selectedIds = [],
  lockedIds,
  allSelected,
  someSelected,
  selectAllDisabled = false,
  onToggle,
  onToggleAll,
  extraEmails = [],
  externalConfirms,
  extra,
  startIndex = 0,
  pagination,
}) => {
  const isSelect = mode === "select";
  const lockedSet = useMemo(
    () => (lockedIds instanceof Set ? lockedIds : new Set(lockedIds ?? [])),
    [lockedIds],
  );
  const allChecked =
    allSelected !== undefined
      ? allSelected
      : attendees.length > 0 && attendees.every((a) => selectedIds.includes(a.id));
  const someChecked =
    someSelected !== undefined
      ? someSelected
      : attendees.some((a) => selectedIds.includes(a.id));

  const columns = useMemo<TableColumn<Attendee>[]>(() => {
    const cols: TableColumn<Attendee>[] = [
      {
        key: "index",
        title: "STT",
        width: 60,
        align: "center",
        render: (_v, _r, index) => startIndex + index + 1,
      },
      ...attendeeColumns.map((c) =>
        c.key === "name"
          ? {
              key: c.key,
              title: c.label,
              dataIndex: c.key,
              render: (_v: unknown, record: Attendee) => {
                const name = record.name?.trim() || "--";
                return (
                  <span className={styles["name-cell-wrap"]}>
                    <span className={styles["name-text"]} title={name}>
                      {name}
                    </span>
                    <MemberStatusTag
                      isDeleted={record.isDeleted === true}
                      isActive={record.isActive !== false}
                    />
                  </span>
                );
              },
            }
          : {
              key: c.key,
              title: c.label,
              dataIndex: c.key,
              align: c.key === "code" ? ("center" as const) : undefined,
            },
      ),
    ];

    if (isSelect) {
      // Cột checkbox đứng đầu: header chọn tất cả, từng dòng chọn riêng
      cols.unshift({
        key: "check",
        title: (
          <Checkbox
            checked={allChecked}
            indeterminate={someChecked && !allChecked}
            disabled={selectAllDisabled || (loading && !allChecked && !someChecked)}
            onChange={(e) => onToggleAll?.(e.target.checked)}
          />
        ),
        width: 56,
        render: (_v, record) => {
          const isLocked = lockedSet.has(record.id);
          return (
            <Checkbox
              checked={selectedIds.includes(record.id)}
              disabled={isLocked}
              onChange={() => {
                if (!isLocked) onToggle?.(record.id);
              }}
            />
          );
        },
      });
    } else {
      // Cột xác nhận tham gia (chỉ khi xem chi tiết)
      cols.push({
        key: "confirm",
        title: "Xác nhận tham gia",
        width: 190,
        render: (_v, record) =>
          record.confirm ? (
            <Status
              text={confirmLabel[record.confirm]}
              status={confirmType[record.confirm]}
            />
          ) : null,
      });
    }
    return cols;
  }, [
    isSelect,
    allChecked,
    someChecked,
    selectAllDisabled,
    loading,
    selectedIds,
    lockedSet,
    onToggle,
    onToggleAll,
    startIndex,
  ]);

  const mobileSelectAllExtra = isSelect ? (
    <span
      className={`${styles["selected-count"]} ${selectedIds.length ? styles["selected-count-active"] : ""}`}
    >
      {`Đã chọn ${selectedIds.length}`}
    </span>
  ) : undefined;

  return (
    <div className={styles.attendee}>
      <Table<Attendee>
        columns={columns}
        data={attendees}
        rowKey="id"
        loading={loading}
        mobileSelectAllExtra={mobileSelectAllExtra}
      />

      {pagination}

      {/* Mode view: hàng "Khác" hiển thị email ngoài danh sách kèm cột xác nhận */}
      {!isSelect && extraEmails.length > 0 && (
        <div
          role="list"
          aria-label="Email ngoài hệ thống"
          className={`${styles["attendee__extra"]} ${styles["attendee__extra--view"]}`}
        >
          {extraEmails.map((email, idx) => {
            const confirm =
              externalConfirms?.[email.trim().toLowerCase()] ?? "pending";
            return (
              <div
                key={`${email}-${idx}`}
                role="listitem"
                aria-label={email}
                className={styles["attendee__extra-row"]}
              >
                <span className={styles["attendee__extra-label"]}>
                  {idx === 0 ? "Khác" : ""}
                </span>
                <div className={styles["attendee__extra-email"]} title={email}>
                  {email}
                </div>
                <div className={styles["attendee__extra-confirm"]}>
                  <Status
                    text={confirmLabel[confirm]}
                    status={confirmType[confirm]}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mode select: vùng "Khác" do form truyền vào (EmailList) */}
      {isSelect && extra && (
        <div className={styles["attendee__extra"]}>{extra}</div>
      )}
    </div>
  );
};

export default AttendeeTable;
