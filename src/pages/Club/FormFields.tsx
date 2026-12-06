import {
  useId,
  useRef,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import Input from "../../components/Input/Input";
import Select from "../../components/Select/Select";
import Button from "../../components/Button/Button";
import ContactFields from "../../features/Customers/ContactFields/ContactFields";
import FormSection from "../../features/Customers/FormSection/FormSection";
import type { Contact, Errors } from "../../types/typesCustomer";
import type { Option } from "../../constants/options";
import { emptyContact } from "../../constants/initialValues";
import { createFormKeyDown } from "../../utils/handleFormEnter";
import { formatPhoneInput } from "../../utils/formatCustomer";
import inputStyles from "../../components/Input/Input.module.css";
import styles from "./Club.module.css";
import { toast } from "../../utils/toast";
import { getErrorMessage } from "../../utils/errorMessage";
import DeleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "date" | "email" | "tel" | "select";
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  required?: boolean;
  options?: Option[];
  placeholder?: string;
  max?: string;
  loading?: boolean;
};
type FieldsProps = {
  fields: Field[];
  values: object;
  errors: Errors;
  readOnly: boolean;
  onChange: (name: string, value: string | string[]) => void;
};

// Render các schema riêng bằng controls chung; không sao chép form giữa các chế độ.
export const FormFields = ({
  fields,
  values,
  errors,
  readOnly,
  onChange,
}: FieldsProps) => {
  const prefix = useId();
  return (
    <>
      {fields.map((field) => {
        const value = (values as Record<string, unknown>)[field.name];
        const text = typeof value === "string" ? value : "";
        const id = `${prefix}-${field.name}`;
        if (field.type === "select") {
          const error = errors[field.name];
          const label = (
            <>
              {field.label}
              {field.required && (
                <span className={inputStyles["input-required"]}> *</span>
              )}
            </>
          );
          return (
            <div
              key={field.name}
              className={`${inputStyles["input-field"]} ${inputStyles["input-position-left"]}`}
              role="group"
              aria-busy={field.loading || undefined}
              aria-labelledby={field.label ? `${id}-label` : undefined}
              aria-label={field.label ? undefined : field.name}
              aria-describedby={error ? `${id}-error` : undefined}
            >
              {field.label && (
                <label
                  id={`${id}-label`}
                  htmlFor={id}
                  className={inputStyles["input-label"]}
                >
                  {label}
                </label>
              )}
              <div className={inputStyles["input-control"]}>
                <Select
                  id={id}
                  name={field.name}
                  value={text}
                  options={field.options ?? []}
                  readOnly={readOnly}
                  loading={field.loading}
                  required={field.required}
                  placeholder={
                    field.loading ? "Đang tải lựa chọn..." : (field.placeholder ?? `Chọn ${field.label.toLowerCase()}`)
                  }
                  onChange={(next) => onChange(field.name, next)}
                />
                {error && (
                  <span
                    id={`${id}-error`}
                    className={inputStyles["input-error-message"]}
                    role="alert"
                  >
                    {error}
                  </span>
                )}
              </div>
            </div>
          );
        }
        return (
          <Input
            key={field.name}
            id={id}
            name={field.name}
            label={field.label}
            value={text}
            type={field.type ?? "text"}
            inputMode={field.inputMode}
            max={field.max}
            readOnly={readOnly}
            required={field.required}
            placeholder={
              field.placeholder ?? `Nhập ${field.label.toLowerCase()}`
            }
            error={errors[field.name]}
            onChange={(next) =>
              onChange(
                field.name,
                field.type === "tel" ? formatPhoneInput(next) : next,
              )
            }
          />
        );
      })}
    </>
  );
};

