import React from "react";
import styles from "./AttendeeFilter.module.css";
import Filter, { FilterOption } from "../../../components/Filter/Filter";
import Search from "../../../components/Search/Search";
import { filterFields } from "../../../constants/meeting";
import type { AttendeeFilters, FilterKey } from "../../../types/typesMeeting";

type AttendeeFilterProps = {
  options: Record<FilterKey, FilterOption[]>;
  filters: AttendeeFilters;
  keyword: string;
  onFilterChange: (key: FilterKey, value: string) => void;
  onKeywordChange: (value: string) => void;
  onKeywordKeyDown?: React.KeyboardEventHandler<HTMLInputElement>; // vd: Enter để áp dụng từ khóa ngay
};

// Hàng lọc người tham dự gồm các bộ lọc lựa chọn và ô tìm kiếm từ khóa.
const AttendeeFilter: React.FC<AttendeeFilterProps> = ({
  options,
  filters,
  keyword,
  onFilterChange,
  onKeywordChange,
  onKeywordKeyDown,
}) => {
  return (
    <div className={styles.filter}>
      <div className={styles["filter__selects"]}>
        {filterFields.map(({ key, label }) => (
          <Filter
            key={key}
            label={label}
            options={options[key]}
            value={filters[key] || ""}
            onChange={(value) => onFilterChange(key, value)}
          />
        ))}
      </div>

      <Search
        value={keyword}
        onChange={onKeywordChange}
        onKeyDown={onKeywordKeyDown}
      />
    </div>
  );
};

export default AttendeeFilter;
