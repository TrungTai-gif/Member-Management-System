import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "../../../components/Button/Button";
import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import Select from "../../../components/Select/Select";
import Component1 from "../../../assets/icons/Component1.svg";
import DeleteIcon from "../../../assets/icons/ant-design_delete-outlined.svg";

import type { FormMode } from "../../../types/typesCustomer";
import { activeOptions } from "../../../constants/options";
import type {
  FormValues,
  ContactInfo,
  PersonalInfoValues,
  IndustryInfoValues,
} from "../../../types/typesPartner";
import {
  createEmptyContact,
  createEmptyValues,
  formatGenderForForm,
  mapPartnerToForm,
  extractAdditionalContacts,
  buildPartnerPayload,
} from "../../../utils/mapper/mapperPartner";
import { formatPhoneInput } from "../../../utils/formatCustomer";
import { validateCommonField } from "../../../utils/validate/validateCommon";
import { validatePartner } from "../../../utils/validate/validatePartner";
import { createFormKeyDown } from "../../../utils/handleFormEnter";
import { usePermission } from "../../../hooks/usePermission";
import { useSafeBack } from "../../../hooks/useSafeBack";
import { useUnsavedCancel, toFormSnapshot } from "../../../hooks/useUnsavedCancel";
import { useCategoryOptions } from "../../../hooks/useCategoryOptions";
import { useIndustryFieldSelect } from "../../../hooks/useIndustryFieldSelect";
import MobileFormStepper from "../../../components/MobileForm/MobileFormStepper";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { useMobileStepForm } from "../../../hooks/useMobileStepForm";

import styles from "./PartnerForm.module.css";
import formStyles from "../CustomerForm.module.css";

export type { PersonalInfoValues, IndustryInfoValues, FormValues, ContactInfo };

export {
  createEmptyContact,
  createEmptyValues,
  formatGenderForForm,
  mapPartnerToForm,
  extractAdditionalContacts,
  buildPartnerPayload,
};

const TITLES: Record<FormMode, string> = {
  create: "Thêm đối tác",
  view: "Chi tiết đối tác",
  edit: "Chỉnh sửa đối tác",
};

const partnerTypeOptions = [
  { label: "Đối tác doanh nghiệp", value: "company" },
  { label: "Đối tác cá nhân", value: "individual" },
];

const regionOptions = [
  { label: "Việt Nam", value: "vn" },
  { label: "Quốc tế", value: "intl" },
];

const genderOptions = [
  { label: "Nam", value: "male" },
  { label: "Nữ", value: "female" },
];

export type PartnerFormProps = {
  mode: FormMode;
  title?: string;
  onClose?: () => void;
  canEdit?: boolean;
  initialValues?: FormValues;
  initialContacts?: ContactInfo[];
  onSubmit?: (
    values: FormValues,
    additionalContacts: ContactInfo[],
  ) => Promise<void>;
};

