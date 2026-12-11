import { useId, useState } from "react";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import Radio from "../../components/Radio/Radio";
import Status from "../../components/Status/Status";
import type { MemberTier } from "../../services/apiMemberTier";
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
  mode: "view" | "edit" | "create";
  initialValues: MemberTier;
  saving?: boolean;
  onSave: (values: MemberTier) => void;
  onClose: () => void;
  onEdit?: () => void;
};

type FormErrors = Partial<Record<"code" | "name" | "annualFee", string>>;

const STATUS_OPTIONS = [
  { label: "Đang hoạt động", value: "active" },
  { label: "Ngưng hoạt động", value: "inactive" },
];

/** Form chi tiết, thêm mới & chỉnh sửa hạng thành viên theo thiết kế hai cột. */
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
  const isCreate = mode === "create";
  const fieldId = useId();

  const [initialSnapshot] = useState(() => ({
    code: initialValues.code ?? "",
    name: initialValues.name ?? "",
    description: initialValues.description ?? "",
    annualFee:
      isCreate && initialValues.annualFee === undefined
        ? ""
        : formatMoneyInput(initialValues.annualFee ?? 0),
    isActive: initialValues.isActive !== false ? "active" : "inactive",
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
    if (readOnly) return;
    setValues((current) => ({ ...current, [key]: value }));
    if (key !== "description" && key !== "isActive" && value.trim()) {
      setErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  const validateValues = (): FormErrors => {
    const nextErrors: Errors = {};
    checkRequired(
      nextErrors,
      "code",
      values.code,
      "Vui lòng nhập mã hạng thành viên.",
    );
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
    return nextErrors;
  };

  const validateField = (name: string) => {
    if (name !== "code" && name !== "name" && name !== "annualFee") {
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
      id: initialValues.id,
      code: values.code.trim(),
      name: values.name.trim(),
      description: values.description.trim() || null,
      annualFee: unformatMoneyInput(values.annualFee),
      isActive: values.isActive === "active",
    });
  };

  const renderInput = (
    key: "code" | "name" | "annualFee",
    label: string,
    isMoney = false,
  ) => (
    <div className={styles.field}>
      {readOnly ? (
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
          aria-labelledby={readOnly ? `${fieldId}-${key}-label` : undefined}
          name={key}
          inputMode={isMoney ? "numeric" : undefined}
          value={values[key]}
          onChange={(value) =>
            updateField(key, isMoney ? formatMoneyInput(value) : value)
          }
          readOnly={readOnly}
          required={!readOnly}
          error={errors[key]}
        />
        {isMoney && (
          <span className={styles.unit} aria-hidden="true">
            VNĐ/năm
          </span>
        )}
      </div>
    </div>
  );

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
        {readOnly
          ? "Thông tin chi tiết"
          : isCreate
            ? "Thêm hạng thành viên"
            : "Chỉnh sửa thông tin chi tiết"}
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
          <div className={`${styles.field} ${readOnly ? styles.statusRow : ""}`}>
            <span
              className={
                readOnly ? styles.statusLabel : styles["field-label"]
              }
            >
              Trạng thái
            </span>
            <div className={`${styles.control} ${styles["status-control"]}`}>
              {readOnly ? (
                <Status
                  text={
                    values.isActive === "active"
                      ? "Đang hoạt động"
                      : "Ngưng hoạt động"
                  }
                  status={values.isActive === "active" ? "success" : "error"}
                />
              ) : (
                <Radio
                  name="isActive"
                  options={STATUS_OPTIONS}
                  value={values.isActive}
                  onChange={(value) => updateField("isActive", value)}
                />
              )}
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
            text={readOnly ? "Chỉnh sửa" : isCreate ? "Thêm" : "Lưu"}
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

