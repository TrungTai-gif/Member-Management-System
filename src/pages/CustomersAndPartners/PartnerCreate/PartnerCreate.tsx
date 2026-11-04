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

import styles from "./PartnerCreate.module.css";

const LIST_PATH = "/customers/partners";
const VALID_CATEGORIES = ["vn", "intl"];

const getErrorMessage = (fieldName: string) => `Vui lòng nhập ${fieldName}`;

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
    clearError(String(key));
  };

  const handlePersonalInfoChange = (
    field: keyof PersonalInfoValues,
    value: string
  ) => {
    setValues((prev) => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [field]: value },
    }));

    clearError(`personalInfo.${field}`);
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
  };

  const handleSave = () => {
    const isIndividual = values.partnerType === "individual";
    const nextErrors: Record<string, string> = {};

    const requiredFields = isIndividual
      ? [
          {
            key: "personalInfo.partnerCode",
            value: values.personalInfo.partnerCode,
            label: "Mã đối tác",
          },
          {
            key: "personalInfo.fullName",
            value: values.personalInfo.fullName,
            label: "Họ và tên",
          },
        ]
      : [
          {
            key: "loginCode",
            value: values.loginCode,
            label: "Mã đăng nhập",
          },
          {
            key: "companyNameVi",
            value: values.companyNameVi,
            label: "Tên doanh nghiệp (Tiếng Việt)",
          },
          {
            key: "headquartersAddress",
            value: values.headquartersAddress,
            label: "Địa chỉ trụ sở chính",
          },
          {
            key: "leaderEmail",
            value: values.leaderEmail,
            label: "Email liên hệ trực tiếp",
          },
          {
            key: "contactEmail",
            value: values.contactEmail,
            label: "Email liên hệ trực tiếp",
          },
        ];

    requiredFields.forEach(({ key, value, label }) => {
      if (!value.trim()) {
        nextErrors[key] = getErrorMessage(label);
      }
    });

    const category = isIndividual
      ? values.personalInfo.emailRegion
      : values.category1;

    if (!isIndividual && (!category || !VALID_CATEGORIES.includes(category))) {
      nextErrors.category1 = getErrorMessage("Phân loại");
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    addPartner({
      partnerCode: (isIndividual
        ? values.personalInfo.partnerCode
        : values.loginCode
      ).trim(),
      cardCode: (isIndividual
        ? values.personalInfo.cardCode
        : values.cardCode
      ).trim(),
      name: (isIndividual
        ? values.personalInfo.fullName
        : values.companyNameVi
      ).trim(),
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
