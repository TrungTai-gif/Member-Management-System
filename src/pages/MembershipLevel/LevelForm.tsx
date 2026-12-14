import { useId, useState } from "react";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import Status from "../../components/Status/Status";
import type {
  MemberTier,
  UpdateMemberTierRequest,
} from "../../services/apiMemberTier";
import { useUnsavedCancel, toFormSnapshot } from "../../hooks/useUnsavedCancel";
import { usePermission } from "../../hooks/usePermission";
import {
  formatMoneyInput,
  unformatMoneyInput,
} from "../../utils/formatCustomer";
import { createFormKeyDown } from "../../utils/handleFormEnter";
import {
  checkRequired,
  type Errors,
} from "../../utils/validate/validateCommon";
import inputStyles from "../../components/Input/Input.module.css";
import styles from "./LevelForm.module.css";

type LevelFormProps = {
  mode: "view" | "edit";
  initialValues: MemberTier;
  saving?: boolean;
  onSave: (values: UpdateMemberTierRequest) => void;
  onClose: () => void;
  onEdit?: () => void;
};

type FormErrors = Partial<Record<"name" | "annualFee", string>>;

/** Form chi tiết & chỉnh sửa hạng thành viên theo thiết kế hai cột. */
const LevelForm = ({
  mode,
  initialValues,
  saving = false,
  onSave,
  onClose,
  onEdit,
}: LevelFormProps) => {
  const { hasPermission } = usePermission();
  const readOnly = mode === "view";
  const fieldId = useId();
  const isActive = initialValues.isActive !== false;

  const [initialSnapshot] = useState(() => ({
    code: initialValues.code ?? "",
    name: initialValues.name ?? "",
    description: initialValues.description ?? "",
    annualFee: formatMoneyInput(initialValues.annualFee ?? 0),
  }));

  const [values, setValues] = useState(initialSnapshot);
  const [errors, setErrors] = useState<FormErrors>({});

  const isDirty =
    !readOnly && toFormSnapshot(values) !== toFormSnapshot(initialSnapshot);

  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty,
    onConfirmCancel: onClose,
  });

  const updateField = (key: keyof typeof values, value: string) => {
    if (readOnly || key === "code") return;
    setValues((current) => ({ ...current, [key]: value }));
    if (key === "name" && value.trim()) {
      setErrors((current) => ({ ...current, name: undefined }));
    } else if (key === "annualFee" && unformatMoneyInput(value) > 0) {
      setErrors((current) => ({ ...current, annualFee: undefined }));
    }
  };

  const validateValues = (): FormErrors => {
    const nextErrors: Errors = {};
    checkRequired(
      nextErrors,
      "name",
      values.name,
      "Vui lòng nhập tên hạng thành viên.",
    );
    checkRequired(
      nextErrors,
      "annualFee",
      values.annualFee,
      "Vui lòng nhập mức phí phải nộp.",
    );
    if (!nextErrors.annualFee && unformatMoneyInput(values.annualFee) <= 0) {
      nextErrors.annualFee = "Mức phí phải nộp phải lớn hơn 0.";
    }
    return nextErrors;
  };

  const validateField = (name: string) => {
    if (name !== "name" && name !== "annualFee") {
      return true;
    }
    const error = validateValues()[name];
    setErrors((current) => ({ ...current, [name]: error }));
    return !error;
  };

  const handleSave = () => {
    if (readOnly || saving) return;
    const nextErrors = validateValues();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSave({
      name: values.name.trim(),
      description: values.description.trim() || null,
      annualFee: unformatMoneyInput(values.annualFee),
    });
  };

  const renderInput = (
    key: "code" | "name" | "annualFee",
    label: string,
    isMoney = false,
  ) => {
    const fieldReadOnly = readOnly || key === "code";

    return (
      <div className={styles.field}>
        {fieldReadOnly ? (
          <span id={`${fieldId}-${key}-label`} className={styles["field-label"]}>
            {label}
          </span>
        ) : (
          <label htmlFor={`${fieldId}-${key}`}>
            {label}
            <span className={styles["required-mark"]}> *</span>
          </label>
        )}
        <div
          className={`${styles.control} ${isMoney ? styles["money-control"] : ""}`}
        >
          <Input
            id={`${fieldId}-${key}`}
            aria-labelledby={fieldReadOnly ? `${fieldId}-${key}-label` : undefined}
            name={key}
            inputMode={isMoney ? "numeric" : undefined}
            value={values[key]}
            onChange={(value) =>
              updateField(key, isMoney ? formatMoneyInput(value) : value)
            }
            readOnly={fieldReadOnly}
            required={!fieldReadOnly}
            error={key === "code" ? undefined : errors[key]}
          />
          {isMoney && (
            <span className={styles.unit} aria-hidden="true">
              VNĐ/năm
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <form
      className={[
        "content",
        styles.card,
        "mobile-form-surface",
        readOnly ? "mobile-view-cards" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      noValidate
      onKeyDown={createFormKeyDown({ validateField })}
      onSubmit={(event) => {
        event.preventDefault();
        handleSave();
      }}
    >
      <h1 className="h1">
        {readOnly ? "Thông tin chi tiết" : "Chỉnh sửa thông tin chi tiết"}
      </h1>
      <div className={styles.columns}>
        <div className={styles.column}>
          {renderInput("name", "Tên hạng")}
          <div className={`${styles.field} ${styles["description-field"]}`}>
            <label htmlFor={`${fieldId}-description`}>Mô tả</label>
            <textarea
              id={`${fieldId}-description`}
              name="description"
              value={values.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              readOnly={readOnly}
              className={`${inputStyles["input-element"]} ${styles.description} ${
                readOnly ? styles["description-readonly"] : ""
              }`}
            />
          </div>
        </div>
        <div className={`${styles.column} ${styles["money-column"]}`}>
          {renderInput("code", "Mã hạng")}
          {renderInput("annualFee", "Mức phí phải nộp", true)}
          <div className={`${styles.field} ${styles.statusRow}`}>
            <span className={styles.statusLabel}>Trạng thái</span>
            <div className={`${styles.control} ${styles["status-control"]}`}>
              <Status
                text={isActive ? "Đang hoạt động" : "Ngưng hoạt động"}
                status={isActive ? "success" : "error"}
              />
            </div>
          </div>
        </div>
      </div>
      <div className={`${styles.footer} mobile-sticky-pill`}>
        <Button
          text={readOnly ? "Đóng" : "Hủy"}
          primary={false}
          disabled={saving}
          onClick={readOnly ? onClose : requestCancel}
        />
        {(!readOnly || hasPermission("12.2")) && (
          <Button
            text={readOnly ? "Chỉnh sửa" : "Lưu"}
            type={readOnly ? "button" : "submit"}
            loading={!readOnly && saving}
            onClick={readOnly ? onEdit : undefined}
          />
        )}
      </div>
      {cancelModal}
    </form>
  );
};

export default LevelForm;

