import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import Component1 from "../../../assets/icons/Component1.svg";

import PartnerTypeSection from "../../../features/PartnerCreate/PartnerTypeSection";
import PersonalInfoSection, {
  type PersonalInfoValues,
} from "../../../features/PartnerCreate/PersonalInfoSection";
import IndustrySection, {
  type IndustryInfoValues,
} from "../../../features/PartnerCreate/IndustrySection";

import styles from "./PartnerCreate.module.css";
import formStyles from "../CustomerForm.module.css";
import { createFormKeyDown } from "../../../utils/handleFormEnter";
import { formatPhoneInput } from "../../../utils/formatCustomer";

export type FormValues = {
  partnerType: string;
  loginCode: string;
  cardCode: string;
  companyNameVi: string;
  companyNameEn: string;
  companyNameShort: string;
  category1: string;
  headquartersAddress: string;
  branchAddress: string;
  taxCode: string;
  companyPhone: string;
  website: string;
  leaderName: string;
  leaderPosition: string;
  leaderPhone: string;
  leaderGender: string;
  leaderEmail: string;
  contactName: string;
  contactPosition: string;
  contactPhone: string;
  contactGender: string;
  contactEmail: string;
  personalInfo: PersonalInfoValues;
  industryInfo: IndustryInfoValues;
};

export type ContactInfo = {
  name: string;
  position: string;
  phone: string;
  gender: string;
  email: string;
};

export const createEmptyContact = (): ContactInfo => ({
  name: "",
  position: "",
  phone: "",
  gender: "",
  email: "",
});

export const createEmptyValues = (): FormValues => ({
  partnerType: "company",
  loginCode: "",
  cardCode: "",
  companyNameVi: "",
  companyNameEn: "",
  companyNameShort: "",
  category1: "",
  headquartersAddress: "",
  branchAddress: "",
  taxCode: "",
  companyPhone: "",
  website: "",
  leaderName: "",
  leaderPosition: "",
  leaderPhone: "",
  leaderGender: "",
  leaderEmail: "",
  contactName: "",
  contactPosition: "",
  contactPhone: "",
  contactGender: "",
  contactEmail: "",
  personalInfo: {
    loginCode: "",
    cardCode: "",
    fullName: "",
    position: "",
    gender: "",
    phone: "",
    emailRegion: "",
    organization: "",
  },
  industryInfo: {
    industry: "",
    field: "",
  },
});

type PartnerFormProps = {
  values: FormValues;
  errors: Record<string, string>;
  readOnly?: boolean;
  onValidateField?: (name: string) => boolean;
  additionalContacts: ContactInfo[];
  onValueChange: <K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
  ) => void;
  onPersonalInfoChange: (
    field: keyof PersonalInfoValues,
    value: string,
  ) => void;
  onIndustryInfoChange: (
    field: keyof IndustryInfoValues,
    value: string | string[],
  ) => void;
  onAdditionalContactChange: (
    index: number,
    field: keyof ContactInfo,
    value: string,
  ) => void;
  onAddContact: () => void;
};

const regionOptions = [
  { label: "Việt Nam", value: "vn" },
  { label: "Quốc tế", value: "intl" },
];

const genderOptions = [
  { label: "Nam", value: "male" },
  { label: "Nữ", value: "female" },
];

