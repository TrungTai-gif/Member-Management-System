
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "../../../components/Button/Button";
import { addPartner } from "../../../data/partners.mock";
import type { PersonalInfoValues } from "../../../features/PartnerCreate/PersonalInfoSection";
import type { IndustryInfoValues } from "../../../features/PartnerCreate/IndustrySection";

import PartnerForm, {
  createEmptyContact,
  createEmptyValues,
  type ContactInfo,
  type FormValues,
} from "./PartnerForm";

import { validatePartner } from "../../../utils/validate/validatePartner";
import { validateCommonField } from "../../../utils/validate/validateCommon";
import { formatPhoneInput } from "../../../utils/formatCustomer";
import { toast } from "../../../utils/toast";

import styles from "./PartnerCreate.module.css";

const LIST_PATH = "/customers/partners";

/**
 * Chuan hoa ten truong de validate dung ham dung chung.
 */
const getValidateField = (field: string): string => {
  if (field === "loginCode" && field.includes(".")) {
    return "partnerCode";
  }

  return field;
};

const PartnerCreate = () => {
  const navigate = useNavigate();

  const [values, setValues] = useState<FormValues>(createEmptyValues);
  const [additionalContacts, setAdditionalContacts] = useState<ContactInfo[]>(
    []
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  /**
   * Xoa loi cua mot truong.
   */
  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;

      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  /**
   * Validate mot truong va cap nhat loi.
   */
  const validateField = (field: string, value: string) => {
    const error = validateCommonField(getValidateField(field), value);

    if (error) {
      setErrors((prev) => ({ ...prev, [field]: error }));
    } else {
      clearError(field);
    }
  };

  /**
   * Cap nhat gia tri cua form.
   */
  const updateValue = <K extends keyof FormValues>(
    key: K,
    value: FormValues[K]
  ) => {
    const normalizedValue =
      key === "companyPhone" ||
      key === "leaderPhone" ||
      key === "contactPhone"
        ? formatPhoneInput(String(value))
        : value;

    setValues((prev) => ({ ...prev, [key]: normalizedValue }));

    validateField(String(key), String(normalizedValue ?? ""));
  };

  /**
   * Cap nhat thong tin ca nhan.
   */
  const handlePersonalInfoChange = (
    field: keyof PersonalInfoValues,
    value: string
  ) => {
    const normalizedValue =
      field === "phone" ? formatPhoneInput(value) : value;

    setValues((prev) => ({
      ...prev,
      personalInfo: {
        ...prev.personalInfo,
        [field]: normalizedValue,
      },
    }));

    const errorField =
      field === "loginCode" ? "partnerCode" : String(field);

    const error = validateCommonField(errorField, normalizedValue);
    const key = `personalInfo.${field}`;

    if (error) {
      setErrors((prev) => ({ ...prev, [key]: error }));
    } else {
      clearError(key);
    }
  };

  /**
   * Cap nhat thong tin nganh va linh vuc.
   */
  const handleIndustryInfoChange = (
    field: keyof IndustryInfoValues,
    value: string | string[]
  ) => {
    setValues((prev) => ({
      ...prev,
      industryInfo: { ...prev.industryInfo, [field]: value },
    }));
  };

  /**
   * Them nguoi phu trach moi.
   */
  const handleAddContact = () => {
    setAdditionalContacts((prev) => [...prev, createEmptyContact()]);
  };

  /**
   * Cap nhat thong tin nguoi phu trach bo sung.
   */
  const handleAdditionalContactChange = (
    index: number,
    field: keyof ContactInfo,
    value: string
  ) => {
    const normalizedValue =
      field === "phone" ? formatPhoneInput(value) : value;

    setAdditionalContacts((prev) =>
      prev.map((contact, i) =>
        i === index
          ? { ...contact, [field]: normalizedValue }
          : contact
      )
    );

    const key = `additionalContacts.${index}.${field}`;
    validateField(key, normalizedValue);
  };

  /**
   * Validate va luu thong tin doi tac.
   */
  const handleSave = () => {
    const nextErrors = validatePartner(values, additionalContacts);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    const isIndividual = values.partnerType === "individual";

    const partnerCode = isIndividual
      ? values.personalInfo.loginCode
      : values.loginCode;

    const partnerName = isIndividual
      ? values.personalInfo.fullName
      : values.companyNameVi;

    const category = isIndividual
      ? values.personalInfo.emailRegion
      : values.category1;

    const cardCode = isIndividual
      ? values.personalInfo.cardCode
      : values.cardCode;

    addPartner({
      loginCode: partnerCode.trim(),
      cardCode: cardCode.trim(),
      name: partnerName.trim(),
      partnerType: isIndividual ? "individual" : "company",
      category: category as "vn" | "intl",
      isActive: true,
    });
    toast.success(`Đã thêm đối tác ${partnerCode} - ${partnerName}`);

    navigate(LIST_PATH);
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <h1 className={styles.title}>Thêm đối tác</h1>

        <PartnerForm
          values={values}
          errors={errors}
          additionalContacts={additionalContacts}
          onValueChange={(key, value) => {
            updateValue(key, value);

            if (key === "partnerType") {
              setErrors({});
            }
          }}
          onPersonalInfoChange={handlePersonalInfoChange}
          onIndustryInfoChange={handleIndustryInfoChange}
          onAdditionalContactChange={handleAdditionalContactChange}
          onAddContact={handleAddContact}
        />

        <div className={styles.actions}>
          <Button
            text="Hủy"
            primary={false}
            onClick={() => navigate(-1)}
          />
          <Button text="Thêm" onClick={handleSave} />
        </div>
      </div>
    </div>
  );
};

export default PartnerCreate;
