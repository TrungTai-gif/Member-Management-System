import React, { useMemo } from "react";
import styles from "./AttendeeTable.module.css";
import Table from "../../../components/Table/Table";
import type { TableColumn } from "../../../components/Table/Table";
import Status from "../../../components/Status/Status";
import Checkbox from "../../../components/Checkbox/Checkbox";
import { ATTENDEE_COLUMNS, CONFIRM_LABEL, CONFIRM_TYPE } from "../../../data/constantsMeeting";
import type { Attendee } from "../../../types/typesMeeting";

type AttendeeTableProps = {
  attendees: Attendee[];
  mode: "view" | "select"; // view: xem chi tiết (có cột xác nhận), select: chọn người tham dự (có checkbox)
  selectedIds?: string[]; // mode select
  onToggle?: (id: string) => void; // mode select: chọn 1 dòng
  onToggleAll?: (checked: boolean) => void; // mode select: chọn tất cả
  extraEmails?: string[]; // mode view: email ngoài danh sách (hàng "Khác")
  extra?: React.ReactNode; // mode select: vùng nhập email ("Khác") đặt dưới bảng
};

/** Bảng người tham dự: dùng lại Table chung, thêm cột checkbox / xác nhận theo mode */
const AttendeeTable: React.FC<AttendeeTableProps> = ({
  attendees,
  mode,
  selectedIds = [],
  onToggle,
  onToggleAll,
  extraEmails = [],
  extra,
}) => {
  const isSelect = mode === "select";
  const allChecked = attendees.length > 0 && attendees.every((a) => selectedIds.includes(a.id));
  const someChecked = attendees.some((a) => selectedIds.includes(a.id));

  const columns = useMemo<TableColumn<Attendee>[]>(() => {
    const cols: TableColumn<Attendee>[] = [
      { key: "index", title: "STT", width: 60, render: (_v, _r, index) => index + 1 },
      ...ATTENDEE_COLUMNS.map((c) => ({ key: c.key, title: c.label, dataIndex: c.key })),
    ];

    if (isSelect) {
      // Cột checkbox đứng đầu: header chọn tất cả, từng dòng chọn riêng
      cols.unshift({
        key: "check",
        title: (
          <Checkbox
            checked={allChecked}
            indeterminate={someChecked && !allChecked}
            onChange={(e) => onToggleAll?.(e.target.checked)}
          />
        ),
        width: 56,
        render: (_v, record) => (
          <Checkbox checked={selectedIds.includes(record.id)} onChange={() => onToggle?.(record.id)} />
        ),
      });
    } else {
      // Cột xác nhận tham gia (chỉ khi xem chi tiết)
      cols.push({
        key: "confirm",
        title: "Xác nhận tham gia",
        width: 190,
        render: (_v, record) =>
          record.confirm ? (
            <Status text={CONFIRM_LABEL[record.confirm]} status={CONFIRM_TYPE[record.confirm]} />
          ) : null,
      });
    }
    return cols;
  }, [isSelect, allChecked, someChecked, selectedIds, onToggle, onToggleAll]);

  return (
    <div className={styles.attendee}>
      <Table<Attendee> columns={columns} data={attendees} rowKey="id" />

      {/* Mode view: hàng "Khác" hiển thị email ngoài danh sách */}
      {!isSelect && extraEmails.length > 0 && (
        <div className={`${styles["attendee__extra"]} ${styles["attendee__extra--view"]}`}>
          <span>Khác</span>
          <div>
            {extraEmails.map((email) => (
              <div key={email}>{email}</div>
            ))}
          </div>
        </div>
      )}

      {/* Mode select: vùng "Khác" do form truyền vào (EmailList) */}
      {isSelect && extra && <div className={styles["attendee__extra"]}>{extra}</div>}
    </div>
  );
};

export default AttendeeTable;
