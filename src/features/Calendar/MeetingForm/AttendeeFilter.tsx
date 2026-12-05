import React from "react";
import styles from "./AttendeeFilter.module.css";
import Filter, { FilterOption } from "../../../components/Filter/Filter";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../../../components/ResponsiveToolbar/ResponsiveToolbar";
import Search from "../../../components/Search/Search";
import { filterFields } from "../../../constants/meeting";
import type { AttendeeFilters, FilterKey } from "../../../types/typesMeeting";

type AttendeeFilterProps = {
  options: Record<FilterKey, FilterOption[]>;
  filters: AttendeeFilters;
  keyword: string;
  onFilterChange: (key: FilterKey, value: string) => void;
  onClearFilters?: () => void;
  onKeywordChange: (value: string) => void;
  onKeywordKeyDown?: React.KeyboardEventHandler<HTMLInputElement>; // vd: Enter để áp dụng từ khóa ngay
};

// Hàng lọc người tham dự gồm các bộ lọc lựa chọn và ô tìm kiếm từ khóa.
const AttendeeFilter: React.FC<AttendeeFilterProps> = ({
  options,
  filters,
  keyword,
  onFilterChange,
  onClearFilters,
  onKeywordChange,
  onKeywordKeyDown,
}) => {
  const activeFilters: ActiveFilterChip[] = filterFields.reduce<
    ActiveFilterChip[]
  >((acc, { key, label }) => {
    const val = filters[key] || "";
    if (val) {
      const valueLabel =
        options[key]?.find((opt) => opt.value === val)?.label || val;
      acc.push({
        key,
        label,
        valueLabel,
        onRemove: () => onFilterChange(key, ""),
      });
    }
    return acc;
  }, []);

  const handleClear = () => {
    if (onClearFilters) {
      onClearFilters();
      return;
    }
    for (const { key } of filterFields) {
      if (filters[key]) onFilterChange(key, "");
    }
  };

  return (
    <ResponsiveToolbar
      tabletLayout="grid-5"
      className={styles.filter}
      activeFilters={activeFilters}
      onClearFilters={handleClear}
      filters={
        <>
          {filterFields.map(({ key, label }) => (
            <Filter
              key={key}
              label={label}
              options={options[key]}
              value={filters[key] || ""}
              onChange={(value) => onFilterChange(key, value)}
            />
          ))}
        </>
      }
      search={
        <Search
          value={keyword}
          onChange={onKeywordChange}
          onKeyDown={onKeywordKeyDown}
        />
      }
    />
  );
};

export default AttendeeFilter;
