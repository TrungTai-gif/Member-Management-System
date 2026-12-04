import { useId, useState } from "react";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import type { LevelValues } from "../../types/typesLevel";
import {
  formatMoneyInput,
  unformatMoneyInput,
} from "../../utils/formatCustomer";
import {
  checkRequired,
  type Errors,
} from "../../utils/validate/validateCommon";
import { createFormKeyDown } from "../../utils/handleFormEnter";
import { usePermission } from "../../hooks/usePermission";
import inputStyles from "../../components/Input/Input.module.css";
import styles from "./LevelForm.module.css";

type LevelFormProps = {
  mode: "view" | "edit";
  initialValues: LevelValues;
  onSave: (values: LevelValues) => void;
  onClose: () => void;
  onEdit: () => void;
};

type FormErrors = Partial<
  Record<"name" | "monthlyFee" | "minimumContribution", string>
>;

// Dùng chung các trường và bố cục cho chế độ chi tiết và chỉnh sửa.
const LevelForm = ({
  mode,
  initialValues,
  onSave,
  onClose,
  onEdit,
}: LevelFormProps) => {
  const { hasPermission } = usePermission();
  const readOnly = mode === "view";
  const fieldId = useId();
  const [values, setValues] = useState(() => ({
    name: initialValues.name,
    description: initialValues.description,
    monthlyFee: formatMoneyInput(String(initialValues.monthlyFee)),
    minimumContribution: formatMoneyInput(
      String(initialValues.minimumContribution),
    ),
  }));
  const [errors, setErrors] = useState<FormErrors>({});

  // Cập nhật trường đang nhập và xóa lỗi tương ứng khi giá trị đã hợp lệ.
  const updateField = (key: keyof typeof values, value: string) => {
    if (readOnly) return;
    setValues((current) => ({ ...current, [key]: value }));
    if (key !== "description" && value.trim()) {
      setErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  // Dùng cùng quy tắc bắt buộc khi nhấn Enter và khi lưu toàn bộ form.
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
      "monthlyFee",
      values.monthlyFee,
      "Vui lòng nhập mức phí phải nộp.",
    );
    checkRequired(
      nextErrors,
      "minimumContribution",
      values.minimumContribution,
      "Vui lòng nhập đóng góp tối thiểu.",
    );
    return nextErrors;
  };

  // Hiện lỗi riêng cho ô đang nhập, không làm xuất hiện lỗi của các ô khác.
  const validateField = (name: string) => {
    if (
      name !== "name" &&
      name !== "monthlyFee" &&
      name !== "minimumContribution"
    )
      return true;
    const error = validateValues()[name];
    setErrors((current) => ({ ...current, [name]: error }));
    return !error;
  };

  // Kiểm tra dữ liệu bắt buộc trước khi chuyển tiền định dạng sang giá trị số.
  const handleSave = () => {
    if (readOnly) return;
    const nextErrors = validateValues();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSave({
      name: values.name.trim(),
      description: values.description,
      monthlyFee: unformatMoneyInput(values.monthlyFee),
      minimumContribution: unformatMoneyInput(values.minimumContribution),
    });
  };

  // Ghép nhãn với Input chung; trường tiền có đơn vị giống thiết kế.
  const renderInput = (
    key: "name" | "monthlyFee" | "minimumContribution",
    label: string,
  ) => (
    <div className={styles.field}>
      <label htmlFor={`${fieldId}-${key}`}>{label}</label>
      <div className={styles.control}>
        <Input
          id={`${fieldId}-${key}`}
          name={key}
          inputMode={key === "name" ? undefined : "numeric"}
          value={values[key]}
          onChange={(value) =>
            updateField(key, key === "name" ? value : formatMoneyInput(value))
          }
          readOnly={readOnly}
          required={!readOnly}
          error={errors[key]}
        />
        {key !== "name" && (
          <span className={styles.unit} aria-hidden="true">
            VNĐ/tháng
          </span>
        )}
      </div>
    </div>
  );

  return (
    <form
      className={`content ${styles.card}`}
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
              className={`${inputStyles["input-element"]} ${styles.description} ${readOnly ? styles["description-readonly"] : ""}`}
            />
          </div>
        </div>
        <div className={`${styles.column} ${styles["money-column"]}`}>
          {renderInput("monthlyFee", "Mức phí phải nộp")}
          {renderInput("minimumContribution", "Đóng góp tối thiểu")}
        </div>
      </div>
      <div className={styles.footer}>
        <Button
          text={readOnly ? "Đóng" : "Hủy"}
          primary={false}
          onClick={onClose}
        />
        {(!readOnly || hasPermission("12.2")) && (
          <Button
            text={readOnly ? "Chỉnh sửa" : "Lưu"}
            type={readOnly ? "button" : "submit"}
            onClick={readOnly ? onEdit : undefined}
          />
        )}
      </div>
    </form>
  );
};

export default LevelForm;
