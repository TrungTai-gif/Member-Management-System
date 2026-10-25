import React from "react";
import Select from "../../components/Select/Select";
import styles from "../../pages/CustomersAndPartners/PartnerCreate/PartnerCreate.module.css";

// TODO: Thay bang du lieu nganh va linh vuc tu API khi co.
const industryOptions = [
  { label: "Công nghệ thông tin", value: "it" },
  { label: "Tài chính - Ngân hàng", value: "finance" },
  { label: "Lĩnh vực thể thao", value: "sport" },
  { label: "Y tế - Sức khỏe", value: "health" },
  { label: "Giáo dục", value: "education" },
];

const fieldOptions = [
  { label: "Golf", value: "golf" },
  { label: "Tennis", value: "tennis" },
  { label: "Cầu lông", value: "badminton" },
  { label: "Bơi lội", value: "swimming" },
  { label: "Gym - Fitness", value: "gym" },
];

export type IndustryInfoValues = {
  industry: string | string[];
  field: string | string[];
};

type Props = {
  values: IndustryInfoValues;
  onChange: (field: keyof IndustryInfoValues, value: string | string[]) => void;
  readOnly?: boolean;
};

const IndustrySection = ({ values, onChange, readOnly = false }: Props) => {
  const blockInteraction = (event: React.SyntheticEvent) => {
    if (readOnly) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  return (
    <div
      className={`${styles.sectionCard} ${
        readOnly ? styles.industryReadOnly : ""
      }`}
    >
      <div
        className={readOnly ? styles.readOnlySelect : undefined}
        onMouseDownCapture={blockInteraction}
        onClickCapture={blockInteraction}
        onKeyDownCapture={blockInteraction}
        title={readOnly ? "Không thể chỉnh sửa ở chế độ chi tiết" : undefined}
      >
        <Select
          label="Ngành"
          value={values.industry}
          onChange={(value) => {
            if (!readOnly) onChange("industry", value);
          }}
          placeholder="Chọn ngành"
          readOnly={readOnly}
          options={industryOptions}
        />
      </div>

      <div
        className={readOnly ? styles.readOnlySelect : undefined}
        onMouseDownCapture={blockInteraction}
        onClickCapture={blockInteraction}
        onKeyDownCapture={blockInteraction}
        title={readOnly ? "Không thể chỉnh sửa ở chế độ chi tiết" : undefined}
      >
        <Select
          label="Lĩnh vực"
          value={values.field}
          onChange={(value) => {
            if (!readOnly) onChange("field", value);
          }}
          placeholder="Chọn lĩnh vực"
          readOnly={readOnly}
          options={fieldOptions}
        />
      </div>
    </div>
  );
};

export default IndustrySection;