type ContactsProps = {
  title: string;
  values: Contact[];
  onChange: (values: Contact[], changes?: Record<string, string>) => void;
  errors: Errors;
  readOnly: boolean;
  required?: Array<keyof Contact>;
};
// Tái sử dụng nhóm ContactFields cho mọi liên hệ và chỉ thêm dòng khi người dùng yêu cầu.
export const ClubContacts = ({
  title,
  values,
  onChange,
  errors,
  readOnly,
  required,
}: ContactsProps) => (
  <FormSection title={title}>
    {values.map((contact, index) => (
      <div className={styles["contact-group"]} key={index}>
        {!readOnly && index > 0 && (
          <button
            type="button"
            className={styles["remove-contact-btn"]}
            onClick={() =>
              onChange(values.filter((_, row) => row !== index))
            }
            title="Xóa người phụ trách"
            aria-label="Xóa người phụ trách"
          >
            <img src={DeleteIcon} alt="Xóa" />
          </button>
        )}
        <ContactFields
          value={contact}
          fieldKey={`contacts.${index}`}
          errors={errors}
          readOnly={readOnly}
          required={required}
          onChange={(field, value) =>
            onChange(
              values.map((item, row) =>
                row === index ? { ...item, [field]: value } : item,
              ),
              { [`contacts.${index}.${field}`]: value },
            )
          }
        />
      </div>
    ))}
    {!readOnly && (
      <div className={styles["contact-add"]}>
        <button
          type="button"
          className={styles["add-contact"]}
          onClick={() => onChange([...values, emptyContact()])}
        >
          <span className={styles["contact-icon"]} aria-hidden="true" />
          Thêm người phụ trách
        </button>
      </div>
    )}
  </FormSection>
);

type ShellProps = {
  title: string;
  readOnly: boolean;
  setErrors: Dispatch<SetStateAction<Errors>>;
  validate: () => Errors;
  onSave?: () => string | undefined | Promise<string | undefined>;
  onClose: () => void;
  onBeforeSubmit?: () => boolean;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  saveLabel?: string;
};
// Chung vỏ form, submit và điều hướng bàn phím; giữ validation ở từng nghiệp vụ Club.
export const FormShell = ({
  title,
  readOnly,
  setErrors,
  validate,
  onSave,
  onClose,
  onBeforeSubmit,
  children,
  footer,
  className = "",
  saveLabel = "Thêm",
}: ShellProps) => {
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  // Enter chuyển ô trống mà chưa báo required; các lỗi định dạng vẫn giữ focus tại ô sai.
  const validateField = (name: string, input: HTMLInputElement) => {
    const error = input.value.trim() ? validate()[name] : undefined;
    setErrors((current) => {
      const next = { ...current };
      if (error) next[name] = error;
      else delete next[name];
      return next;
    });
    return !error;
  };
  return (
    <form
      className={[
        "content",
        styles["form-card"],
        "mobile-form-surface",
        readOnly ? "mobile-view-cards" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      noValidate
      onKeyDown={createFormKeyDown({ validateField })}
      aria-busy={saving}
      onSubmit={async (event) => {
        event.preventDefault();
        if (readOnly || submitting.current) return;
        if (onBeforeSubmit && !onBeforeSubmit()) return;
        const { submit, ...checked } = validate();
        setErrors(checked);
        if (submit) toast.error(submit);
        if (submit || Object.keys(checked).length) return;
        submitting.current = true;
        setSaving(true);
        try {
          const error = await onSave?.();
          if (error) toast.error(error);
        } catch (error) {
          if (!(error instanceof Error && error.name === "AbortError")) {
            toast.error(
              getErrorMessage(
                error,
                "Không thể lưu dữ liệu. Vui lòng thử lại!",
              ),
            );
          }
        } finally {
          submitting.current = false;
          setSaving(false);
        }
      }}
    >
      <h1 className="h1">{title}</h1>
      {children}
      <div className={`${styles["form-footer"]} mobile-sticky-pill`}>
        {footer ?? (
          <>
            <Button
              text={readOnly ? "Đóng" : "Hủy"}
              primary={false}
              onClick={onClose}
              disabled={saving}
            />
            {!readOnly && <Button text={saveLabel} type="submit" loading={saving} />}
          </>
        )}
      </div>
    </form>
  );
};
