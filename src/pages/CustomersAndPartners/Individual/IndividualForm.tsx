import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/Button/Button";
import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import Select from "../../../components/Select/Select";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import FormSection from "../../../features/Customers/FormSection/FormSection";
import MobileFormStepper from "../../../components/MobileForm/MobileFormStepper";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { useMobileStepForm } from "../../../hooks/useMobileStepForm";
import { emptyIndividual } from "../../../constants/initialValues";
import type { Option } from "../../../constants/options";
import {
  activeOptions,
  boardTitleOptions,
  committeeMemberTermOptions,
  yesNoOptions,
} from "../../../constants/options";
import {
  genderOptions,
  type Errors,
  type FormMode,
  type Gender,
  type IndividualFormState,
} from "../../../types/typesCustomer";
import {
  asArray,
  asString,
  formatPhoneInput,
} from "../../../utils/formatCustomer";
import {
  validateIndividual,
  validateIndividualField,
} from "../../../utils/validate/validateCustomer";
import { TODAY } from "../../../utils/validate/validateCommon";
import { createFormKeyDown } from "../../../utils/handleFormEnter";
import { usePermission } from "../../../hooks/usePermission";
import { useSafeBack } from "../../../hooks/useSafeBack";
import { useUnsavedCancel, toFormSnapshot } from "../../../hooks/useUnsavedCancel";
import { useCategoryOptions } from "../../../hooks/useCategoryOptions";
import { useIndustryFieldSelect } from "../../../hooks/useIndustryFieldSelect";
import styles from "./IndividualForm.module.css";
import formStyles from "../CustomerForm.module.css";
import inputStyles from "../../../components/Input/Input.module.css";

type TextKey =
  | "loginCode"
  | "cardCode"
  | "fullName"
  | "position"
  | "birthday"
  | "phone"
  | "email"
  | "unit";

const formatters: Partial<Record<TextKey, (value: string) => string>> = {
  phone: formatPhoneInput,
};

const TITLES: Record<FormMode, string> = {
  create: "Thêm Khách hàng",
  view: "Chi tiết Khách hàng",
  edit: "Chỉnh sửa Khách hàng",
};

type IndividualFormProps = {
  mode: FormMode;
  title?: string;
  onClose?: () => void;
  canEdit?: boolean;
  initialValues?: IndividualFormState;
  onSubmit?: (values: IndividualFormState) => Promise<void>;
};

