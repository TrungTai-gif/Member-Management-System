import { useId, type ReactNode, type Dispatch, type SetStateAction } from "react";
import Input from "../../components/Input/Input";
import Select from "../../components/Select/Select";
import Radio from "../../components/Radio/Radio";
import Button from "../../components/Button/Button";
import ContactFields from "../../features/Customers/ContactFields/ContactFields";
import FormSection from "../../features/Customers/FormSection/FormSection";
import type { Contact, Errors } from "../../types/typesCustomer";
import type { Option } from "../../constants/options";
import { emptyContact } from "../../constants/initialValues";
import { createFormKeyDown } from "../../utils/handleFormEnter";
import { formatPhoneInput, unformatMoneyInput } from "../../utils/formatCustomer";
import inputStyles from "../../components/Input/Input.module.css";
import radioStyles from "../../components/Radio/Radio.module.css";
import styles from "./Club.module.css";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "date" | "email" | "tel" | "number" | "radio" | "select";
  required?: boolean;
  options?: Option[];
  multiple?: boolean;
  alignControl?: boolean;
  placeholder?: string;
  max?: string;
};
type FieldsProps = {
  fields: Field[];
  values: object;
  errors: Errors;
  readOnly: boolean;
  onChange: (name: string, value: string | string[]) => void;
};

// Render các schema riêng bằng controls chung; không sao chép form giữa các chế độ.
export const FormFields = ({ fields, values, errors, readOnly, onChange }: FieldsProps) => {
  const prefix = useId();
  return (
    <>
      {fields.map((field) => {
        const value = (values as Record<string, unknown>)[field.name];
        const text = typeof value === "string" ? value : "";
        const id = `${prefix}-${field.name}`;
        if (field.type === "select" || field.type === "radio") {
          const radio = field.type === "radio";
          const error = errors[field.name];
          const label = (
            <>
              {field.label}
              {field.required && <span className={inputStyles["input-required"]}> *</span>}
            </>
          );
          return (
            <div
              key={field.name}
              className={`${inputStyles["input-field"]} ${inputStyles["input-position-left"]}`}
              role="group"
              aria-labelledby={field.label ? `${id}-label` : undefined}
              aria-label={field.label ? undefined : field.name}
              aria-describedby={error ? `${id}-error` : undefined}
            >
              {(field.label || field.alignControl) &&
                (radio ? (
                  <span
                    id={`${id}-label`}
                    className={`${radioStyles["radio-label"]} ${styles["choice-label"]}`}
                    aria-hidden={!field.label || undefined}
                  >
                    {label}
                  </span>
                ) : (
                  <label id={`${id}-label`} htmlFor={id} className={inputStyles["input-label"]}>
                    {label}
                  </label>
                ))}
              <div className={inputStyles["input-control"]}>
                {radio ? (
                  <Radio
                    name={field.name}
                    value={text}
                    options={field.options ?? []}
                    onChange={(next) => onChange(field.name, next)}
                    required={field.required}
                    readOnly={readOnly}
                  />
                ) : (
                  <Select
                    id={id}
                    name={field.name}
                    value={Array.isArray(value) ? value : text}
                    options={field.options ?? []}
                    multiple={field.multiple}
                    readOnly={readOnly}
                    required={field.required}
                    placeholder={field.placeholder ?? `Chọn ${field.label.toLowerCase()}`}
                    onChange={(next) => onChange(field.name, next)}
                  />
                )}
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
            value={field.type === "number" && !readOnly && text ? unformatMoneyInput(text) : text}
            type={field.type === "number" && readOnly ? "text" : field.type ?? "text"}
            max={field.max}
            readOnly={readOnly}
            required={field.required}
            placeholder={field.placeholder ?? `Nhập ${field.label.toLowerCase()}`}
            error={errors[field.name]}
            onChange={(next) => onChange(field.name, field.type === "tel" ? formatPhoneInput(next) : next)}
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
        <ContactFields
          value={contact}
          fieldKey={`contacts.${index}`}
          errors={errors}
          readOnly={readOnly}
          required={required}
          onChange={(field, value) =>
            onChange(
              values.map((item, row) => (row === index ? { ...item, [field]: value } : item)),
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
  errors: Errors;
  setErrors: Dispatch<SetStateAction<Errors>>;
  validate: () => Errors;
  onSave?: () => string | undefined;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  saveLabel?: string;
};
// Chung vỏ form, submit và điều hướng bàn phím; giữ validation ở từng nghiệp vụ Club.
export const FormShell = ({
  title,
  readOnly,
  errors,
  setErrors,
  validate,
  onSave,
  onClose,
  children,
  className = "",
  saveLabel = "Thêm",
}: ShellProps) => {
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
      className={`content ${styles["form-card"]} ${className}`}
      noValidate
      onKeyDown={createFormKeyDown({ validateField })}
      onSubmit={(event) => {
        event.preventDefault();
        if (readOnly) return;
        const checked = validate();
        setErrors(checked);
        if (Object.keys(checked).length) return;
        const error = onSave?.();
        if (error) setErrors({ submit: error });
      }}
    >
      <h1 className="h1">{title}</h1>
      {children}
      {errors.submit && (
        <div className={styles["form-columns"]}>
          <p className={inputStyles["input-error-message"]} role="alert">
            {errors.submit}
          </p>
        </div>
      )}
      <div className={styles["form-footer"]}>
        <Button text={readOnly ? "Đóng" : "Hủy"} primary={false} onClick={onClose} />
        {!readOnly && <Button text={saveLabel} type="submit" />}
      </div>
    </form>
  );
};
