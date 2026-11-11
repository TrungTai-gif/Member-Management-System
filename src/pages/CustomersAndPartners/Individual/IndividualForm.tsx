import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/Button/Button";
import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import Select from "../../../components/Select/Select";
import CustomerFormLayout from "../../../features/Customers/CustomerFormLayout/CustomerFormLayout";
import FormSection from "../../../features/Customers/FormSection/FormSection";
import { emptyIndividual } from "../../../constants/initialValues";
import type { Option } from "../../../constants/options";
import {
  activeOptions,
  boardTermOptions,
  boardTitleOptions,
  fieldOptions,
  industryOptions,
  yesNoOptions,
} from "../../../constants/options";
import {
  genderOptions,
  type Errors,
  type FormMode,
  type Gender,
  type IndividualFormValues,
} from "../../../types/typesCustomer";
import { asString, formatPhoneInput } from "../../../utils/formatCustomer";
import {
  validateIndividual,
  validateIndividualField,
} from "../../../utils/validate/validateCustomer";
import { TODAY } from "../../../utils/validate/validateCommon";
import { createFormKeyDown } from "../../../utils/handleFormEnter";
import { usePermission } from "../../../hooks/usePermission";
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
  initialValues?: IndividualFormValues;
  onSubmit?: (values: IndividualFormValues) => Promise<void>;
};

// Form khách hàng cá nhân (KHCN) dùng chung cho 3 chế độ: thêm mới, xem chi tiết, chỉnh sửa.
const IndividualForm = ({
  mode,
  initialValues,
  onSubmit,
}: IndividualFormProps) => {
  const navigate = useNavigate();
  const { hasPermission } = usePermission();
  const readOnly = mode === "view";

  const [values, setValues] = useState<IndividualFormValues>(
    () => initialValues ?? emptyIndividual(),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  // Cập nhật giá trị một trường của form và validate regex realtime.
  const set = <K extends keyof IndividualFormValues>(
    key: K,
    value: IndividualFormValues[K],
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
    const nextErrors = validateIndividual(values, mode);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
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
    navigate(-1);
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
          onClick={() => navigate(-1)}
        />
        {hasPermission("5.3") && (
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
    ) : (
      <>
        <Button text="Hủy" primary={false} onClick={handleCancel} />
        <Button
          type="submit"
          text={mode === "create" ? "Thêm" : "Lưu"}
          onClick={handleSubmit}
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
        title={TITLES[mode]}
        locked={readOnly}
        footer={footer}
      >
        <div className={styles.columns}>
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

          <div className={styles.column}>
            <FormSection title="2. Ngành - Lĩnh vực">
              <Select
                label="Ngành"
                placeholder={"Chọn ngành"}
                options={industryOptions}
                value={values.industry}
                onChange={(v) => set("industry", asString(v))}
                readOnly={readOnly}
              />
              <Select
                label="Lĩnh vực"
                placeholder={"Chọn lĩnh vực"}
                options={fieldOptions}
                value={values.field}
                onChange={(v) => set("field", asString(v))}
                readOnly={readOnly}
              />
            </FormSection>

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
                  {boardSelect(
                    "boardTerm",
                    "Nhiệm kỳ",
                    "Chọn nhiệm kỳ",
                    boardTermOptions,
                  )}
                </>
              )}
            </FormSection>

            {mode !== "create" && (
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
        </div>
      </CustomerFormLayout>
    </form>
  );
};

export default IndividualForm;
