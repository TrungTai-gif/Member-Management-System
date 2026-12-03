import { useMemo } from "react";
import type { FilterOption } from "../components/Filter/Filter";
import { memberTypeOptions, sizeOptions } from "../constants/options";
import type { FilterKey } from "../types/typesMeeting";
import { useCategoryOptions } from "./useCategoryOptions";

const ALL_OPTION: FilterOption = { label: "Tất cả", value: "" };

// Option cho 5 Filter người tham dự. Lĩnh vực, thị trường, KH mục tiêu gọi API;
export const useAttendeeFilterOptions = () => {
  const { fields, markets, targetCustomers, loading } = useCategoryOptions({
    fields: true,
    markets: true,
    targetCustomers: true,
  });

  const options = useMemo<Record<FilterKey, FilterOption[]>>(
    () => ({
      memberType: [ALL_OPTION, ...memberTypeOptions],
      field: [ALL_OPTION, ...fields],
      market: [ALL_OPTION, ...markets],
      targetCustomer: [ALL_OPTION, ...targetCustomers],
      scale: [ALL_OPTION, ...sizeOptions],
    }),
    [fields, markets, targetCustomers],
  );

  return { options, loading };
};

export default useAttendeeFilterOptions;
