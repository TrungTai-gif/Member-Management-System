import React from "react";
import styles from "./AttendeeFilter.module.css";
import Filter from "../../../components/Filter/Filter";
import Search from "../../../components/Search/Search";
import { FILTER_FIELDS } from "../../../data/constantsMeeting";
import { getOptions } from "../../../utils/meeting";
import type {
  Attendee,
  AttendeeFilters,
  FilterKey,
} from "../../../types/typesMeeting";

const ALL = "Tất cả"; // Lựa chọn đầu tiên của mỗi Filter = không lọc (state lưu là "")

type AttendeeFilterProps = {
  attendees: Attendee[]; // Danh sách đầy đủ để tạo option
  filters: AttendeeFilters;
  keyword: string;
  onFilterChange: (key: FilterKey, value: string) => void;
  onKeywordChange: (value: string) => void;
};

/** Hàng lọc người tham dự: 5 Filter + ô tìm kiếm từ khoá */
const AttendeeFilter: React.FC<AttendeeFilterProps> = ({
  attendees,
  filters,
  keyword,
  onFilterChange,
  onKeywordChange,
}) => {
  return (
    <div className={styles.filter}>
      <div className={styles["filter__selects"]}>
        {FILTER_FIELDS.map(({ key, label }) => (
          <Filter
            key={key}
            label={label}
            filters={[ALL, ...getOptions(attendees, key).map((o) => o.label)]}
            value={filters[key] || ALL}
            onChange={(value) =>
              onFilterChange(key, value === ALL ? "" : value)
            }
          />
        ))}
      </div>

      <Search value={keyword} onChange={onKeywordChange} />
    </div>
  );
};

export default AttendeeFilter;
