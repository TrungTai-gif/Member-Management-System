import React, { useMemo, useState } from "react";
import styles from "./RecipientPicker.module.css";
import Filter, { FilterOption } from "../../../components/Filter/Filter";
import AttendeeTable from "../../Calendar/AttendeeTable/AttendeeTable";
import { isValidNotificationEmail } from "../../../utils/validate/validateNotification";
import EmailList from "../../Calendar/MeetingForm/EmailList";
import CompactRecipients from "./CompactRecipients";
import { emptyFilters } from "../../../constants/meeting";
import { recipientFilterFields } from "../../../constants/notification";
import { filterAttendees, getOptions } from "../../../utils/meeting";
import type {
  Attendee,
  AttendeeFilters,
  ExtraEmail,
  FilterKey,
} from "../../../types/typesMeeting";

type RecipientPickerProps = {
  attendees: Attendee[];
  selectedIds: string[];
  onSelectedChange: (ids: string[]) => void;
  extraEmails: ExtraEmail[];
  onExtraEmailsChange: (emails: ExtraEmail[]) => void;
  error?: string;
  extraError?: string;
  compact?: boolean;
};

// Component chọn người nhận thông báo gồm các bộ lọc và danh sách người nhận.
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
  const [filters, setFilters] = useState<AttendeeFilters>(emptyFilters);

  const shown = useMemo(
    () => filterAttendees(attendees, filters, ""),
    [attendees, filters]
  );

  const handleFilter = (key: FilterKey, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const toggle = (id: string) =>
    onSelectedChange(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id]
    );

  const toggleAll = (checked: boolean) => {
    const ids = shown.map((a) => a.id);
    onSelectedChange(
      checked
        ? Array.from(new Set([...selectedIds, ...ids]))
        : selectedIds.filter((id) => !ids.includes(id))
    );
  };

  return (
    <div className={styles.picker}>
      <div className={styles.filters}>
        {recipientFilterFields.map(({ key, label }) => {
          const options: FilterOption[] = [
            { label: "Tất cả", value: "" },
            ...getOptions(attendees, key),
          ];
          return (
            <Filter
              key={key}
              label={label}
              options={options}
              value={filters[key] || ""}
              onChange={(value) => handleFilter(key, value)}
            />
          );
        })}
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
              isValid={isValidNotificationEmail}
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