// Form khách hàng cá nhân (KHCN) dùng chung cho 3 chế độ: thêm mới, xem chi tiết, chỉnh sửa.
const IndividualForm = ({
  mode,
  title,
  onClose,
  canEdit = true,
  initialValues,
  onSubmit,
}: IndividualFormProps) => {
  const navigate = useNavigate();
  const goBack = useSafeBack("/customers/individual");
  const { hasPermission } = usePermission();
  const readOnly = mode === "view";

  const [values, setValues] = useState<IndividualFormState>(
    () => initialValues ?? emptyIndividual(),
  );
  const [initialSnapshot] = useState(() =>
    toFormSnapshot(initialValues ?? emptyIndividual()),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const isMobile = useIsMobile();

  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty: !readOnly && toFormSnapshot(values) !== initialSnapshot,
    onConfirmCancel: () => handleCancel(),
  });

  const steps = React.useMemo(
    () => [
      { key: "personal", shortLabel: "Cá nhân", label: "1. Thông tin cá nhân" },
      { key: "industry", shortLabel: "Ngành nghề", label: "2. Ngành - Lĩnh vực" },
      {
        key: "board",
        shortLabel: "BCH & TK",
        label:
          mode === "create"
            ? "3. Ban chấp hành"
            : "3. Ban chấp hành & Tài khoản",
      },
    ],
    [mode],
  );

  const getStepForField = React.useCallback((field: string) => {
    if (field === "industry" || field === "field") return 1;
    if (
      field === "isBoard" ||
      field === "boardTitle" ||
      field === "boardTerm" ||
      field === "isActive"
    ) {
      return 2;
    }
    return 0;
  }, []);

  const validateStep = React.useCallback(
    (stepIndex: number) => {
      const allErrors = validateIndividual(values, mode);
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

  const { industries, fields } = useCategoryOptions({
    industries: true,
    fields: true,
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

  // Cập nhật giá trị một trường của form và validate regex realtime.
  const set = <K extends keyof IndividualFormState>(
    key: K,
    value: IndividualFormState[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    const error = validateIndividualField(key, value, mode);
    if (error) {
      setErrors((prev) => ({ ...prev, [key]: error }));
    } else {
      setErrors((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  /* -------------------------------- hành động ------------------------------- */

  // Tái sử dụng validation hiện có để Enter không bỏ qua ô chưa hợp lệ.
  const validateField = (name: string) => {
    if (errors[name]) return false;
    const allErrors = validateIndividual(values, mode);
    const error = allErrors[name];
    if (error) {
      setErrors((prev) => ({ ...prev, [name]: error }));
      return false;
    }
    return true;
  };

  // Kiểm tra dữ liệu, nếu hợp lệ thì thêm/cập nhật khách hàng rồi chuyển sang trang chi tiết.
  const handleSubmit = async () => {
    if (showMobileStepper && mode === "create" && !stepper.isLastStep) {
      stepper.goNext();
      return;
    }
    const nextErrors = validateIndividual(values, mode);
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

  // Hủy thao tác: về trang chi tiết nếu đang sửa, ngược lại về danh sách.
  const handleCancel = () => {
    goBack(
      mode === "edit" && values.loginCode
        ? `/customers/individual/${encodeURIComponent(values.loginCode)}`
        : "/customers/individual",
    );
  };

  /* --------------------------------- render --------------------------------- */
  // Tạo ô nhập văn bản cho một trường, tự định dạng khi nhập (ngày sinh, số điện thoại).
  const text = (
    key: TextKey,
    label: string,
    placeholder: string,
    required = false,
    type?: string,
    max?: string,
  ) => (
    <Input
      name={key}
      type={type}
      label={label}
      placeholder={placeholder}
      required={required}
      readOnly={readOnly || (mode !== "create" && key === "loginCode")}
      value={values[key] ?? ""}
      onChange={(v) => set(key, (formatters[key] ?? ((x: string) => x))(v))}
      error={errors[key]}
      max={max}
    />
  );

  // Tạo ô chọn cho chức danh/nhiệm kỳ ban chấp hành, kèm thông báo lỗi bên dưới.
  const boardSelect = (
    key: "boardTitle" | "boardTerm",
    label: string,
    placeholder: string,
    options: Option[],
  ) => (
    <div>
      <Select
        required
        label={label}
        placeholder={placeholder}
        options={options}
        value={values[key]}
        onChange={(v) => set(key, asString(v))}
        readOnly={readOnly}
      />
      {errors[key] && (
        <div className={styles.boardRadio}>
          <span className={inputStyles["input-error-message"]}>
            {errors[key]}
          </span>
        </div>
      )}
    </div>
  );

  const footer =
    mode === "view" ? (
      <>
        <Button
          text="Đóng"
          primary={false}
          onClick={onClose ?? (() => goBack("/customers/individual"))}
        />
        {canEdit && hasPermission("5.3") && (
          <Button
            text="Chỉnh sửa"
            loading={loading}
            onClick={() =>
              values.loginCode &&
              navigate(`/customers/individual/${values.loginCode}/edit`, {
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
          onClick={() =>
            stepper.isFirstStep ? requestCancel() : stepper.goPrev()
          }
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
          {showStep(0) && (
          <div className={styles.column}>
            <FormSection title="1. Thông tin cá nhân">
              {text("loginCode", "Mã đăng nhập", "Nhập mã Khách hàng", true)}
              {text("cardCode", "Mã thẻ", "Nhập mã thẻ")}
              {text("fullName", "Họ và tên", "Nhập họ và tên", true)}
              {text("position", "Chức vụ", "Nhập chức vụ")}
              {text(
                "birthday",
                "Ngày sinh",
                "Chọn ngày sinh (dd/mm/yyyy)",
                true,
                "date",
                TODAY,
              )}

              <Radio
                name="individual-gender"
                label="Giới tính"
                required={true}
                readOnly={readOnly}
                options={genderOptions}
                value={values.gender}
                onChange={(v) => set("gender", v as Gender)}
                error={errors.gender}
              />

              {text(
                "phone",
                "Số điện thoại",
                "Nhập số điện thoại",
                true,
                "tel",
              )}
              {text("email", "Email", "Nhập email", true)}
              {text("unit", "Đơn vị", "Nhập đơn vị")}
            </FormSection>
          </div>
          )}

          {(showStep(1) || showStep(2)) && (
          <div className={styles.column}>
            {showStep(1) && (
            <FormSection title="2. Ngành - Lĩnh vực">
              <Select
                label="Ngành"
                placeholder={"Chọn ngành"}
                options={industries}
                value={values.industry}
                onChange={handleIndustryChange}
                readOnly={readOnly}
              />
              <Select
                label="Lĩnh vực"
                placeholder={"Chọn lĩnh vực"}
                options={fields}
                value={values.field}
                onChange={handleFieldChange}
                readOnly={readOnly}
              />
            </FormSection>
            )}

            {showStep(2) && (
            <FormSection title="3. Ban chấp hành">
              <div className={styles.boardRadio}>
                <Radio
                  name="individual-board"
                  readOnly={readOnly}
                  options={yesNoOptions}
                  value={values.isBoard}
                  onChange={(v) => set("isBoard", v as "yes" | "no")}
                />
              </div>

              {values.isBoard === "yes" && (
                <>
                  {boardSelect(
                    "boardTitle",
                    "Chức danh",
                    "Chọn chức danh",
                    boardTitleOptions,
                  )}
                  <div>
                    <Select
                      required
                      multiple
                      label="Nhiệm kỳ"
                      placeholder="Chọn nhiệm kỳ (được phép chọn nhiều)"
                      options={committeeMemberTermOptions}
                      value={values.boardTerm
                        .split(/[;,]/)
                        .map((term) => term.trim())
                        .filter(Boolean)}
                      onChange={(v) => set("boardTerm", asArray(v).join("; "))}
                      readOnly={readOnly}
                    />
                    {errors.boardTerm && (
                      <div className={styles.boardRadio}>
                        <span className={inputStyles["input-error-message"]}>
                          {errors.boardTerm}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              )}
            </FormSection>
            )}

            {showStep(2) && mode !== "create" && (
              <FormSection title="4. Thông tin tài khoản">
                <Input
                  label="Thông tin đăng nhập"
                  readOnly
                  value={values.loginCode}
                  onChange={() => undefined}
                />
                <Radio
                  name="individual-active"
                  label="Tình trạng hoạt động"
                  readOnly={readOnly}
                  options={activeOptions}
                  value={values.isActive ? "active" : "inactive"}
                  onChange={(v) => set("isActive", v === "active")}
                />
              </FormSection>
            )}
          </div>
          )}
        </div>
      </CustomerFormLayout>
      {cancelModal}
    </form>
  );
};

export default IndividualForm;
