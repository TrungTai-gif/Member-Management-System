import React from "react";
import styles from "./AttendeeFilter.module.css";
import Filter, { FilterOption } from "../../../components/Filter/Filter";
import Search from "../../../components/Search/Search";
import { filterFields } from "../../../constants/meeting";
import { getOptions } from "../../../utils/meeting";
import type {
  Attendee,
  AttendeeFilters,
  FilterKey,
} from "../../../types/typesMeeting";

type AttendeeFilterProps = {
  attendees: Attendee[];
  filters: AttendeeFilters;
  keyword: string;
  onFilterChange: (key: FilterKey, value: string) => void;
  onKeywordChange: (value: string) => void;
};

// Hàng lọc người tham dự gồm các bộ lọc lựa chọn và ô tìm kiếm từ khóa.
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
        {filterFields.map(({ key, label }) => {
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
              onChange={(value) => onFilterChange(key, value)}
            />
          );
        })}
      </div>

      <Search value={keyword} onChange={onKeywordChange} />
    </div>
  );
};

export default AttendeeFilter;
