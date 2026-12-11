import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/Button/Button";
import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import Select from "../../../components/Select/Select";
import Status from "../../../components/Status/Status";
import ContactFields from "../../../features/Customers/ContactFields/ContactFields";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import FormSection from "../../../features/Customers/FormSection/FormSection";
import MobileFormStepper from "../../../components/MobileForm/MobileFormStepper";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { useMobileStepForm } from "../../../hooks/useMobileStepForm";
import {
  emptyContact,
  emptyEnterprise,
} from "../../../constants/initialValues";
import { activeOptions, sizeOptions } from "../../../constants/options";
import { getMemberTiers, type MemberTier } from "../../../services/apiMemberTier";
import type {
  Contact,
  EnterpriseFormValues,
  Errors,
  FormMode,
} from "../../../types/typesCustomer";
import {
  asArray,
  asString,
  formatMoneyInput,
  formatPhoneInput,
} from "../../../utils/formatCustomer";
import {
  validateEnterprise,
  validateEnterpriseField,
  validateContactField,
} from "../../../utils/validate/validateCustomer";
import { TODAY } from "../../../utils/validate/validateCommon";
import { createFormKeyDown } from "../../../utils/handleFormEnter";
import { usePermission } from "../../../hooks/usePermission";
import { useSafeBack } from "../../../hooks/useSafeBack";
import { useUnsavedCancel, toFormSnapshot } from "../../../hooks/useUnsavedCancel";
import { useCategoryOptions } from "../../../hooks/useCategoryOptions";
import { useIndustryFieldSelect } from "../../../hooks/useIndustryFieldSelect";
import styles from "./EnterpriseForm.module.css";
import formStyles from "../CustomerForm.module.css";
import DeleteIcon from "../../../assets/icons/ant-design_delete-outlined.svg";

type TextKey =
  | "loginCode"
  | "cardCode"
  | "nameVi"
  | "nameEn"
  | "shortName"
  | "headOffice"
  | "transactionOffice"
  | "taxCode"
  | "phone"
  | "website"
  | "fanpage"
  | "foundedDate"
  | "charterCapital"
  | "revenue2021"
  | "email"
  | "certificate"
  | "award"
  | "commendation";

const formatters: Partial<Record<TextKey, (value: string) => string>> = {
  phone: formatPhoneInput,
  charterCapital: formatMoneyInput,
  revenue2021: formatMoneyInput,
};

const MONEY_KEYS: TextKey[] = ["charterCapital", "revenue2021"];

const TITLES: Record<FormMode, string> = {
  create: "Thêm Khách hàng",
  view: "Chi tiết Khách hàng",
  edit: "Chỉnh sửa Khách hàng",
};

type EnterpriseFormProps = {
  mode: FormMode;
  title?: string;
  onClose?: () => void;
  canEdit?: boolean;
  initialValues?: EnterpriseFormValues;
  onSubmit?: (values: EnterpriseFormValues) => Promise<void>;
};

