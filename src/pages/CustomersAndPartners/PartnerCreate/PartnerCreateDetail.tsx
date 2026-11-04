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

import {
  validatePartner,
  validatePartnerField,
} from "../../../utils/validate/validatePartner";

import styles from "./PartnerCreate.module.css";

const LIST_PATH = "/customers/partners";

const mapPartnerToForm = (partner: Partner): FormValues => {
  const values = createEmptyValues();

  values.partnerType = partner.partnerType;
  values.loginCode = partner.loginCode;
  values.cardCode = partner.cardCode;
  values.companyNameVi = partner.name;
  values.category1 = partner.category;

  values.personalInfo = {
    ...values.personalInfo,
    loginCode: partner.loginCode,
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

  const partner = partners.find((item) => item.loginCode === id);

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

    navigate(`${LIST_PATH}/${id}`);
  };

  const handleSave = () => {
    if (!partner || !id) return;

    const nextErrors = validatePartner(values, additionalContacts);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    const isIndividual = values.partnerType === "individual";
    const code = isIndividual
      ? values.personalInfo.loginCode
      : values.loginCode;
    const name = isIndividual
      ? values.personalInfo.fullName
      : values.companyNameVi;
    const category = isIndividual
      ? values.personalInfo.emailRegion
      : values.category1;
    const cardCode = isIndividual
      ? values.personalInfo.cardCode
      : values.cardCode;

    updatePartner(id, {
      loginCode: code.trim(),
      cardCode: cardCode.trim(),
      name: name.trim(),
      partnerType: (isIndividual ? "individual" : "company") as PartnerType,
      category: category as PartnerCategory,
      isActive: partner.isActive,
    });

    setErrors({});
    setIsEditing(false);
    navigate(`${LIST_PATH}/${id}`);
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
          onValueChange={(k, v) => updateValue(k, v)}
          onPersonalInfoChange={handlePersonalInfoChange}
          onIndustryInfoChange={handleIndustryInfoChange}
          onAdditionalContactChange={handleAdditionalContactChange}
          onAddContact={handleAddContact}
        />

        <div className={styles.actions}>
          {readOnly ? (
            <>
              <Button
                text="Đóng"
                primary={false}
                onClick={() => navigate(LIST_PATH)}
              />
              <Button text="Chỉnh sửa" primary={true} onClick={handleEdit} />
            </>
          ) : (
            <>
              <Button text="Hủy" primary={false} onClick={handleCancel} />
              <Button text="Lưu" primary={true} onClick={handleSave} />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PartnerCreateDetail;
