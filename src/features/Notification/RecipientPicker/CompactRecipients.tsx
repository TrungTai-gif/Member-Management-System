import React, { useMemo } from "react";
import styles from "./CompactRecipients.module.css";
import Table from "../../../components/Table/Table";
import type { TableColumn } from "../../../components/Table/Table";
import Checkbox from "../../../components/Checkbox/Checkbox";
import Input from "../../../components/Input/Input";
import type { Attendee, ExtraEmail } from "../../../types/typesMeeting";
import { getExtraEmailError } from "../../../utils/validate/validateCalendar";
import { isValidNotificationEmail } from "../../../utils/validate/validateNotification";

type CompactRecipientsProps = {
  attendees: Attendee[]; // Danh sách đang hiển thị (sau lọc)
  loading?: boolean;
  startIndex?: number;
  selectedIds: string[];
  allSelected?: boolean;
  someSelected?: boolean;
  selectAllDisabled?: boolean;
  onToggle: (id: string) => void;
  onToggleAll: (checked: boolean) => void;
  emails: ExtraEmail[];
  onEmailsChange: (emails: ExtraEmail[]) => void;
  emailError?: string;
  allowExtraEmails?: boolean;
};

/**
 * Bảng người nhận rút gọn (khi chọn gửi "Tùy chọn"): checkbox, STT, Mã, Tên, Email, Loại thành viên
 * + vùng email "Khác". Bề rộng cột khai báo trong CSS để ô email thẳng cột Email.
 */
const CompactRecipients: React.FC<CompactRecipientsProps> = ({
  attendees,
  loading = false,
  startIndex = 0,
  selectedIds,
  allSelected,
  someSelected,
  selectAllDisabled = false,
  onToggle,
  onToggleAll,
  emails,
  onEmailsChange,
  emailError,
  allowExtraEmails = true,
}) => {
  const allChecked =
    allSelected !== undefined
      ? allSelected
      : attendees.length > 0 && attendees.every((a) => selectedIds.includes(a.id));
  const someChecked =
    someSelected !== undefined
      ? someSelected
      : attendees.some((a) => selectedIds.includes(a.id));

  const columns = useMemo<TableColumn<Attendee>[]>(
    () => [
      {
        key: "check",
        title: (
          <Checkbox
            checked={allChecked}
            indeterminate={someChecked && !allChecked}
            disabled={selectAllDisabled || (loading && !allChecked && !someChecked)}
            onChange={(e) => onToggleAll(e.target.checked)}
          />
        ),
        render: (_v, record) => (
          <Checkbox
            checked={selectedIds.includes(record.id)}
            onChange={() => onToggle(record.id)}
          />
        ),
      },
      {
        key: "index",
        title: "STT",
        align: "center",
        render: (_v, _r, index) => startIndex + index + 1,
      },
      {
        key: "code",
        title: "Mã Khách hàng",
        align: "center",
        dataIndex: "code",
      },
      { key: "name", title: "Tên Khách hàng", dataIndex: "name" },
      { key: "email", title: "Email", dataIndex: "email" },
      { key: "memberType", title: "Loại thành viên", dataIndex: "memberType" },
    ],
    [
      startIndex,
      allChecked,
      someChecked,
      selectAllDisabled,
      loading,
      selectedIds,
      onToggle,
      onToggleAll,
    ],
  );

  const update = (index: number, patch: Partial<ExtraEmail>) =>
    onEmailsChange(
      emails.map((e, i) => (i === index ? { ...e, ...patch } : e)),
    );

  return (
    <div className={styles.wrap}>
      <Table<Attendee>
        columns={columns}
        data={attendees}
        loading={loading}
        rowKey="id"
        className={styles.table}
        mobileSelectAllExtra={
          <span
            className={`${styles["selected-count"]} ${selectedIds.length ? styles["selected-count-active"] : ""}`}
          >
            {`Đã chọn ${selectedIds.length}`}
          </span>
        }
      />

      {allowExtraEmails && (
        <div className={styles.extra}>
          {emails.map((e, i) => (
            <div key={i} className={styles.row}>
              <div className={styles.check}>
                <Checkbox
                  checked={e.checked}
                  onChange={(ev) => update(i, { checked: ev.target.checked })}
                />
              </div>
              <span className={styles.title}>{i === 0 ? "Khác" : ""}</span>
              <div className={styles.input}>
                <Input
                  name={`extraEmail${i}`}
                  className={styles.full}
                  placeholder="Nhập email"
                  value={e.value}
                  error={
                    emailError
                      ? getExtraEmailError(e, isValidNotificationEmail)
                      : undefined
                  }
                  // Gõ email thì tự tick chọn
                  onChange={(value) =>
                    update(i, { value, checked: value.trim() !== "" })
                  }
                />
              </div>
            </div>
          ))}

          <div className={styles.row}>
            <button
              type="button"
              className={styles.add}
              onClick={() =>
                onEmailsChange([...emails, { value: "", checked: false }])
              }
            >
              <span className={styles.plus}>+</span> Thêm email
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompactRecipients;
