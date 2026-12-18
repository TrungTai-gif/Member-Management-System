import React, { useEffect, useId, useRef, useState } from "react";
import { useSafeBack } from "../../../hooks/useSafeBack";
import { useUnsavedCancel, toFormSnapshot } from "../../../hooks/useUnsavedCancel";
import Button from "../../../components/Button/Button";
import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import Select from "../../../components/Select/Select";
import Status from "../../../components/Status/Status";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import Section from "../../../features/Customers/FormSection/FormSection";
import MobileFormStepper from "../../../components/MobileForm/MobileFormStepper";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { useMobileStepForm } from "../../../hooks/useMobileStepForm";
import cameraPlus from "../../../assets/icons/u_camera-plus.svg";
import cameraWhite from "../../../assets/icons/camera-white.svg";
import deleteIcon from "../../../assets/icons/material-symbols_delete-outline.svg";
import defaultAvatar from "../../../assets/images/noAvatar.jpg";
import { createFormKeyDown } from "../../../utils/handleFormEnter";
import { formatPhoneInput } from "../../../utils/formatCustomer";
import { emptyCommitteeMemberForm } from "../../../constants/initialValues";
import {
  committeeMemberActivityOptions as activityOptions,
  committeeMemberTermOptions as termOptions,
  yesNoOptions,
} from "../../../constants/options";
import styles from "./CommitteeForm.module.css";
import formStyles from "../CustomerForm.module.css";
import inputStyles from "../../../components/Input/Input.module.css";
import { CommitteeMemberFormState } from "../../../types/typesCommittee";
import { genderOptions } from "../../../types/typesCustomer";
import { TODAY } from "../../../utils/validate/validateCommon";
import {
  validateCommittee,
  validateCommitteeField,
} from "../../../utils/validate/validateCommittee";
import type { ExecutiveSourceLookupItem } from "../../../services/generated";
import { formatDateForInput } from "../../../utils/formatCustomer";
import CommitteeSourceSelect from "./CommitteeSourceSelect";

type FormMode = "create" | "edit" | "view";
type FormState = CommitteeMemberFormState;
type FormErrors = Partial<Record<keyof FormState, string>>;
type TextKey = Exclude<
  keyof FormState,
  "terms" | "password" | "sourceMemberLoginCode" | "canCheckIn"
>;

const lockedFields = new Set<keyof FormState>([
  "loginCode",
  "cardCode",
  "email",
]);

type FormProps = {
  mode: FormMode;
  id?: string;
  initialValues?: FormState;
  onSubmit?: (
    value: CommitteeMemberFormState,
    avatarFile: File | null,
  ) => Promise<void>;
};

type FieldOptions = {
  required?: boolean;
  placeholder?: string;
  value?: string;
  max?: string;
};

const titles: Record<FormMode, string> = {
  create: "Thêm ban chấp hành",
  edit: "Chỉnh sửa ban chấp hành",
  view: "Chi tiết ban chấp hành",
};

const autoCompleteValues: Partial<Record<TextKey, string>> = {
  fullName: "name",
  phone: "tel",
  email: "email",
};

