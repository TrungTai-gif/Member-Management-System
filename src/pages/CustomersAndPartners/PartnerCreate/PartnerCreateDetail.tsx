import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import Button from "../../../components/Button/Button";
import {
  getPartners,
  subscribePartners,
  updatePartner,
} from "../../../data/partners.mock";

import type {
  Partner,
  PartnerCategory,
  PartnerType,
} from "../../../types/typesPartner";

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

const getErrorMessage = (label: string) => `Vui lòng nhập ${label}`;

const mapPartnerToForm = (partner: Partner): FormValues => {
  const values = createEmptyValues();

  values.partnerType = partner.partnerType;
  values.loginCode = partner.partnerCode;
  values.cardCode = partner.cardCode;
  values.companyNameVi = partner.name;
  values.category1 = partner.category;

  values.personalInfo = {
    ...values.personalInfo,
    partnerCode: partner.partnerCode,
    cardCode: partner.cardCode,
    fullName: partner.name,
    emailRegion: partner.category,
  };

  return values;
};

const cloneValues = (values: FormValues): FormValues => ({
  ...values,
  personalInfo: { ...values.personalInfo },
  industryInfo: { ...values.industryInfo },
});

const PartnerCreateDetail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();

  const isEditRoute = location.pathname.endsWith("/edit");

  const partners = useSyncExternalStore(
    subscribePartners,
    getPartners,
    getPartners
  );

  const partner = partners.find((item) => item.id === id);

  const [values, setValues] = useState<FormValues>(createEmptyValues);
  const [originalValues, setOriginalValues] =
    useState<FormValues>(createEmptyValues);

  const [additionalContacts, setAdditionalContacts] = useState<ContactInfo[]>(
    []
  );
  const [originalContacts, setOriginalContacts] = useState<ContactInfo[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isEditing, setIsEditing] = useState(isEditRoute);

  const readOnly = !isEditing;

  useEffect(() => {
    if (!partner) return;

    const formValues = mapPartnerToForm(partner);

    setValues(formValues);
    setOriginalValues(cloneValues(formValues));
    setAdditionalContacts([]);
    setOriginalContacts([]);
    setErrors({});
    setIsEditing(location.pathname.endsWith("/edit"));
  }, [partner, location.pathname]);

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

  const handleEdit = () => {
    if (!id) return;

    setOriginalValues(cloneValues(values));
    setOriginalContacts(additionalContacts.map((contact) => ({ ...contact })));
    setErrors({});
    setIsEditing(true);

    navigate(`${LIST_PATH}/${id}/edit`);
  };

  const handleCancel = () => {
    if (!isEditing) {
      navigate(LIST_PATH);
      return;
    }

    setValues(cloneValues(originalValues));
    setAdditionalContacts(originalContacts.map((contact) => ({ ...contact })));
    setErrors({});
    setIsEditing(false);

    navigate(`${LIST_PATH}/${id}/detail`);
  };

  const handleSave = () => {
    if (!partner || !id) return;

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

    const categoryValue = isIndividual
      ? values.personalInfo.emailRegion
      : values.category1;

    if (!isIndividual && !VALID_CATEGORIES.includes(categoryValue)) {
      nextErrors.category1 = getErrorMessage("Phân loại");
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    updatePartner(id, {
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
      partnerType: (isIndividual ? "individual" : "company") as PartnerType,
      category: categoryValue as PartnerCategory,
      isActive: partner.isActive,
    });

    setErrors({});
    setIsEditing(false);
    navigate(`${LIST_PATH}/${id}/detail`);
  };

  if (!partner) {
    return (
      <div className={styles.container}>
        <div className={styles.content}>
          <h1 className={styles.title}>Không tìm thấy đối tác</h1>

          <div className={styles.actions}>
            <Button
              text="Đóng"
              primary={false}
              onClick={() => navigate(LIST_PATH)}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <h1 className={styles.title}>
          {isEditing ? "Chỉnh sửa đối tác" : "Chi tiết đối tác"}
        </h1>

        <PartnerForm
          values={values}
          errors={errors}
          readOnly={readOnly}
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
            text={isEditing ? "Hủy" : "Đóng"}
            primary={false}
            onClick={handleCancel}
          />

          {isEditing ? (
            <Button text="Lưu" onClick={handleSave} />
          ) : (
            <Button text="Chỉnh sửa" onClick={handleEdit} />
          )}
        </div>
      </div>
    </div>
  );
};

export default PartnerCreateDetail;
