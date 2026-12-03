import { useCallback } from "react";
import type { FieldOption } from "./useCategoryOptions";

export type UseIndustryFieldSelectProps = {
  fields: FieldOption[];
  industry?: string;
  field?: string;
  readOnly?: boolean;
  onIndustryChange: (value: string) => void;
  onFieldChange: (value: string) => void;
};

const normalizeValue = (value: string | string[]): string => {
  // Chuẩn hóa giá trị từ Select (chuỗi hoặc mảng) về chuỗi đơn.
  return Array.isArray(value) ? (value[0] ?? "") : value;
};

export const useIndustryFieldSelect = ({
  fields,
  industry = "",
  field = "",
  readOnly = false,
  onIndustryChange,
  onFieldChange,
}: UseIndustryFieldSelectProps) => {
  // Đóng gói handler chọn 2 chiều Ngành <-> Lĩnh vực cho 2 ô Select trên Form.
  const handleIndustryChange = useCallback(
    (value: string | string[]) => {
      // Cập nhật Ngành mới và xóa Lĩnh vực nếu không còn thuộc Ngành đó.
      if (readOnly) return;
      const nextIndustry = normalizeValue(value);
      onIndustryChange(nextIndustry);

      if (!field) return;
      const currentItem = fields.find((item) => item.value === field);
      const parentIndustry = currentItem?.industryCode;
      const isSameIndustry =
        Boolean(nextIndustry) &&
        Boolean(parentIndustry) &&
        parentIndustry!.toLowerCase() === nextIndustry.toLowerCase();

      if (!isSameIndustry) {
        onFieldChange("");
      }
    },
    [readOnly, field, fields, onIndustryChange, onFieldChange],
  );

  const handleFieldChange = useCallback(
    (value: string | string[]) => {
      // Cập nhật Lĩnh vực mới và tự điền Ngành cha tương ứng nếu có.
      if (readOnly) return;
      const nextField = normalizeValue(value);
      onFieldChange(nextField);

      if (!nextField) return;
      const selectedItem = fields.find((item) => item.value === nextField);
      const parentIndustry = selectedItem?.industryCode;
      if (
        parentIndustry &&
        parentIndustry.toLowerCase() !== industry.toLowerCase()
      ) {
        onIndustryChange(parentIndustry);
      }
    },
    [readOnly, fields, industry, onIndustryChange, onFieldChange],
  );

  return { handleIndustryChange, handleFieldChange };
};

