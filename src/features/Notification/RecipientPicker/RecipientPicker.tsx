import React, { useMemo, useState } from "react";
import styles from "./RecipientPicker.module.css";
import Filter from "../../../components/Filter/Filter";
import AttendeeTable from "../../Calendar/AttendeeTable/AttendeeTable";
import EmailList from "../../Calendar/MeetingForm/EmailList";
import CompactRecipients from "./CompactRecipients";
import { EMPTY_FILTERS } from "../../../data/constantsMeeting";
import { RECIPIENT_FILTER_FIELDS } from "../../../data/constantsNotification";
import { filterAttendees, getOptions } from "../../../utils/meeting";
import type {
  Attendee,
  AttendeeFilters,
  ExtraEmail,
  FilterKey,
} from "../../../types/typesMeeting";

const ALL = "Tất cả"; // Lựa chọn đầu tiên của mỗi Filter = không lọc (state lưu là "")

type RecipientPickerProps = {
  attendees: Attendee[]; // Toàn bộ khách hàng để chọn
  selectedIds: string[];
  onSelectedChange: (ids: string[]) => void;
  extraEmails: ExtraEmail[];
  onExtraEmailsChange: (emails: ExtraEmail[]) => void;
  error?: string; // Lỗi chưa chọn người nhận
  extraError?: string; // Lỗi email "Khác" không hợp lệ
  compact?: boolean; // true: bảng rút gọn (khi gửi "Tùy chọn"), false: bảng đầy đủ các cột
};

/**
 * Mục "Người nhận": 5 Filter + bảng khách hàng có checkbox + vùng email "Khác".
 * Dùng lại AttendeeTable / EmailList của Lịch (không sửa), chỉ bỏ ô tìm kiếm theo thiết kế.
 */
const RecipientPicker: React.FC<RecipientPickerProps> = ({
  attendees,
  selectedIds,
  onSelectedChange,
  extraEmails,
  onExtraEmailsChange,
  error,
  extraError,
  compact = false,
}) => {
  const [filters, setFilters] = useState<AttendeeFilters>(EMPTY_FILTERS);

  // Danh sách sau khi lọc
  const shown = useMemo(
    () => filterAttendees(attendees, filters, ""),
    [attendees, filters],
  );

  const handleFilter = (key: FilterKey, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  // Chọn / bỏ chọn 1 người nhận
  const toggle = (id: string) =>
    onSelectedChange(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id],
    );

  // Chọn / bỏ chọn tất cả những người đang hiển thị (sau lọc)
  const toggleAll = (checked: boolean) => {
    const ids = shown.map((a) => a.id);
    onSelectedChange(
      checked
        ? Array.from(new Set([...selectedIds, ...ids]))
        : selectedIds.filter((id) => !ids.includes(id)),
    );
  };

  return (
    <div className={styles.picker}>
      <div className={styles.filters}>
        {RECIPIENT_FILTER_FIELDS.map(({ key, label }) => (
          <Filter
            key={key}
            label={label}
            filters={[ALL, ...getOptions(attendees, key).map((o) => o.label)]}
            value={filters[key] || ALL}
            onChange={(value) => handleFilter(key, value === ALL ? "" : value)}
          />
        ))}
      </div>

      {compact ? (
        <CompactRecipients
          attendees={shown}
          selectedIds={selectedIds}
          onToggle={toggle}
          onToggleAll={toggleAll}
          emails={extraEmails}
          onEmailsChange={onExtraEmailsChange}
          emailError={extraError}
        />
      ) : (
        <AttendeeTable
          mode="select"
          attendees={shown}
          selectedIds={selectedIds}
          onToggle={toggle}
          onToggleAll={toggleAll}
          extra={
            <EmailList
              emails={extraEmails}
              error={extraError}
              onChange={onExtraEmailsChange}
            />
          }
        />
      )}

      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}
    </div>
  );
};

export default RecipientPicker;