// Dùng chung dữ liệu, sự kiện và giao diện cho ba chế độ thêm, sửa và xem.
const CommitteeForm = ({ mode, id, initialValues, onSubmit }: FormProps) => {
  const goBack = useSafeBack("/customers");
  const readOnly = mode === "view";
  const editing = mode === "edit";
  const [form, setForm] = useState<FormState>(
    () => initialValues ?? emptyCommitteeMemberForm,
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(
    () => initialValues?.avatar ?? "",
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef("");
  const [selectedSourceMember, setSelectedSourceMember] =
    useState<ExecutiveSourceLookupItem | null>(null);

  const handleSelectSourceMember = (item: ExecutiveSourceLookupItem) => {
    setSelectedSourceMember(item);
    const sourceCode = item.sourceLoginCode ?? "";
    const normalizedGender =
      item.gender === true
        ? "male"
        : item.gender === false
          ? "female"
          : form.gender;
    const formattedDob = item.dateOfBirth
      ? formatDateForInput(item.dateOfBirth)
      : form.dateOfBirth;
    setForm((prev) => {
      const previousAutoCode = prev.sourceMemberLoginCode
        ? `BCH_${prev.sourceMemberLoginCode}`
        : "";
      const shouldUpdateLoginCode =
        !prev.loginCode || prev.loginCode === previousAutoCode;
      return {
        ...prev,
        sourceMemberLoginCode: sourceCode || null,
        loginCode: shouldUpdateLoginCode
          ? sourceCode
            ? `BCH_${sourceCode}`
            : prev.loginCode
          : prev.loginCode,
        fullName: item.fullName ?? prev.fullName,
        dateOfBirth: formattedDob,
        gender: normalizedGender,
        phone: item.phone ?? prev.phone,
        email: item.email ?? prev.email,
        organisationName: item.organisationName ?? prev.organisationName,
        organisationRole: item.leaderPosition ?? prev.organisationRole,
      };
    });
    setErrors({});
  };
  const avatarId = useId();
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [initialSnapshot] = useState(() =>
    toFormSnapshot(initialValues ?? emptyCommitteeMemberForm),
  );
  const termId = useId();
  const isMobile = useIsMobile();

  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty:
      !readOnly &&
      (avatarFile !== null || toFormSnapshot(form) !== initialSnapshot),
    onConfirmCancel: () => goBack(),
  });

  const steps = React.useMemo(
    () => [
      { key: "personal", shortLabel: "Cá nhân", label: "1. Thông tin cá nhân" },
      { key: "unit", shortLabel: "Đơn vị", label: "2. Thông tin đơn vị" },
      {
        key: "position",
        shortLabel: "Chức vụ",
        label:
          mode === "create"
            ? "3. Chức vụ hội"
            : "3. Chức vụ & Tài khoản",
      },
    ],
    [mode],
  );

  const getStepForField = React.useCallback((field: string) => {
    if (field === "organisationName" || field === "organisationRole") return 1;
    if (
      field === "position" ||
      field === "terms" ||
      field === "canCheckIn" ||
      field === "activityStatus"
    ) {
      return 2;
    }
    return 0;
  }, []);

  const validateStep = React.useCallback(
    (stepIndex: number) => {
      const allErrors = validateCommittee(form, mode);
      const stepErrors: FormErrors = {};
      (Object.keys(allErrors) as (keyof FormErrors)[]).forEach((key) => {
        if (allErrors[key] && getStepForField(key) === stepIndex) {
          stepErrors[key] = allErrors[key];
        }
      });
      setErrors((prev) => {
        const next = { ...prev };
        (Object.keys(next) as (keyof FormErrors)[]).forEach((key) => {
          if (getStepForField(key) === stepIndex) {
            delete next[key];
          }
        });
        return { ...next, ...stepErrors };
      });
      return Object.keys(stepErrors).length === 0;
    },
    [form, getStepForField, mode],
  );

  const stepper = useMobileStepForm({
    mode,
    steps,
    errors,
    getStepForField,
    validateStep,
  });

  const showMobileStepper = isMobile && !readOnly;

  // Giải phóng URL xem trước do form tạo khi rời trang.
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  // Xóa thông báo của trường vừa được người dùng chỉnh sửa.
  const clearError = (key: keyof FormErrors) => {
    setErrors((previous) => {
      if (!previous[key]) return previous;
      const nextErrors = { ...previous };
      delete nextErrors[key];
      return nextErrors;
    });
  };

  // Cập nhật các trường có thể nhập liệu và kiểm tra regex ngay khi nhập.
  const updateField = (
    key: keyof FormState,
    value: string | string[] | boolean,
  ) => {
    if (readOnly || (editing && lockedFields.has(key))) return;
    const nextValue =
      key === "phone" && typeof value === "string"
        ? formatPhoneInput(value)
        : value;
    setForm((previous) => ({ ...previous, [key]: nextValue }));

    // Validate regex ngay khi đang nhập liệu
    const fieldError = validateCommitteeField(key, nextValue, mode);
    if (fieldError) {
      setErrors((previous) => ({ ...previous, [key]: fieldError }));
    } else {
      clearError(key);
    }
  };

  // Kiểm tra MIME ảnh trước khi tạo URL xem trước.
  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (readOnly || !file) return;
    if (!file.type.startsWith("image/")) {
      event.target.value = "";
      setErrors((previous) => ({
        ...previous,
        avatar: "Chỉ chấp nhận tệp hình ảnh.",
      }));
      return;
    }
    clearError("avatar");
    setAvatarFile(file);
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextUrl;
    setAvatarPreview(nextUrl);
  };

  // Xóa ảnh đã chọn và cho phép chọn lại cùng một file.
  const handleAvatarRemove = () => {
    if (readOnly) return;
    setAvatarFile(null);
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
    setAvatarPreview("");
    clearError("avatar");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Tái sử dụng validation hiện có để Enter không bỏ qua ô chưa hợp lệ.
  const validateField = (name: string) => {
    if (!(name in form)) return true;
    const key = name as keyof FormState;
    const allErrors = validateCommittee(form, mode);
    const error = allErrors[key];
    if (error) setErrors((current) => ({ ...current, [key]: error }));
    else clearError(key);
    return !error;
  };

  // Tạo ô nhập chung và khóa các trường chỉ đọc theo từng chế độ.
  const renderInput = (
    key: TextKey,
    label: string,
    { required, placeholder, value, max }: FieldOptions = {},
    type: string = "text",
  ) => (
    <Input
      label={label}
      name={key}
      autoComplete={autoCompleteValues[key]}
      value={value ?? form[key]}
      onChange={(nextValue) => updateField(key, nextValue)}
      type={type}
      placeholder={placeholder}
      required={required}
      readOnly={readOnly || (editing && lockedFields.has(key))}
      error={errors[key]}
      position="left"
      max={max}
    />
  );

  const handleSubmit = async () => {
    if (readOnly) return;
    if (showMobileStepper && mode === "create" && !stepper.isLastStep) {
      stepper.goNext();
      return;
    }
    const nextErrors = validateCommittee(form, mode);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (isMobile) stepper.focusFirstErrorStep(nextErrors);
      return;
    }
    setLoading(true);
    try {
      if (mode === "create" && onSubmit) {
        await onSubmit(form, avatarFile);
      } else if (mode === "edit" && onSubmit) {
        await onSubmit(form, avatarFile);
      }
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  const footer =
    showMobileStepper && mode === "create" ? (
      <>
        <Button
          text={stepper.isFirstStep ? "Huỷ" : "← Quay lại"}
          primary={false}
          hover
          disabled={loading}
          onClick={() => (stepper.isFirstStep ? requestCancel() : stepper.goPrev())}
        />
        {stepper.isLastStep ? (
          <Button
            key="mobile-step-submit"
            text="Thêm"
            hover
            type="submit"
            loading={loading}
          />
        ) : (
          <Button
            key="mobile-step-next"
            text="Tiếp theo →"
            hover
            type="button"
            onClick={() => stepper.goNext()}
          />
        )}
      </>
    ) : (
      <>
        <Button
          text={readOnly ? "Đóng" : "Huỷ"}
          primary={false}
          hover
          disabled={!readOnly && loading}
          onClick={readOnly ? () => goBack() : requestCancel}
        />
        {!readOnly && (
          <Button
            text={editing ? "Lưu" : "Thêm"}
            hover
            type="submit"
            loading={loading}
          />
        )}
      </>
    );

  const showStep = (stepIndex: number) =>
    !showMobileStepper || stepper.activeStep === stepIndex;

  const content = (
    <>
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
        <Section title="1. Thông tin cá nhân" className={styles.personal}>
          {mode === "create" && (
            <CommitteeSourceSelect
              label="Chọn từ hội viên"
              placeholder="Chọn hội viên"
              selected={selectedSourceMember}
              readOnly={loading}
              onChange={handleSelectSourceMember}
            />
          )}
          {renderInput("loginCode", "Mã đăng nhập", {
            required: true,
            placeholder: "Nhập mã Khách hàng",
          })}
          {renderInput("cardCode", "Mã thẻ", {
            placeholder: "Nhập mã thẻ",
          })}
          {renderInput("fullName", "Họ và tên", {
            required: true,
            placeholder: "Nhập họ và tên",
          })}
          {renderInput(
            "dateOfBirth",
            "Ngày sinh",
            {
              required: true,
              placeholder: "dd/mm/yyyy",
              max: `${TODAY}`,
            },
            "date",
          )}
          {readOnly ? (
            renderInput("gender", "Giới tính", {
              value:
                genderOptions.find((option) => option.value === form.gender)
                  ?.label ?? "",
            })
          ) : (
            <Radio
              required={true}
              label="Giới tính"
              name="gender"
              options={genderOptions}
              value={form.gender}
              onChange={(value) => updateField("gender", value)}
              error={errors.gender}
            />
          )}

          {renderInput(
            "phone",
            "Số điện thoại",
            {
              required: true,
              placeholder: "Nhập số điện thoại",
            },
            "tel",
          )}
          {renderInput("email", "Email", {
            required: true,
            placeholder: "Nhập/chọn địa chỉ email",
          })}

          <div
            className={`${inputStyles["input-field"]} ${inputStyles["input-position-left"]}`}
          >
            <span className={inputStyles["input-label"]}>Ảnh đại diện</span>

            {readOnly ? (
              <img
                className={styles.avatar}
                src={avatarPreview || defaultAvatar}
                alt="Ảnh đại diện hội viên"
              />
            ) : (
              <div className={styles["uploader-field"]}>
                <div className={styles.uploader}>
                  <input
                    ref={fileInputRef}
                    id={avatarId}
                    className={styles["uploader-input"]}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                  />
                  <label
                    className={styles["uploader-frame"]}
                    htmlFor={avatarId}
                  >
                    {avatarPreview ? (
                      <>
                        <img
                          className={`${styles["uploader-preview"]} ${
                            editing ? styles["preview-existing"] : ""
                          }`}
                          src={avatarPreview}
                          alt={
                            editing
                              ? "Ảnh đại diện hội viên"
                              : "Ảnh đại diện đã chọn"
                          }
                        />
                        {editing && (
                          <span
                            className={styles["uploader-overlay"]}
                            aria-hidden="true"
                          >
                            <img
                              className={styles["uploader-icon"]}
                              src={cameraWhite}
                              alt=""
                            />
                          </span>
                        )}
                      </>
                    ) : (
                      <img
                        className={styles["uploader-icon"]}
                        src={cameraPlus}
                        alt=""
                      />
                    )}
                  </label>
                  {avatarPreview && (
                    <button
                      type="button"
                      className={styles["uploader-remove"]}
                      disabled={loading}
                      onClick={handleAvatarRemove}
                      aria-label="Xóa ảnh đại diện"
                    >
                      <img
                        className={styles["uploader-remove-icon"]}
                        src={deleteIcon}
                        alt=""
                      />
                    </button>
                  )}
                </div>
                {errors.avatar && (
                  <span
                    className={inputStyles["input-error-message"]}
                    role="alert"
                  >
                    {errors.avatar}
                  </span>
                )}
              </div>
            )}
          </div>
        </Section>
        )}

        {(showStep(1) || showStep(2)) && (
        <div className={styles.column}>
          {showStep(1) && (
          <Section title="2. Thông tin đơn vị" className={styles.organisation}>
            {renderInput("organisationName", "Tên đơn vị", {
              placeholder: "Nhập tên đơn vị",
            })}
            {renderInput("organisationRole", "Chức vụ", {
              placeholder: "Nhập chức vụ",
            })}
          </Section>
          )}

          {showStep(2) && (
          <Section title="3. Chức vụ hội" className={styles.position}>
            {renderInput(
              "position",
              mode === "create" ? "Chức danh" : "Chức vụ",
              {
                required: true,
                placeholder:
                  mode === "create" ? "Nhập chức danh" : "Nhập chức vụ",
              },
            )}

            {readOnly ? (
              <Input
                label="Nhiệm kỳ"
                value={form.terms.join("     ")}
                onChange={(value) => updateField("terms", [value])}
                required
                readOnly
                position="left"
              />
            ) : (
              <>
                <div
                  className={`${inputStyles["input-field"]} ${inputStyles["input-position-left"]}`}
                  role="group"
                  aria-labelledby={`${termId}-label`}
                  aria-describedby={
                    errors.terms ? `${termId}-error` : undefined
                  }
                >
                  <label
                    id={`${termId}-label`}
                    htmlFor={termId}
                    className={inputStyles["input-label"]}
                  >
                    Nhiệm kỳ
                    <span className={inputStyles["input-required"]}> *</span>
                  </label>
                  <div className={inputStyles["input-control"]}>
                    <Select
                      id={termId}
                      options={termOptions}
                      value={form.terms}
                      onChange={(value) => updateField("terms", value)}
                      placeholder="Chọn nhiệm kỳ (được phép chọn nhiều)"
                      required
                      multiple
                    />
                    {errors.terms && (
                      <span
                        id={`${termId}-error`}
                        className={inputStyles["input-error-message"]}
                        role="alert"
                      >
                        {errors.terms}
                      </span>
                    )}
                  </div>
                </div>
              </>
            )}

            {readOnly ? (
              <Input
                label="Quyền điểm danh"
                value={form.canCheckIn ? "Có" : "Không"}
                onChange={() => undefined}
                readOnly
                position="left"
              />
            ) : (
              <Radio
                label="Quyền điểm danh"
                name="canCheckIn"
                options={yesNoOptions}
                value={form.canCheckIn ? "yes" : "no"}
                onChange={(value) => updateField("canCheckIn", value === "yes")}
              />
            )}
          </Section>
          )}

          {showStep(2) && mode !== "create" && (
            <Section title="4. Thông tin tài khoản">
              {renderInput("loginCode", "Thông tin đăng nhập", {
                placeholder: "Nhập thông tin đăng nhập",
              })}
              {readOnly ? (
                <div
                  className={`${inputStyles["input-field"]} ${inputStyles["input-position-left"]} ${styles["status-row"]}`}
                >
                  <span className={inputStyles["input-label"]}>
                    Tình trạng hoạt động
                  </span>
                  <Status
                    text={
                      form.activityStatus === "inactive"
                        ? "Ngưng hoạt động"
                        : "Đang hoạt động"
                    }
                    status={
                      form.activityStatus === "inactive" ? "error" : "success"
                    }
                  />
                </div>
              ) : (
                <Radio
                  label="Tình trạng hoạt động"
                  name="activityStatus"
                  options={activityOptions}
                  value={form.activityStatus}
                  onChange={(value) => updateField("activityStatus", value)}
                />
              )}
            </Section>
          )}
        </div>
        )}
      </div>
    </>
  );

  return (
    <form
      className={formStyles.mobileLabelTop}
      noValidate
      onKeyDown={createFormKeyDown({ validateField })}
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
    >
      <CustomerFormLayout
        title={titles[mode]}
        viewMode={readOnly}
        footer={footer}
      >
        {mode === "create" ? (
          <div className={styles["create-fields"]}>{content}</div>
        ) : (
          content
        )}
      </CustomerFormLayout>
      {cancelModal}
    </form>
  );
};

export default CommitteeForm;