const PartnerForm = ({
  mode,
  title,
  onClose,
  canEdit = true,
  initialValues,
  initialContacts,
  onSubmit,
}: PartnerFormProps) => {
  // Form đối tác tự quản lý state và nút bấm theo mode
  const navigate = useNavigate();
  const goBack = useSafeBack("/customers/partners");
  const { hasPermission } = usePermission();
  const readOnly = mode === "view";
  const lockedInEdit = readOnly || mode === "edit";

  const [values, setValues] = useState<FormValues>(
    () => initialValues ?? createEmptyValues(),
  );
  const [additionalContacts, setAdditionalContacts] = useState<ContactInfo[]>(
    () => initialContacts ?? [],
  );
  const [initialSnapshot] = useState(() =>
    toFormSnapshot({
      values: initialValues ?? createEmptyValues(),
      additionalContacts: initialContacts ?? [],
    }),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<boolean>(false);

  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty:
      !readOnly &&
      toFormSnapshot({ values, additionalContacts }) !== initialSnapshot,
    onConfirmCancel: () =>
      goBack(
        mode === "edit" && (initialValues?.loginCode || values.loginCode)
          ? `/customers/partners/${encodeURIComponent(
              initialValues?.loginCode || values.loginCode,
            )}`
          : "/customers/partners",
      ),
  });

  const clearError = (field: string) => {
    // Xóa lỗi của một trường trong danh sách lỗi.
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateField = (field: string, value: string) => {
    // Kiểm tra tính hợp lệ của trường và cập nhật danh sách lỗi.
    const error = validateCommonField(field, value);
    if (error) {
      setErrors((prev) => ({ ...prev, [field]: error }));
    } else {
      clearError(field);
    }
  };

  const updateValue = <K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
  ) => {
    // Cập nhật giá trị một trường của form và đồng bộ dữ liệu khi đổi loại đối tác.
    if (key === "partnerType") {
      if (lockedInEdit) return;
      setErrors({});
      const targetType = value as string;
      setValues((prev) => {
        if (targetType === "individual") {
          return {
            ...prev,
            partnerType: "individual",
            personalInfo: {
              ...prev.personalInfo,
              loginCode: prev.personalInfo.loginCode || prev.loginCode,
              cardCode: prev.personalInfo.cardCode || prev.cardCode,
              fullName: prev.personalInfo.fullName || prev.companyNameVi,
              phone:
                prev.personalInfo.phone ||
                prev.companyPhone ||
                prev.leaderPhone,
              email: prev.personalInfo.email || prev.leaderEmail,
              gender:
                prev.personalInfo.gender ||
                prev.leaderGender ||
                prev.contactGender ||
                "male",
              emailRegion:
                prev.personalInfo.emailRegion || prev.category1 || "vn",
              position: prev.personalInfo.position || prev.leaderPosition,
            },
          };
        }
        return {
          ...prev,
          partnerType: "company",
          loginCode: prev.loginCode || prev.personalInfo.loginCode,
          cardCode: prev.cardCode || prev.personalInfo.cardCode,
          companyNameVi: prev.companyNameVi || prev.personalInfo.fullName,
          companyPhone: prev.companyPhone || prev.personalInfo.phone,
          leaderPhone: prev.leaderPhone || prev.personalInfo.phone,
          leaderEmail: prev.leaderEmail || prev.personalInfo.email,
          leaderGender: prev.leaderGender || prev.personalInfo.gender || "male",
          category1: prev.category1 || prev.personalInfo.emailRegion || "vn",
          leaderPosition: prev.leaderPosition || prev.personalInfo.position,
        };
      });
      return;
    }

    const normalizedValue =
      (key === "companyPhone" ||
        key === "leaderPhone" ||
        key === "contactPhone") &&
      typeof value === "string"
        ? (formatPhoneInput(value) as FormValues[K])
        : value;

    setValues((prev) => ({ ...prev, [key]: normalizedValue }));

    if (typeof normalizedValue === "string") {
      validateField(key, normalizedValue);
    }
  };

  const handlePersonalInfoChange = (
    field: keyof PersonalInfoValues,
    value: string,
  ) => {
    // Cập nhật thông tin cá nhân của đối tác.
    const normalizedValue = field === "phone" ? formatPhoneInput(value) : value;

    setValues((prev) => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [field]: normalizedValue },
    }));

    const key = `personalInfo.${field}`;
    validateField(key, normalizedValue);
  };

  const handleIndustryInfoChange = (
    field: keyof IndustryInfoValues,
    value: string | string[],
  ) => {
    // Cập nhật thông tin ngành và lĩnh vực của đối tác.
    setValues((prev) => ({
      ...prev,
      industryInfo: { ...prev.industryInfo, [field]: value },
    }));
  };

  const handleAddContact = () => {
    // Thêm người phụ trách liên hệ mới vào danh sách bổ sung.
    setAdditionalContacts((prev) => [...prev, createEmptyContact()]);
  };

  const handleRemoveAdditionalContact = (index: number) => {
    // Xóa người phụ trách bổ sung theo chỉ số và cập nhật lại key lỗi.
    setAdditionalContacts((prev) => prev.filter((_, i) => i !== index));
    setErrors((prev) => {
      const next: Record<string, string> = {};
      Object.entries(prev).forEach(([key, msg]) => {
        const match = key.match(/^additionalContacts\.(\d+)\.(.+)$/);
        if (!match) {
          next[key] = msg;
          return;
        }
        const errIndex = Number(match[1]);
        const field = match[2];
        if (errIndex < index) {
          next[key] = msg;
        } else if (errIndex > index) {
          next[`additionalContacts.${errIndex - 1}.${field}`] = msg;
        }
      });
      return next;
    });
  };

  const handleAdditionalContactChange = (
    index: number,
    field: keyof ContactInfo,
    value: string,
  ) => {
    // Cập nhật thông tin người phụ trách bổ sung theo chỉ số.
    const normalizedValue = field === "phone" ? formatPhoneInput(value) : value;

    setAdditionalContacts((prev) =>
      prev.map((contact, i) =>
        i === index ? { ...contact, [field]: normalizedValue } : contact,
      ),
    );

    const key = `additionalContacts.${index}.${field}`;
    validateField(key, normalizedValue);
  };

  const handleSubmit = async () => {
    // Validate toàn bộ form và gọi hàm onSubmit từ trang cha.
    const nextErrors = validatePartner(values, additionalContacts);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (isMobile) stepper.focusFirstErrorStep(nextErrors);
      return;
    }

    if (onSubmit) {
      setLoading(true);
      try {
        await onSubmit(values, additionalContacts);
      } catch (err) {
        console.log(err);
      } finally {
        setLoading(false);
      }
    }
  };

  const displayValue = (value?: string) => {
    // Hiển thị giá trị chuỗi an toàn không null.
    return value ?? "";
  };

  const displayPlaceholder = (placeholder: string) => {
    // Ẩn placeholder khi ở chế độ xem chi tiết.
    return readOnly ? undefined : placeholder;
  };

  const renderError = (field: string) => {
    // Hiển thị thông báo lỗi validation nếu có.
    return !readOnly && errors[field] ? (
      <span className={styles.fieldError} role="alert">
        {errors[field]}
      </span>
    ) : null;
  };

  const isIndividual = values.partnerType === "individual";
  const isMobile = useIsMobile();

  const steps = React.useMemo(() => {
    if (isIndividual) {
      const list = [
        { key: "personal", shortLabel: "Cá nhân", label: "1. Thông tin cá nhân" },
        { key: "industry", shortLabel: "Ngành nghề", label: "2. Ngành - Lĩnh vực" },
      ];
      if (mode !== "create") {
        list.push({
          key: "account",
          shortLabel: "Tài khoản",
          label: "3. Thông tin tài khoản",
        });
      }
      return list;
    }
    return [
      { key: "company", shortLabel: "Doanh nghiệp", label: "1–2. Doanh nghiệp & Ngành" },
      { key: "leader", shortLabel: "Lãnh đạo", label: "3. Lãnh đạo đơn vị" },
      {
        key: "contacts",
        shortLabel: "Liên hệ",
        label:
          mode === "create"
            ? "4. Phụ trách kết nối"
            : "4–5. Phụ trách & Tài khoản",
      },
    ];
  }, [isIndividual, mode]);

  const getStepForField = React.useCallback(
    (field: string) => {
      if (isIndividual) {
        if (field.startsWith("industryInfo.")) return 1;
        if (field === "isActive") return mode !== "create" ? 2 : 1;
        return 0;
      }
      if (field.startsWith("leader")) return 1;
      if (
        field.startsWith("contact") ||
        field.startsWith("additionalContacts.") ||
        field === "isActive"
      ) {
        return 2;
      }
      return 0;
    },
    [isIndividual, mode],
  );

  const validateStep = React.useCallback(
    (stepIndex: number) => {
      const allErrors = validatePartner(values, additionalContacts);
      const stepErrors: Record<string, string> = {};
      Object.entries(allErrors).forEach(([key, msg]) => {
        if (msg && getStepForField(key) === stepIndex) {
          stepErrors[key] = msg;
        }
      });
      setErrors((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((key) => {
          if (getStepForField(key) === stepIndex) {
            delete next[key];
          }
        });
        return { ...next, ...stepErrors };
      });
      return Object.keys(stepErrors).length === 0;
    },
    [additionalContacts, getStepForField, values],
  );

  const stepper = useMobileStepForm({
    mode,
    steps,
    errors,
    getStepForField,
    validateStep,
  });

  const showMobileStepper = isMobile && !readOnly;
  const showStep = (stepIndex: number) =>
    !showMobileStepper || stepper.activeStep === stepIndex;

  const loginCodeForEdit = isIndividual
    ? values.personalInfo.loginCode
    : values.loginCode;

  const selectedIndustry = Array.isArray(values.industryInfo.industry)
    ? (values.industryInfo.industry[0] ?? "")
    : values.industryInfo.industry;
  const selectedField = Array.isArray(values.industryInfo.field)
    ? (values.industryInfo.field[0] ?? "")
    : values.industryInfo.field;

  const { industries, fields } = useCategoryOptions({
    industries: isIndividual,
    fields: isIndividual,
    industryCode: selectedIndustry,
    freshness: mode === "view" ? "cache-first" : "swr",
  });

  const { handleIndustryChange, handleFieldChange } = useIndustryFieldSelect({
    fields,
    industry: selectedIndustry,
    field: selectedField,
    readOnly,
    onIndustryChange: (v) => handleIndustryInfoChange("industry", v),
    onFieldChange: (v) => handleIndustryInfoChange("field", v),
  });

  return (
    <div
      className={[
        styles.container,
        "mobile-form-surface",
        readOnly ? "mobile-view-cards" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className={styles.content}>
        <h1 className={styles.title}>{title ?? TITLES[mode]}</h1>

        <form
          className={formStyles.mobileLabelTop}
          noValidate
          onKeyDown={createFormKeyDown({
            validateField: (name) => {
              if (errors[name]) return false;
              const allErrors = validatePartner(values, additionalContacts);
              if (allErrors[name]) {
                setErrors((prev) => ({ ...prev, [name]: allErrors[name] }));
                return false;
              }
              return true;
            },
          })}
        >
          {showMobileStepper && (
            <MobileFormStepper
              steps={stepper.enrichedSteps}
              activeStep={stepper.activeStep}
              maxReachedStep={stepper.maxReachedStep}
              mode={mode === "create" ? "linear" : "free"}
              onStepChange={stepper.selectStep}
            />
          )}

          <div
            className={`${styles.formGrid} ${
              readOnly ? styles.detailReadOnly : ""
            }`}
          >
            {/* CỘT TRÁI */}
            {showStep(0) && (
            <div className={styles.leftColumn}>
              {/* Loại đối tác */}
              <section className={styles.sectionGroup}>
                <h2 className={styles.sectionTitle}>Loại đối tác</h2>
                <div
                  style={{
                    pointerEvents: lockedInEdit ? "none" : "auto",
                  }}
                >
                  <section className={styles.typeSection}>
                    <Radio
                      label="Phân loại"
                      required
                      name="partnerType"
                      options={partnerTypeOptions}
                      value={values.partnerType}
                      onChange={(value) => updateValue("partnerType", value)}
                      readOnly={lockedInEdit}
                    />
                  </section>
                </div>
              </section>

              {isIndividual ? (
                /* 1. Thông tin cá nhân */
                <section className={styles.sectionGroup}>
                  <h2 className={styles.sectionTitle}>1. Thông tin cá nhân</h2>
                  <div className={styles.sectionCard}>
                    <Input
                      name="loginCode"
                      label="Mã đối tác"
                      value={values.personalInfo.loginCode}
                      onChange={(val) =>
                        handlePersonalInfoChange("loginCode", val)
                      }
                      placeholder={readOnly ? undefined : "Nhập mã đối tác"}
                      required
                      readOnly={lockedInEdit}
                      error={
                        readOnly ? undefined : errors["personalInfo.loginCode"]
                      }
                    />
                    <Input
                      name="cardCode"
                      label="Mã thẻ"
                      value={values.personalInfo.cardCode}
                      onChange={(val) =>
                        handlePersonalInfoChange("cardCode", val)
                      }
                      placeholder={readOnly ? undefined : "Nhập mã thẻ"}
                      readOnly={readOnly}
                    />
                    <Input
                      name="fullName"
                      label="Họ và tên"
                      value={values.personalInfo.fullName}
                      onChange={(val) =>
                        handlePersonalInfoChange("fullName", val)
                      }
                      placeholder={readOnly ? undefined : "Nhập họ và tên"}
                      required
                      readOnly={readOnly}
                      error={
                        readOnly ? undefined : errors["personalInfo.fullName"]
                      }
                    />
                    <Input
                      name="position"
                      label="Chức vụ"
                      value={values.personalInfo.position}
                      onChange={(val) =>
                        handlePersonalInfoChange("position", val)
                      }
                      placeholder={readOnly ? undefined : "Nhập chức vụ"}
                      readOnly={readOnly}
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
                        name="gender"
                        options={genderOptions}
                        value={values.personalInfo.gender}
                        onChange={(val) =>
                          handlePersonalInfoChange("gender", val)
                        }
                        readOnly={readOnly}
                        error={
                          readOnly ? undefined : errors["personalInfo.gender"]
                        }
                      />
                    </div>
                    <Input
                      type="tel"
                      name="phone"
                      label="Số điện thoại"
                      value={values.personalInfo.phone}
                      onChange={(val) =>
                        handlePersonalInfoChange("phone", formatPhoneInput(val))
                      }
                      placeholder={readOnly ? undefined : "Nhập số điện thoại"}
                      readOnly={readOnly}
                      error={
                        readOnly ? undefined : errors["personalInfo.phone"]
                      }
                    />
                    <Input
                      name="email"
                      label="Email"
                      value={values.personalInfo.email}
                      onChange={(val) =>
                        handlePersonalInfoChange("email", val)
                      }
                      placeholder={readOnly ? undefined : "Nhập địa chỉ email"}
                      required
                      readOnly={readOnly}
                      error={
                        readOnly ? undefined : errors["personalInfo.email"]
                      }
                    />
                    <div
                      className={styles.fieldRow}
                      style={{
                        pointerEvents: readOnly ? "none" : "auto",
                      }}
                    >
                      <Radio
                        label="Phân loại"
                        name="emailRegion"
                        options={regionOptions}
                        value={values.personalInfo.emailRegion}
                        onChange={(val) =>
                          handlePersonalInfoChange("emailRegion", val)
                        }
                        readOnly={readOnly}
                      />
                    </div>
                    <Input
                      name="organization"
                      label="Đơn vị công tác"
                      value={values.personalInfo.organization}
                      onChange={(val) =>
                        handlePersonalInfoChange("organization", val)
                      }
                      placeholder={
                        readOnly ? undefined : "Nhập đơn vị công tác"
                      }
                      readOnly={readOnly}
                    />
                  </div>
                </section>
              ) : (
                /* 1. Thông tin doanh nghiệp */
                <section className={styles.sectionGroup}>
                  <h2 className={styles.sectionTitle}>
                    1. Thông tin doanh nghiệp
                  </h2>
                  <div className={styles.sectionCard}>
                    <Input
                      name="loginCode"
                      label="Mã đăng nhập"
                      value={displayValue(values.loginCode)}
                      onChange={(value) => updateValue("loginCode", value)}
                      placeholder={displayPlaceholder("Nhập mã đăng nhập")}
                      required
                      readOnly={lockedInEdit}
                      error={readOnly ? undefined : errors.loginCode}
                    />
                    <Input
                      name="cardCode"
                      label="Mã thẻ"
                      value={displayValue(values.cardCode)}
                      onChange={(value) => updateValue("cardCode", value)}
                      placeholder={displayPlaceholder("Nhập mã thẻ")}
                      readOnly={readOnly}
                    />
                    <Input
                      name="companyNameVi"
                      label="Tên doanh nghiệp (Tiếng Việt)"
                      value={displayValue(values.companyNameVi)}
                      onChange={(value) => updateValue("companyNameVi", value)}
                      placeholder={displayPlaceholder("Nhập tên doanh nghiệp")}
                      required
                      readOnly={readOnly}
                      error={readOnly ? undefined : errors.companyNameVi}
                    />
                    <Input
                      name="companyNameEn"
                      label="Tên doanh nghiệp (Tiếng Anh)"
                      value={displayValue(values.companyNameEn)}
                      onChange={(value) => updateValue("companyNameEn", value)}
                      placeholder={displayPlaceholder("Nhập tên doanh nghiệp")}
                      readOnly={readOnly}
                    />
                    <Input
                      name="companyNameShort"
                      label="Tên doanh nghiệp (Tên viết tắt)"
                      value={displayValue(values.companyNameShort)}
                      onChange={(value) =>
                        updateValue("companyNameShort", value)
                      }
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
                        onChange={(value) => updateValue("category1", value)}
                        readOnly={readOnly}
                      />
                      {renderError("category1")}
                    </div>
                    <Input
                      name="headquartersAddress"
                      label="Địa chỉ trụ sở chính"
                      value={displayValue(values.headquartersAddress)}
                      onChange={(value) =>
                        updateValue("headquartersAddress", value)
                      }
                      placeholder={displayPlaceholder(
                        "Nhập địa chỉ trụ sở chính",
                      )}
                      required
                      readOnly={readOnly}
                      error={readOnly ? undefined : errors.headquartersAddress}
                    />
                    <Input
                      name="branchAddress"
                      label="Địa chỉ văn phòng giao dịch"
                      value={displayValue(values.branchAddress)}
                      onChange={(value) => updateValue("branchAddress", value)}
                      placeholder={displayPlaceholder(
                        "Nhập địa chỉ văn phòng giao dịch",
                      )}
                      readOnly={readOnly}
                    />
                    <Input
                      name="taxCode"
                      label="Mã số thuế"
                      inputMode="numeric"
                      value={displayValue(values.taxCode)}
                      onChange={(value) => updateValue("taxCode", value)}
                      placeholder={displayPlaceholder("Nhập mã số thuế")}
                      readOnly={readOnly}
                    />
                    <Input
                      type="tel"
                      name="companyPhone"
                      label="Số điện thoại"
                      value={displayValue(values.companyPhone)}
                      onChange={(value) =>
                        updateValue("companyPhone", formatPhoneInput(value))
                      }
                      placeholder={displayPlaceholder("Nhập số điện thoại")}
                      readOnly={readOnly}
                      error={readOnly ? undefined : errors.companyPhone}
                    />
                    <Input
                      name="website"
                      label="Website"
                      value={displayValue(values.website)}
                      onChange={(value) => updateValue("website", value)}
                      placeholder={displayPlaceholder("Nhập website")}
                      readOnly={readOnly}
                    />
                  </div>
                </section>
              )}
            </div>
            )}

            {/* CỘT PHẢI */}
            {(isIndividual
              ? showStep(1) || showStep(2)
              : showStep(1) || showStep(2)) && (
            <div className={styles.rightColumn}>
              {isIndividual ? (
                /* 2. Ngành - Lĩnh vực */
                showStep(1) && (
                <section className={styles.sectionGroup}>
                  <h2 className={styles.sectionTitle}>2. Ngành - Lĩnh vực</h2>
                  <div
                    className={`${styles.sectionCard} ${
                      readOnly ? styles.industryReadOnly : ""
                    }`}
                  >
                    <div>
                      <Select
                        label="Ngành"
                        value={values.industryInfo.industry}
                        onChange={handleIndustryChange}
                        placeholder="Chọn ngành"
                        options={industries}
                        readOnly={readOnly}
                      />
                    </div>
                    <div>
                      <Select
                        label="Lĩnh vực"
                        value={values.industryInfo.field}
                        onChange={handleFieldChange}
                        placeholder="Chọn lĩnh vực"
                        options={fields}
                        readOnly={readOnly}
                      />
                    </div>
                  </div>
                </section>
                )
              ) : (
                /* Doanh nghiệp: Lãnh đạo & Phụ trách kết nối */
                <>
                  {showStep(1) && (
                  <section className={styles.sectionGroup}>
                    <h2 className={styles.sectionTitle}>3. Lãnh đạo đơn vị</h2>
                    <div
                      className={`${styles.sectionCard} ${styles.leaderCard}`}
                    >
                      <Input
                        name="leaderName"
                        label="Họ và tên"
                        value={displayValue(values.leaderName)}
                        onChange={(value) => updateValue("leaderName", value)}
                        placeholder={displayPlaceholder("Nhập họ và tên")}
                        readOnly={readOnly}
                      />
                      <Input
                        name="leaderPosition"
                        label="Chức vụ"
                        value={displayValue(values.leaderPosition)}
                        onChange={(value) =>
                          updateValue("leaderPosition", value)
                        }
                        placeholder={displayPlaceholder("Nhập chức vụ")}
                        readOnly={readOnly}
                      />
                      <Input
                        type="tel"
                        name="leaderPhone"
                        label="Số điện thoại"
                        value={displayValue(values.leaderPhone)}
                        onChange={(value) =>
                          updateValue("leaderPhone", formatPhoneInput(value))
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
                          onChange={(value) =>
                            updateValue("leaderGender", value)
                          }
                          readOnly={readOnly}
                          error={readOnly ? undefined : errors.leaderGender}
                        />
                      </div>
                      <Input
                        name="leaderEmail"
                        label="Email liên hệ trực tiếp"
                        value={displayValue(values.leaderEmail)}
                        onChange={(value) => updateValue("leaderEmail", value)}
                        placeholder={displayPlaceholder("Nhập địa chỉ email")}
                        required
                        readOnly={readOnly}
                        error={readOnly ? undefined : errors.leaderEmail}
                      />
                    </div>
                  </section>
                  )}

                  {showStep(2) && (
                  <section className={styles.sectionGroup}>
                    <h2 className={styles.sectionTitle}>
                      4. Phụ trách kết nối
                    </h2>
                    <div
                      className={`${styles.sectionCard} ${styles.connectionCard}`}
                    >
                      <Input
                        name="contactName"
                        label="Họ và tên"
                        value={displayValue(values.contactName)}
                        onChange={(value) => updateValue("contactName", value)}
                        placeholder={displayPlaceholder("Nhập họ và tên")}
                        readOnly={readOnly}
                      />
                      <Input
                        name="contactPosition"
                        label="Chức vụ"
                        value={displayValue(values.contactPosition)}
                        onChange={(value) =>
                          updateValue("contactPosition", value)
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
                          updateValue("contactPhone", formatPhoneInput(value))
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
                            updateValue("contactGender", value)
                          }
                          readOnly={readOnly}
                          error={readOnly ? undefined : errors.contactGender}
                        />
                      </div>
                      <Input
                        name="contactEmail"
                        label="Email liên hệ trực tiếp"
                        value={displayValue(values.contactEmail)}
                        onChange={(value) => updateValue("contactEmail", value)}
                        placeholder={displayPlaceholder("Nhập địa chỉ email")}
                        required
                        readOnly={readOnly}
                        error={readOnly ? undefined : errors.contactEmail}
                      />

                      {/* Danh sách người phụ trách bổ sung */}
                      {additionalContacts.map((contact, index) => (
                        <div key={index} className={styles.additionalContact}>
                          {!readOnly && (
                            <button
                              type="button"
                              className={styles.removeContactBtn}
                              disabled={loading}
                              onClick={() =>
                                handleRemoveAdditionalContact(index)
                              }
                              title="Xóa người phụ trách"
                              aria-label="Xóa người phụ trách"
                            >
                              <img src={DeleteIcon} alt="Xóa" />
                            </button>
                          )}

                          <Input
                            name={`additionalContactName-${index}`}
                            label="Họ và tên"
                            value={displayValue(contact.name)}
                            onChange={(value) =>
                              handleAdditionalContactChange(
                                index,
                                "name",
                                value,
                              )
                            }
                            placeholder={displayPlaceholder("Nhập họ và tên")}
                            readOnly={readOnly}
                          />
                          <Input
                            name={`additionalContactPosition-${index}`}
                            label="Chức vụ"
                            value={displayValue(contact.position)}
                            onChange={(value) =>
                              handleAdditionalContactChange(
                                index,
                                "position",
                                value,
                              )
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
                              handleAdditionalContactChange(
                                index,
                                "phone",
                                formatPhoneInput(value),
                              )
                            }
                            placeholder={displayPlaceholder(
                              "Nhập số điện thoại",
                            )}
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
                              required
                              name={`additionalContactGender-${index}`}
                              options={genderOptions}
                              value={contact.gender}
                              onChange={(value) =>
                                handleAdditionalContactChange(
                                  index,
                                  "gender",
                                  value,
                                )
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
                            required
                            value={displayValue(contact.email)}
                            onChange={(value) =>
                              handleAdditionalContactChange(
                                index,
                                "email",
                                value,
                              )
                            }
                            placeholder={displayPlaceholder(
                              "Nhập địa chỉ email",
                            )}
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
                          disabled={loading}
                          onClick={handleAddContact}
                        >
                          <img src={Component1} alt="" />
                          <span>Thêm người phụ trách</span>
                        </button>
                      )}
                    </div>
                  </section>
                  )}
                </>
              )}

              {(isIndividual ? showStep(2) : showStep(2)) && mode !== "create" && (
                <section className={styles.sectionGroup}>
                  <h2 className={styles.sectionTitle}>
                    {isIndividual ? "3" : "5"}. Thông tin tài khoản
                  </h2>
                  <div className={styles.sectionCard}>
                    <Input
                      name="accountLoginCode"
                      label="Thông tin đăng nhập"
                      readOnly
                      value={loginCodeForEdit}
                      onChange={() => undefined}
                    />
                    <div
                      className={styles.fieldRow}
                      style={{
                        pointerEvents: readOnly ? "none" : "auto",
                      }}
                    >
                      <Radio
                        name="partner-active"
                        label="Tình trạng hoạt động"
                        readOnly={readOnly}
                        options={activeOptions}
                        value={values.isActive !== false ? "active" : "inactive"}
                        onChange={(value) =>
                          updateValue("isActive", value === "active")
                        }
                      />
                    </div>
                  </div>
                </section>
              )}
            </div>
            )}
          </div>

          {/* FOOTER ACTIONS TỰ ĐỘNG THEO MODE */}
          <div className={`${styles.actions} mobile-sticky-pill`}>
            {mode === "view" ? (
              <>
                <Button
                  text="Đóng"
                  primary={false}
                  onClick={onClose ?? (() => goBack("/customers/partners"))}
                />
                {canEdit && hasPermission("6.3") && (
                  <Button
                    text="Chỉnh sửa"
                    onClick={() =>
                      navigate(`/customers/partners/${loginCodeForEdit}/edit`, {
                        state: { partnerType: values.partnerType },
                      })
                    }
                  />
                )}
              </>
            ) : mode === "create" ? (
              showMobileStepper ? (
                <>
                  <Button
                    text={stepper.isFirstStep ? "Hủy" : "← Quay lại"}
                    primary={false}
                    disabled={loading}
                    onClick={() =>
                      stepper.isFirstStep
                        ? requestCancel()
                        : stepper.goPrev()
                    }
                  />
                  {stepper.isLastStep ? (
                    <Button text="Thêm" loading={loading} onClick={handleSubmit} />
                  ) : (
                    <Button
                      text="Tiếp theo →"
                      onClick={() => stepper.goNext()}
                    />
                  )}
                </>
              ) : (
                <>
                  <Button
                    text="Hủy"
                    primary={false}
                    disabled={loading}
                    onClick={requestCancel}
                  />
                  <Button text="Thêm" loading={loading} onClick={handleSubmit} />
                </>
              )
            ) : (
              <>
                <Button
                  text="Hủy"
                  primary={false}
                  disabled={loading}
                  onClick={requestCancel}
                />
                <Button text="Lưu" loading={loading} onClick={handleSubmit} />
              </>
            )}
          </div>
          {cancelModal}
        </form>
      </div>
    </div>
  );
};

export default PartnerForm;
