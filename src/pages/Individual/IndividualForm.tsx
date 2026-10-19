import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import Radio from "../../components/Radio/Radio";
import Select from "../../components/Select/Select";
import CustomerFormLayout from "../../features/customers/CustomerFormLayout/CustomerFormLayout";
import FormSection from "../../features/customers/FormSection/FormSection";
import { addIndividual, emptyIndividual } from "../../data/customers.mock";
import {
  fieldOptions,
  genderOptions,
  industryOptions,
  yesNoOptions,
} from "../../data/options.mock";
import type {
  Errors,
  Gender,
  IndividualFormValues,
} from "../../types/typesCustomer";
import {
  asString,
  formatDateInput,
  formatPhoneInput,
} from "../../utils/formatCustomer";
import { validateIndividual } from "../../utils/validateCustomer";
import styles from "./IndividualForm.module.css";

type TextKey =
  | "loginCode"
  | "cardCode"
  | "fullName"
  | "position"
  | "birthday"
  | "phone"
  | "email"
  | "unit"
  | "boardTitle"
  | "boardTerm";

const formatters: Partial<Record<TextKey, (value: string) => string>> = {
  birthday: formatDateInput,
  phone: formatPhoneInput,
};

/** Form Thêm mới Khách hàng cá nhân (KHCN). */
const IndividualForm = () => {
  const navigate = useNavigate();

  const [values, setValues] = useState<IndividualFormValues>(emptyIndividual);
  const [errors, setErrors] = useState<Errors>({});

  const set = <K extends keyof IndividualFormValues>(
    key: K,
    value: IndividualFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = () => {
    const nextErrors = validateIndividual(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    addIndividual(values);
    navigate(-1);
  };

  const text = (
    key: TextKey,
    label: string,
    placeholder: string,
    required = false,
  ) => (
    <Input
      label={label}
      placeholder={placeholder}
      required={required}
      value={values[key]}
      onChange={(v) => set(key, (formatters[key] ?? ((x: string) => x))(v))}
      error={errors[key]}
    />
  );

  return (
    <CustomerFormLayout
      title="Thêm Khách hàng"
      footer={
        <>
          <Button text="Hủy" primary={false} onClick={() => navigate(-1)} />
          <Button text="Thêm" onClick={handleSubmit} />
        </>
      }
    >
      <div className={styles.columns}>
        <div className={styles.column}>
          <FormSection title="1. Thông tin cá nhân">
            {text("loginCode", "Mã đăng nhập", "Nhập mã Khách hàng", true)}
            {text("cardCode", "Mã thẻ", "Nhập mã thẻ")}
            {text("fullName", "Họ và tên", "Nhập họ và tên", true)}
            {text("position", "Chức vụ", "Nhập chức vụ")}
            {text("birthday", "Ngày sinh", "Chọn ngày sinh (dd/mm/yyyy)")}

            <Radio
              name="individual-gender"
              label="Giới tính"
              options={genderOptions}
              value={values.gender}
              onChange={(v) => set("gender", v as Gender)}
            />

            {text("phone", "Số điện thoại", "Nhập số điện thoại")}
            {text("email", "Email", "Nhập email", true)}
            {text("unit", "Đơn vị", "Nhập đơn vị")}
          </FormSection>
        </div>

        <div className={styles.column}>
          <FormSection title="2. Ngành - Lĩnh vực">
            <Select
              label="Ngành"
              placeholder="Chọn ngành"
              options={industryOptions}
              value={values.industry}
              onChange={(v) => set("industry", asString(v))}
            />
            <Select
              label="Lĩnh vực"
              placeholder="Chọn lĩnh vực"
              options={fieldOptions}
              value={values.field}
              onChange={(v) => set("field", asString(v))}
            />
          </FormSection>

          <FormSection title="3. Ban chấp hành">
            {/* Radio không có label: thụt vào để thẳng hàng với cột field */}
            <div className={styles.boardRadio}>
              <Radio
                name="individual-board"
                options={yesNoOptions}
                value={values.isBoard}
                onChange={(v) => set("isBoard", v as "yes" | "no")}
              />
            </div>

            {values.isBoard === "yes" && (
              <>
                {text("boardTitle", "Chức danh", "Nhập chức danh", true)}
                {text("boardTerm", "Nhiệm kỳ", "Nhập nhiệm kỳ", true)}
              </>
            )}
          </FormSection>
        </div>
      </div>
    </CustomerFormLayout>
  );
};

export default IndividualForm;
