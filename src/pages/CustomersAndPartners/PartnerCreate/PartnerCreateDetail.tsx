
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

import { validatePartner } from "../../../utils/validate/validatePartner";
import { validateCommonField } from "../../../utils/validate/validateCommon";
import { formatPhoneInput } from "../../../utils/formatCustomer";
import { usePermission } from "../../../hooks/usePermission";

import styles from "./PartnerCreate.module.css";

const LIST_PATH = "/customers/partners";

/**
 * Chuyen thong tin doi tac sang du lieu cua form.
 */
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

/**
 * Sao chep gia tri form de luu trang thai ban dau.
 */
const cloneValues = (values: FormValues): FormValues => ({
  ...values,
  personalInfo: { ...values.personalInfo },
  industryInfo: { ...values.industryInfo },
});

/**
 * Xoa loi cua mot truong.
 */
const clearError = (
  setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>,
  field: string
) => {
  setErrors((prev) => {
    if (!prev[field]) return prev;

    const next = { ...prev };
    delete next[field];
    return next;
  });
};

const PartnerCreateDetail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = usePermission();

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

  /**
   * Validate mot truong bang validateCommon.
   */
  const validateField = (field: string, value: string) => {
    const error = validateCommonField(field, value);

    if (error) {
      setErrors((prev) => ({ ...prev, [field]: error }));
    } else {
      clearError(setErrors, field);
    }
  };

  /**
   * Cap nhat gia tri cua form.
   */
  const updateValue = <K extends keyof FormValues>(
    key: K,
    value: FormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));

    validateField(String(key), String(value ?? ""));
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

    const validateName =
      field === "loginCode" ? "partnerCode" : String(field);

    const error = validateCommonField(validateName, normalizedValue);
    const key = `personalInfo.${field}`;

    if (error) {
      setErrors((prev) => ({ ...prev, [key]: error }));
    } else {
      clearError(setErrors, key);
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
   * Chuyen form sang trang thai chinh sua.
   */
  const handleEdit = () => {
    if (!id) return;

    setOriginalValues(cloneValues(values));
    setOriginalContacts(additionalContacts.map((contact) => ({ ...contact })));
    setErrors({});
    setIsEditing(true);

    navigate(`${LIST_PATH}/${id}/edit`);
  };

  /**
   * Huy chinh sua va khoi phuc du lieu ban dau.
   */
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

  /**
   * Validate va luu thong tin doi tac.
   */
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
              onClick={() => navigate(-1)}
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
          onValueChange={(key, value) => updateValue(key, value)}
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
                onClick={() => navigate(-1)}
              />
              {hasPermission("6.3") && (
                <Button text="Chỉnh sửa" primary={true} onClick={handleEdit} />
              )}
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
