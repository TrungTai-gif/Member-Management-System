
import Input from "../../components/Input/Input";
import Radio from "../../components/Radio/Radio";
import styles from "../../pages/CustomersAndPartners/PartnerCreate/PartnerCreate.module.css";

const regionOptions = [
  { label: "Việt Nam", value: "vn" },
  { label: "Quốc tế", value: "intl" },
];

export type PersonalInfoValues = {
  partnerCode: string;
  cardCode: string;
  fullName: string;
  position: string;
  phone: string;
  emailRegion: string;
  organization: string;
};

type PersonalInfoErrors = Partial<
  Record<keyof PersonalInfoValues, string>
>;

type Props = {
  values: PersonalInfoValues;
  onChange: (field: keyof PersonalInfoValues, value: string) => void;
  readOnly?: boolean;
  errors?: PersonalInfoErrors;
};

const PersonalInfoSection = ({
  values,
  onChange,
  readOnly = false,
  errors = {},
}: Props) => (
  <div className={styles.sectionCard}>
    <Input
      name="partnerCode"
      label="Mã đối tác"
      value={values.partnerCode}
      onChange={(value) => onChange("partnerCode", value)}
      placeholder={readOnly ? undefined : "Nhập mã đối tác"}
      required
      readOnly={readOnly}
      error={readOnly ? undefined : errors.partnerCode}
    />

    <Input
      name="cardCode"
      label="Mã thẻ"
      value={values.cardCode}
      onChange={(value) => onChange("cardCode", value)}
      placeholder={readOnly ? undefined : "Nhập mã thẻ"}
      readOnly={readOnly}
    />

    <Input
      name="fullName"
      label="Họ và tên"
      value={values.fullName}
      onChange={(value) => onChange("fullName", value)}
      placeholder={readOnly ? undefined : "Nhập họ và tên"}
      required
      readOnly={readOnly}
      error={readOnly ? undefined : errors.fullName}
    />

    <Input
      name="position"
      label="Chức vụ"
      value={values.position}
      onChange={(value) => onChange("position", value)}
      placeholder={readOnly ? undefined : "Nhập chức vụ"}
      readOnly={readOnly}
    />

    <Input
      name="phone"
      label="Số điện thoại"
      value={values.phone}
      onChange={(value) => onChange("phone", value)}
      placeholder={readOnly ? undefined : "Nhập số điện thoại"}
      readOnly={readOnly}
    />
 
<div className={styles.fieldRow}>
  <div className={styles.radioErrorWrapper}>
    <Radio
      label="Email"
      required
      name="personalEmailRegion"
      options={regionOptions}
      value={values.emailRegion}
      onChange={(value) => {
        if (!readOnly) {
          onChange("emailRegion", value);
        }
      }}
      readOnly={readOnly}
    />

    {!readOnly && errors.emailRegion && (
      <span className={styles.fieldError} role="alert">
        {errors.emailRegion}
      </span>
    )}
  </div>
</div>

    <Input
      name="organization"
      label="Đơn vị"
      value={values.organization}
      onChange={(value) => onChange("organization", value)}
      placeholder={readOnly ? undefined : "Nhập tên đơn vị"}
      readOnly={readOnly}
    />
  </div>
);

export default PersonalInfoSection;
