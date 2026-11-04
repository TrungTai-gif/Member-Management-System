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

import {
  validatePartner,
  validatePartnerField,
} from "../../../utils/validate/validatePartner";

import styles from "./PartnerCreate.module.css";

const LIST_PATH = "/customers/partners";

const PartnerCreate = () => {
  const navigate = useNavigate();

  const [values, setValues] = useState<FormValues>(createEmptyValues);
  const [additionalContacts, setAdditionalContacts] = useState<ContactInfo[]>(
    []
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;

      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const updateValue = <K extends keyof FormValues>(
    key: K,
    value: FormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));

    const error = validatePartnerField(String(key), value);
    if (error) {
      setErrors((prev) => ({ ...prev, [String(key)]: error }));
    } else {
      clearError(String(key));
    }
  };

  const handlePersonalInfoChange = (
    field: keyof PersonalInfoValues,
    value: string
  ) => {
    setValues((prev) => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [field]: value },
    }));

    const error = validatePartnerField(field, value);
    if (error) {
      setErrors((prev) => ({ ...prev, [`personalInfo.${field}`]: error }));
    } else {
      clearError(`personalInfo.${field}`);
    }
  };

  const handleIndustryInfoChange = (
    field: keyof IndustryInfoValues,
    value: string | string[]
  ) => {
    setValues((prev) => ({
      ...prev,
      industryInfo: { ...prev.industryInfo, [field]: value },
    }));
  };

  const handleAddContact = () => {
    setAdditionalContacts((prev) => [...prev, createEmptyContact()]);
  };

  const handleAdditionalContactChange = (
    index: number,
    field: keyof ContactInfo,
    value: string
  ) => {
    setAdditionalContacts((prev) =>
      prev.map((contact, i) =>
        i === index ? { ...contact, [field]: value } : contact
      )
    );

    const error = validatePartnerField(field, value);
    if (error) {
      setErrors((prev) => ({
        ...prev,
        [`additionalContacts.${index}.${field}`]: error,
      }));
    } else {
      clearError(`additionalContacts.${index}.${field}`);
    }
  };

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
            onClick={() => navigate(LIST_PATH)}
          />
          <Button text="Thêm" onClick={handleSave} />
        </div>
      </div>
    </div>
  );
};

export default PartnerCreate;