const PartnerForm = ({
  values,
  errors,
  readOnly = false,
  additionalContacts,
  onValueChange,
  onPersonalInfoChange,
  onIndustryInfoChange,
  onAdditionalContactChange,
  onAddContact,
  onValidateField,
}: PartnerFormProps) => {
  const displayValue = (value?: string) => value ?? "";

  const displayPlaceholder = (placeholder: string) =>
    readOnly ? undefined : placeholder;

  const renderError = (field: string) =>
    !readOnly && errors[field] ? (
      <span className={styles.fieldError} role="alert">
        {errors[field]}
      </span>
    ) : null;

  return (
    <form
      className={formStyles.mobileLabelTop}
      noValidate
      onKeyDown={createFormKeyDown({ validateField: onValidateField })}
    >
      <div
        className={`${styles.formGrid} ${
          readOnly ? styles.detailReadOnly : ""
        }`}
      >
        <div className={styles.leftColumn}>
          <section className={styles.sectionGroup}>
            <h2 className={styles.sectionTitle}>Loại đối tác</h2>
            <div
              style={{
                pointerEvents: readOnly ? "none" : "auto",
              }}
            >
              <PartnerTypeSection
                value={values.partnerType}
                onChange={(value) => onValueChange("partnerType", value)}
                readOnly={readOnly}
              />
            </div>
          </section>
          {values.partnerType === "individual" ? (
            <section className={styles.sectionGroup}>
              <h2 className={styles.sectionTitle}>1. Thông tin cá nhân</h2>
              <PersonalInfoSection
                values={values.personalInfo}
                onChange={onPersonalInfoChange}
                readOnly={readOnly}
                errors={{
                  loginCode: errors["personalInfo.loginCode"],
                  fullName: errors["personalInfo.fullName"],
                  emailRegion: errors["personalInfo.emailRegion"],
                  gender: errors["personalInfo.gender"],
                  phone: errors["personalInfo.phone"],
                }}
              />
            </section>
          ) : (
            <section className={styles.sectionGroup}>
              <h2 className={styles.sectionTitle}>1. Thông tin doanh nghiệp</h2>
              <div className={styles.sectionCard}>
                <Input
                  name="loginCode"
                  label="Mã đăng nhập"
                  value={displayValue(values.loginCode)}
                  onChange={(value) => onValueChange("loginCode", value)}
                  placeholder={displayPlaceholder("Nhập mã đăng nhập")}
                  required
                  readOnly={readOnly}
                  error={readOnly ? undefined : errors.loginCode}
                />
                <Input
                  name="cardCode"
                  label="Mã thẻ"
                  value={displayValue(values.cardCode)}
                  onChange={(value) => onValueChange("cardCode", value)}
                  placeholder={displayPlaceholder("Nhập mã thẻ")}
                  readOnly={readOnly}
                />
                <Input
                  name="companyNameVi"
                  label="Tên doanh nghiệp (Tiếng Việt)"
                  value={displayValue(values.companyNameVi)}
                  onChange={(value) => onValueChange("companyNameVi", value)}
                  placeholder={displayPlaceholder("Nhập tên doanh nghiệp")}
                  required
                  readOnly={readOnly}
                  error={readOnly ? undefined : errors.companyNameVi}
                />
                <Input
                  name="companyNameEn"
                  label="Tên doanh nghiệp (Tiếng Anh)"
                  value={displayValue(values.companyNameEn)}
                  onChange={(value) => onValueChange("companyNameEn", value)}
                  placeholder={displayPlaceholder("Nhập tên doanh nghiệp")}
                  readOnly={readOnly}
                />
                <Input
                  name="companyNameShort"
                  label="Tên doanh nghiệp (Tên viết tắt)"
                  value={displayValue(values.companyNameShort)}
                  onChange={(value) => onValueChange("companyNameShort", value)}
                  placeholder={displayPlaceholder("Nhập tên doanh nghiệp")}
                  readOnly={readOnly}
                />
                <div
                  className={styles.radioErrorWrapper}
                  style={{
                    pointerEvents: readOnly ? "none" : "auto",
                  }}
                >
                  <Radio
                    label="Phân loại"
                    required
                    name="category1"
                    options={regionOptions}
                    value={values.category1}
                    onChange={(value) => onValueChange("category1", value)}
                    readOnly={readOnly}
                  />
                  {renderError("category1")}
                </div>
                <Input
                  name="headquartersAddress"
                  label="Địa chỉ trụ sở chính"
                  value={displayValue(values.headquartersAddress)}
                  onChange={(value) =>
                    onValueChange("headquartersAddress", value)
                  }
                  placeholder={displayPlaceholder("Nhập địa chỉ trụ sở chính")}
                  required
                  readOnly={readOnly}
                  error={readOnly ? undefined : errors.headquartersAddress}
                />
                <Input
                  name="branchAddress"
                  label="Địa chỉ văn phòng giao dịch"
                  value={displayValue(values.branchAddress)}
                  onChange={(value) => onValueChange("branchAddress", value)}
                  placeholder={displayPlaceholder(
                    "Nhập địa chỉ văn phòng giao dịch",
                  )}
                  readOnly={readOnly}
                />
                <Input
                  name="taxCode"
                  label="Mã số thuế"
                  value={displayValue(values.taxCode)}
                  onChange={(value) => onValueChange("taxCode", value)}
                  placeholder={displayPlaceholder("Nhập mã số thuế")}
                  readOnly={readOnly}
                />
                <Input
                  type="tel"
                  name="companyPhone"
                  label="Số điện thoại"
                  value={displayValue(values.companyPhone)}
                  onChange={(value) =>
                    onValueChange("companyPhone", formatPhoneInput(value))
                  }
                  placeholder={displayPlaceholder("Nhập số điện thoại")}
                  readOnly={readOnly}
                  error={readOnly ? undefined : errors.companyPhone}
                />
                <Input
                  name="website"
                  label="Website"
                  value={displayValue(values.website)}
                  onChange={(value) => onValueChange("website", value)}
                  placeholder={displayPlaceholder("Nhập website")}
                  readOnly={readOnly}
                />
              </div>
            </section>
          )}
        </div>
        <div className={styles.rightColumn}>
          {values.partnerType === "individual" ? (
            <section className={styles.sectionGroup}>
              <h2 className={styles.sectionTitle}>2. Ngành - Lĩnh vực</h2>
              <IndustrySection
                values={values.industryInfo}
                onChange={onIndustryInfoChange}
                readOnly={readOnly}
              />
            </section>
          ) : (
            <>
              <section className={styles.sectionGroup}>
                <h2 className={styles.sectionTitle}>3. Lãnh đạo đơn vị</h2>
                <div className={`${styles.sectionCard} ${styles.leaderCard}`}>
                  <Input
                    name="leaderName"
                    label="Họ và tên"
                    value={displayValue(values.leaderName)}
                    onChange={(value) => onValueChange("leaderName", value)}
                    placeholder={displayPlaceholder("Nhập họ và tên")}
                    readOnly={readOnly}
                  />
                  <Input
                    name="leaderPosition"
                    label="Chức vụ"
                    value={displayValue(values.leaderPosition)}
                    onChange={(value) => onValueChange("leaderPosition", value)}
                    placeholder={displayPlaceholder("Nhập chức vụ")}
                    readOnly={readOnly}
                  />
                  <Input
                    type="tel"
                    name="leaderPhone"
                    label="Số điện thoại"
                    value={displayValue(values.leaderPhone)}
                    onChange={(value) =>
                      onValueChange("leaderPhone", formatPhoneInput(value))
                    }
                    placeholder={displayPlaceholder("Nhập số điện thoại")}
                    readOnly={readOnly}
                    error={readOnly ? undefined : errors.leaderPhone}
                  />
                  <div
                    className={styles.fieldRow}
                    style={{
                      pointerEvents: readOnly ? "none" : "auto",
                    }}
                  >
                    <Radio
                      label="Giới tính"
                      name="leaderGender"
                      options={genderOptions}
                      value={values.leaderGender}
                      onChange={(value) => onValueChange("leaderGender", value)}
                      readOnly={readOnly}
                      error={readOnly ? undefined : errors.leaderGender}
                    />
                  </div>
                  <Input
                    name="leaderEmail"
                    label="Email liên hệ trực tiếp"
                    value={displayValue(values.leaderEmail)}
                    onChange={(value) => onValueChange("leaderEmail", value)}
                    placeholder={displayPlaceholder("Nhập địa chỉ email")}
                    required
                    readOnly={readOnly}
                    error={readOnly ? undefined : errors.leaderEmail}
                  />
                </div>
              </section>
              <section className={styles.sectionGroup}>
                <h2 className={styles.sectionTitle}>4. Phụ trách kết nối</h2>
                <div
                  className={`${styles.sectionCard} ${styles.connectionCard}`}
                >
                  <Input
                    name="contactName"
                    label="Họ và tên"
                    value={displayValue(values.contactName)}
                    onChange={(value) => onValueChange("contactName", value)}
                    placeholder={displayPlaceholder("Nhập họ và tên")}
                    readOnly={readOnly}
                  />
                  <Input
                    name="contactPosition"
                    label="Chức vụ"
                    value={displayValue(values.contactPosition)}
                    onChange={(value) =>
                      onValueChange("contactPosition", value)
                    }
                    placeholder={displayPlaceholder("Nhập chức vụ")}
                    readOnly={readOnly}
                  />
                  <Input
                    type="tel"
                    name="contactPhone"
                    label="Số điện thoại"
                    value={displayValue(values.contactPhone)}
                    onChange={(value) =>
                      onValueChange("contactPhone", formatPhoneInput(value))
                    }
                    placeholder={displayPlaceholder("Nhập số điện thoại")}
                    readOnly={readOnly}
                    error={readOnly ? undefined : errors.contactPhone}
                  />
                  <div
                    className={styles.fieldRow}
                    style={{
                      pointerEvents: readOnly ? "none" : "auto",
                    }}
                  >
                    <Radio
                      label="Giới tính"
                      required
                      name="contactGender"
                      options={genderOptions}
                      value={values.contactGender}
                      onChange={(value) =>
                        onValueChange("contactGender", value)
                      }
                      readOnly={readOnly}
                      error={readOnly ? undefined : errors.contactGender}
                    />
                  </div>
                  <Input
                    name="contactEmail"
                    label="Email liên hệ trực tiếp"
                    value={displayValue(values.contactEmail)}
                    onChange={(value) => onValueChange("contactEmail", value)}
                    placeholder={displayPlaceholder("Nhập địa chỉ email")}
                    required
                    readOnly={readOnly}
                    error={readOnly ? undefined : errors.contactEmail}
                  />
                  {additionalContacts.map((contact, index) => (
                    <div key={index} className={styles.additionalContact}>
                      <h3 className={styles.sectionTitle}>
                        Người phụ trách {index + 2}
                      </h3>
                      <Input
                        name={`additionalContactName-${index}`}
                        label="Họ và tên"
                        value={displayValue(contact.name)}
                        onChange={(value) =>
                          onAdditionalContactChange(index, "name", value)
                        }
                        placeholder={displayPlaceholder("Nhập họ và tên")}
                        readOnly={readOnly}
                      />
                      <Input
                        name={`additionalContactPosition-${index}`}
                        label="Chức vụ"
                        value={displayValue(contact.position)}
                        onChange={(value) =>
                          onAdditionalContactChange(index, "position", value)
                        }
                        placeholder={displayPlaceholder("Nhập chức vụ")}
                        readOnly={readOnly}
                      />
                      <Input
                        type="tel"
                        name={`additionalContactPhone-${index}`}
                        label="Số điện thoại"
                        value={displayValue(contact.phone)}
                        onChange={(value) =>
                          onAdditionalContactChange(
                            index,
                            "phone",
                            formatPhoneInput(value),
                          )
                        }
                        placeholder={displayPlaceholder("Nhập số điện thoại")}
                        readOnly={readOnly}
                        error={
                          readOnly
                            ? undefined
                            : errors[`additionalContacts.${index}.phone`]
                        }
                      />
                      <div
                        className={styles.fieldRow}
                        style={{
                          pointerEvents: readOnly ? "none" : "auto",
                        }}
                      >
                        <Radio
                          label="Giới tính"
                          name={`additionalContactGender-${index}`}
                          options={genderOptions}
                          value={contact.gender}
                          onChange={(value) =>
                            onAdditionalContactChange(index, "gender", value)
                          }
                          readOnly={readOnly}
                          error={
                            readOnly
                              ? undefined
                              : errors[`additionalContacts.${index}.gender`]
                          }
                        />
                      </div>
                      <Input
                        name={`additionalContactEmail-${index}`}
                        label="Email liên hệ trực tiếp"
                        value={displayValue(contact.email)}
                        onChange={(value) =>
                          onAdditionalContactChange(index, "email", value)
                        }
                        placeholder={displayPlaceholder("Nhập địa chỉ email")}
                        readOnly={readOnly}
                        error={
                          readOnly
                            ? undefined
                            : errors[`additionalContacts.${index}.email`]
                        }
                      />
                    </div>
                  ))}
                  {!readOnly && (
                    <button
                      type="button"
                      className={styles.addMoreBtn}
                      onClick={onAddContact}
                    >
                      <img src={Component1} alt="" />
                      <span>Thêm người phụ trách</span>
                    </button>
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </form>
  );
};

export default PartnerForm;