// Form khách hàng doanh nghiệp dùng chung cho 3 chế độ: thêm mới, xem chi tiết, chỉnh sửa.
const EnterpriseForm = ({
  mode,
  title,
  onClose,
  canEdit = true,
  initialValues,
  onSubmit,
}: EnterpriseFormProps) => {
  const navigate = useNavigate();
  const goBack = useSafeBack("/customers/enterprise");
  const { hasPermission } = usePermission();
  const readOnly = mode === "view";
  const [values, setValues] = useState<EnterpriseFormValues>(
    () => initialValues ?? emptyEnterprise(),
  );
  const [initialSnapshot] = useState(() =>
    toFormSnapshot(initialValues ?? emptyEnterprise()),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const isMobile = useIsMobile();
  const [memberTiers, setMemberTiers] = useState<MemberTier[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    getMemberTiers(true, controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setMemberTiers(list);
        }
      })
      .catch(() => {
        // Giữ form hoạt động bình thường nếu chưa có dữ liệu hạng thành viên
      });
    return () => controller.abort();
  }, []);

  const cancelTarget =
    mode === "edit" && values.loginCode
      ? `/customers/enterprise/${encodeURIComponent(values.loginCode)}`
      : "/customers/enterprise";
  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty: !readOnly && toFormSnapshot(values) !== initialSnapshot,
    onConfirmCancel: () => goBack(cancelTarget),
  });

  const steps = React.useMemo(
    () => [
      { key: "basic", shortLabel: "Doanh nghiệp", label: "1. Thông tin doanh nghiệp" },
      { key: "business", shortLabel: "Ngành & Quy mô", label: "2–5. Ngành, Thị trường & Quy mô" },
      { key: "leader", shortLabel: "Lãnh đạo", label: "6–7. Chứng chỉ & Lãnh đạo" },
      {
        key: "contacts",
        shortLabel: "Liên hệ",
        label:
          mode === "create"
            ? "8–10. Phụ trách, CLB & Hạng"
            : "8–11. Phụ trách, CLB & Tài khoản",
      },
    ],
    [mode],
  );

  const getStepForField = React.useCallback((field: string) => {
    if (
      field === "industry" ||
      field === "field" ||
      field === "markets" ||
      field === "targetCustomers" ||
      field === "size"
    ) {
      return 1;
    }
    if (
      field === "certificate" ||
      field === "award" ||
      field === "commendation" ||
      field.startsWith("leader.")
    ) {
      return 2;
    }
    if (
      field.startsWith("contacts.") ||
      field === "clubs" ||
      field === "isActive"
    ) {
      return 3;
    }
    return 0;
  }, []);

  const validateStep = React.useCallback(
    (stepIndex: number) => {
      const allErrors = validateEnterprise(values, mode);
      const stepErrors: Errors = {};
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
    [getStepForField, mode, values],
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

  const { industries, fields, markets, targetCustomers, certificates, clubs } =
    useCategoryOptions({
      industries: true,
      fields: true,
      markets: true,
      targetCustomers: true,
      certificates: true,
      clubs: true,
      industryCode: values.industry,
      freshness: mode === "view" ? "cache-first" : "swr",
    });

  const { handleIndustryChange, handleFieldChange } = useIndustryFieldSelect({
    fields,
    industry: values.industry,
    field: values.field,
    readOnly,
    onIndustryChange: (v) => set("industry", v),
    onFieldChange: (v) => set("field", v),
  });

  /* ---------------------------- cập nhật state ---------------------------- */
  // Xóa lỗi của một trường khi người dùng bắt đầu sửa lại trường đó.
  const clearError = (key: string) =>
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

  // Cập nhật giá trị một trường của form và validate regex realtime.
  const set = <K extends keyof EnterpriseFormValues>(
    key: K,
    value: EnterpriseFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    const error = validateEnterpriseField(key, value, mode);
    if (error) {
      setErrors((prev) => ({ ...prev, [key]: error }));
    } else {
      clearError(key);
    }
  };

  // Cập nhật một trường trong thông tin lãnh đạo đơn vị và validate regex realtime.
  const updateLeader = (field: keyof Contact, value: string) => {
    setValues((prev) => ({
      ...prev,
      leader: { ...prev.leader, [field]: value },
    }));
    const error = validateContactField(field, value);
    if (error) {
      setErrors((prev) => ({ ...prev, [`leader.${field}`]: error }));
    } else {
      clearError(`leader.${field}`);
    }
  };

  // Cập nhật một trường của người phụ trách kết nối tại vị trí index và validate regex realtime.
  const updateContact = (
    index: number,
    field: keyof Contact,
    value: string,
  ) => {
    setValues((prev) => ({
      ...prev,
      contacts: prev.contacts.map((contact, i) =>
        i === index ? { ...contact, [field]: value } : contact,
      ),
    }));
    const error = validateContactField(field, value);
    if (error) {
      setErrors((prev) => ({ ...prev, [`contacts.${index}.${field}`]: error }));
    } else {
      clearError(`contacts.${index}.${field}`);
    }
  };

  // Thêm một người phụ trách kết nối mới (rỗng) vào danh sách.
  const addContact = () =>
    setValues((prev) => ({
      ...prev,
      contacts: [...prev.contacts, emptyContact()],
    }));

  // Xóa một người phụ trách kết nối tại vị trí index và cập nhật lại index lỗi.
  const removeContact = (index: number) => {
    setValues((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((_, i) => i !== index),
    }));
    setErrors((prev) => {
      const next: Errors = {};
      Object.entries(prev).forEach(([key, msg]) => {
        const match = key.match(/^contacts\.(\d+)\.(.+)$/);
        if (!match) {
          next[key] = msg;
          return;
        }
        const errIndex = Number(match[1]);
        const field = match[2];
        if (errIndex < index) {
          next[key] = msg;
        } else if (errIndex > index) {
          next[`contacts.${errIndex - 1}.${field}`] = msg;
        }
      });
      return next;
    });
  };

  /* -------------------------------- hành động ------------------------------- */

  // Tái sử dụng validation hiện có để Enter không bỏ qua ô chưa hợp lệ.
  const validateField = (name: string) => {
    if (errors[name]) return false;
    const allErrors = validateEnterprise(values, mode);
    const error = allErrors[name];
    if (error) {
      setErrors((prev) => ({ ...prev, [name]: error }));
      return false;
    }
    return true;
  };

  // handleSubmit
  const handleSubmit = async () => {
    if (showMobileStepper && mode === "create" && !stepper.isLastStep) {
      stepper.goNext();
      return;
    }
    const nextErrors = validateEnterprise(values, mode);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (isMobile) stepper.focusFirstErrorStep(nextErrors);
      return;
    }
    setLoading(true);
    try {
      if (onSubmit) {
        await onSubmit(values);
      }
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  /* --------------------------------- render --------------------------------- */
  // Trả về placeholder; ở chế độ chỉ xem thì hiển thị "-".
  const ph = (text: string) => (readOnly ? "-" : text);

  // Tạo ô nhập văn bản cho một trường, tự định dạng khi nhập và thêm "VNĐ" cho trường tiền ở chế độ xem.
  const text = (
    key: TextKey,
    label: string,
    placeholder: string,
    required = false,
    type?: string,
    max?: string,
    inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"],
  ) => {
    const raw = values[key];
    const display =
      readOnly && raw && MONEY_KEYS.includes(key) ? `${raw} VNĐ` : raw;

    return (
      <Input
        name={key}
        type={type}
        inputMode={inputMode}
        label={label}
        placeholder={ph(placeholder)}
        required={required}
        readOnly={readOnly || (mode !== "create" && key === "loginCode")}
        value={display ?? ""}
        onChange={(v) => set(key, (formatters[key] ?? ((x: string) => x))(v))}
        error={errors[key]}
        max={max}
      />
    );
  };

  const footer =
    mode === "view" ? (
      <>
        <Button
          text="Đóng"
          primary={false}
          onClick={onClose ?? (() => goBack("/customers/enterprise"))}
        />
        {canEdit && hasPermission("4.3") && (
          <Button
            text="Chỉnh sửa"
            loading={loading}
            onClick={() =>
              values.loginCode &&
              navigate(`/customers/enterprise/${values.loginCode}/edit`, {
                state: { customer: values },
              })
            }
          />
        )}
      </>
    ) : showMobileStepper && mode === "create" ? (
      <>
        <Button
          text={stepper.isFirstStep ? "Hủy" : "← Quay lại"}
          primary={false}
          disabled={loading}
          onClick={() => {
            if (stepper.isFirstStep) {
              requestCancel();
            } else {
              stepper.goPrev();
            }
          }}
        />
        {stepper.isLastStep ? (
          <Button
            key="mobile-step-submit"
            type="submit"
            text="Thêm"
            loading={loading}
          />
        ) : (
          <Button
            key="mobile-step-next"
            type="button"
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
        <Button
          type="submit"
          text={mode === "create" ? "Thêm" : "Lưu"}
          loading={loading}
        />
      </>
    );

  return (
    <form
      className={formStyles.mobileLabelTop}
      noValidate
      onKeyDown={createFormKeyDown({ validateField })}
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
    >
      <CustomerFormLayout
        title={title ?? TITLES[mode]}
        locked={readOnly}
        footer={footer}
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

        <div className={styles.columns}>
          {/* ============================ CỘT TRÁI ============================ */}
          {(showStep(0) || showStep(1)) && (
          <div className={styles.column}>
            {showStep(0) && (
            <FormSection title="1. Thông tin doanh nghiệp">
              {text(
                "loginCode",
                mode === "create" ? "Mã đăng nhập" : "Mã Khách hàng",
                "Nhập mã Khách hàng",
                true,
              )}
              {text("cardCode", "Mã thẻ", "Nhập mã thẻ")}
              {text(
                "nameVi",
                "Tên doanh nghiệp (Tiếng Việt)",
                "Nhập tên doanh nghiệp",
                true,
              )}
              {text(
                "nameEn",
                "Tên doanh nghiệp (Tiếng Anh)",
                "Nhập tên doanh nghiệp",
              )}
              {text(
                "shortName",
                "Tên doanh nghiệp (Tên viết tắt)",
                "Nhập tên doanh nghiệp",
              )}
              {text(
                "headOffice",
                "Địa chỉ trụ sở chính",
                "Nhập địa chỉ trụ sở chính",
                true,
              )}
              {text(
                "transactionOffice",
                "Địa chỉ văn phòng giao dịch",
                "Nhập địa chỉ văn phòng giao dịch",
              )}
              {text(
                "taxCode",
                "Mã số thuế",
                "Nhập mã số thuế",
                false,
                "text",
                undefined,
                "numeric",
              )}
              {text(
                "phone",
                "Số điện thoại",
                "Nhập số điện thoại",
                true,
                "tel",
              )}
              {text("website", "Website", "Nhập website")}
              {text("fanpage", "Fanpage", "Nhập fanpage")}
              {text(
                "foundedDate",
                "Ngày thành lập",
                "Nhập ngày thành lập",
                false,
                "date",
                `${TODAY}`,
              )}
              {text(
                "charterCapital",
                "Vốn điều lệ",
                "Nhập số vốn điều lệ",
                false,
                "text",
                undefined,
                "numeric",
              )}
              {text(
                "revenue2021",
                mode === "create"
                  ? "Doanh thu trước gia nhập"
                  : "Doanh thu năm 2021",
                "Nhập doanh thu năm 2021",
                false,
                "text",
                undefined,
                "numeric",
              )}
              {text("email", "Email", "Nhập email", true)}
            </FormSection>
            )}

            {showStep(1) && (
            <>
            <FormSection title="2. Ngành - Lĩnh vực">
              <Select
                label="Ngành"
                placeholder={ph("Chọn ngành")}
                options={industries}
                value={values.industry}
                onChange={handleIndustryChange}
                readOnly={readOnly}
              />
              <Select
                label="Lĩnh vực"
                placeholder={ph("Chọn lĩnh vực")}
                options={fields}
                value={values.field}
                onChange={handleFieldChange}
                readOnly={readOnly}
              />
            </FormSection>

            <FormSection title="3. Thị trường">
              <Select
                multiple
                label="Thị trường"
                placeholder={ph("Chọn thị trường")}
                options={markets}
                value={values.markets}
                onChange={(v) => set("markets", asArray(v))}
                readOnly={readOnly}
              />
            </FormSection>

            <FormSection title="4. Khách hàng mục tiêu">
              <Select
                multiple
                label="Khách hàng mục tiêu"
                placeholder={ph("Chọn khách hàng mục tiêu")}
                options={targetCustomers}
                value={values.targetCustomers}
                onChange={(v) => set("targetCustomers", asArray(v))}
                readOnly={readOnly}
              />
            </FormSection>

            <FormSection title="5. Quy mô doanh nghiệp">
              <Radio
                className={styles.sizeRadio}
                name="enterprise-size"
                readOnly={readOnly}
                options={sizeOptions}
                value={values.size}
                onChange={(v) => set("size", v)}
              />
            </FormSection>
            </>
            )}
          </div>
          )}

          {/* ============================ CỘT PHẢI ============================ */}
          {(showStep(2) || showStep(3)) && (
          <div className={styles.column}>
            {showStep(2) && (
            <>
            <FormSection title="6. Chứng chỉ và giải thưởng">
              <Select
                label="Chứng chỉ"
                placeholder={ph("Chọn chứng chỉ")}
                options={certificates}
                value={values.certificate}
                onChange={(v) => set("certificate", asString(v))}
                readOnly={readOnly}
              />
              {text("award", "Giải thưởng", "Nhập giải thưởng")}
              {text(
                "commendation",
                "Bằng khen, giấy khen",
                "Nhập bằng khen, giấy khen",
              )}
            </FormSection>

            <FormSection title="7. Lãnh đạo đơn vị">
              <ContactFields
                fieldKey="leader"
                value={values.leader}
                onChange={updateLeader}
                errors={errors}
                readOnly={readOnly}
                showBirthday={mode !== "create"}
                required={["email"]}
              />
            </FormSection>
            </>
            )}

            {showStep(3) && (
            <>
            <FormSection title="8. Phụ trách kết nối">
              {values.contacts.map((contact, index) => (
                <div
                  key={index}
                  className={index > 0 ? styles.contactDivided : styles.contact}
                >
                  {!readOnly && index > 0 && (
                    <button
                      type="button"
                      className={styles.removeContactBtn}
                      disabled={loading}
                      onClick={() => removeContact(index)}
                      title="Xóa người phụ trách"
                      aria-label="Xóa người phụ trách"
                    >
                      <img src={DeleteIcon} alt="Xóa" />
                    </button>
                  )}

                  <ContactFields
                    fieldKey={`contacts.${index}`}
                    value={contact}
                    onChange={(field, value) =>
                      updateContact(index, field, value)
                    }
                    errors={errors}
                    readOnly={readOnly}
                    required={[
                      "fullName",
                      "position",
                      "phone",
                      "gender",
                      "email",
                    ]}
                  />
                </div>
              ))}

              {!readOnly && (
                <div className={styles.addRow}>
                  <button
                    type="button"
                    className={styles.addButton}
                    disabled={loading}
                    onClick={addContact}
                  >
                    <span className={styles.addIcon} aria-hidden="true">
                      +
                    </span>
                    Thêm người phụ trách
                  </button>
                </div>
              )}
            </FormSection>

            <FormSection title="9. Câu lạc bộ">
              <Select
                multiple
                label="Câu lạc bộ"
                placeholder={
                  readOnly ? "-" : "Chọn câu lạc bộ (được phép chọn nhiều)"
                }
                options={clubs}
                value={values.clubs}
                onChange={(v) => set("clubs", asArray(v))}
                readOnly={readOnly}
              />
            </FormSection>

            <FormSection title="10. Cấp hội viên & Phân loại">
              {readOnly ? (
                <>
                  <Input
                    label="Hạng thành viên"
                    readOnly
                    value={
                      memberTiers.find((t) => t.id === values.memberTierId)?.name ??
                      values.memberTierName ??
                      "Hội viên tiêu chuẩn (Standard)"
                    }
                    onChange={() => undefined}
                  />
                  <Input
                    label="Loại hội viên"
                    readOnly
                    value={
                      values.isAffiliate
                        ? "Hội viên liên kết"
                        : "Hội viên chính thức"
                    }
                    onChange={() => undefined}
                  />
                </>
              ) : (
                <>
                  <Select
                    label="Hạng thành viên"
                    placeholder="Chọn hạng (mặc định Standard)"
                    options={memberTiers.map((tier) => ({
                      label: `${tier.name ?? tier.code} (${new Intl.NumberFormat("vi-VN").format(Number(tier.annualFee ?? 0))} đ/năm)`,
                      value: String(tier.id ?? ""),
                    }))}
                    value={
                      values.memberTierId != null
                        ? String(values.memberTierId)
                        : ""
                    }
                    onChange={(v) =>
                      set(
                        "memberTierId",
                        v ? Number(v) : null,
                      )
                    }
                  />
                  <Radio
                    name="enterprise-affiliate"
                    label="Loại hội viên"
                    options={[
                      { label: "Hội viên chính thức", value: "official" },
                      { label: "Hội viên liên kết", value: "affiliate" },
                    ]}
                    value={values.isAffiliate ? "affiliate" : "official"}
                    onChange={(v) => set("isAffiliate", v === "affiliate")}
                  />
                </>
              )}
            </FormSection>

            {mode !== "create" && (
              <FormSection title="11. Thông tin tài khoản">
                <Input
                  label="Thông tin đăng nhập"
                  readOnly
                  value={values.loginCode ?? ""}
                  onChange={() => undefined}
                />

                {readOnly ? (
                  <div className={styles.statusRow}>
                    <span className={styles.statusLabel}>
                      Tình trạng hoạt động
                    </span>
                    <Status
                      status={values.isActive ? "success" : "error"}
                      text={
                        values.isActive ? "Đang hoạt động" : "Ngưng hoạt động"
                      }
                    />
                  </div>
                ) : (
                  <Radio
                    name="enterprise-active"
                    label="Tình trạng hoạt động"
                    options={activeOptions}
                    value={values.isActive ? "active" : "inactive"}
                    onChange={(v) => set("isActive", v === "active")}
                  />
                )}
              </FormSection>
            )}
            </>
            )}
          </div>
          )}
        </div>
      </CustomerFormLayout>
      {cancelModal}
    </form>
  );
};

export default EnterpriseForm;
