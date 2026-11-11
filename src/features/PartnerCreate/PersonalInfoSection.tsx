import Input from "../../components/Input/Input";
import Radio from "../../components/Radio/Radio";
import { formatPhoneInput } from "../../utils/formatCustomer";
import styles from "../../pages/CustomersAndPartners/PartnerCreate/PartnerCreate.module.css";

const regionOptions = [
  { label: "Việt Nam", value: "vn" },
  { label: "Quốc tế", value: "intl" },
];

const genderOptions = [
  { label: "Nam", value: "male" },
  { label: "Nữ", value: "female" },
];

export type PersonalInfoValues = {
  loginCode: string;
  cardCode: string;
  fullName: string;
  position: string;
  gender: string;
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
      name="loginCode"
      label="Mã đối tác"
      value={values.loginCode}
      onChange={(value) => onChange("loginCode", value)}
      placeholder={readOnly ? undefined : "Nhập mã đối tác"}
      required
      readOnly={readOnly}
      error={readOnly ? undefined : errors.loginCode}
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

    <div className={styles.fieldRow}>
      <Radio
        label="Giới tính"
        required
        name="personalGender"
        options={genderOptions}
        value={values.gender}
        onChange={(value) => onChange("gender", value)}
        readOnly={readOnly}
        error={readOnly ? undefined : errors.gender}
      />
    </div>

    <Input
      type="tel"
      name="phone"
      label="Số điện thoại"
      value={values.phone}
      onChange={(value) => onChange("phone", formatPhoneInput(value))}
      placeholder={readOnly ? undefined : "Nhập số điện thoại"}
      readOnly={readOnly}
      error={readOnly ? undefined : errors.phone}
    />

    <div className={styles.fieldRow}>
      <Radio
        label="Phân loại"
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
        error={readOnly ? undefined : errors.emailRegion}
      />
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
