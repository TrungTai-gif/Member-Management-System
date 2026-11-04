import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/Button/Button";
import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import Select from "../../../components/Select/Select";
import CustomerFormLayout from "../../../features/customers/CustomerFormLayout/CustomerFormLayout";
import FormSection from "../../../features/customers/FormSection/FormSection";
import {
  addIndividual,
  emptyIndividual,
  updateIndividual,
} from "../../../data/customers.mock";
import type { Option } from "../../../data/options.mock";
import {
  activeOptions,
  boardTermOptions,
  boardTitleOptions,
  fieldOptions,
  genderOptions,
  industryOptions,
  yesNoOptions,
} from "../../../data/options.mock";
import type {
  Errors,
  FormMode,
  Gender,
  IndividualFormValues,
} from "../../../types/typesCustomer";
import {
  asString,
  formatDateInput,
  formatPhoneInput,
} from "../../../utils/formatCustomer";
import { validateIndividual } from "../../../utils/validateCustomer";
import styles from "./IndividualForm.module.css";
import inputStyles from "../../../components/Input/Input.module.css";

const LIST_PATH = "/customers/individual";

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
  birthday: formatDateInput,
  phone: formatPhoneInput,
};

const TITLES: Record<FormMode, string> = {
  create: "Thêm Khách hàng",
  view: "Chi tiết Khách hàng",
  edit: "Chỉnh sửa Khách hàng",
};

type IndividualFormProps = {
  mode: FormMode;
  id?: string;
  initialValues?: IndividualFormValues;
};

// Form khách hàng cá nhân (KHCN) dùng chung cho 3 chế độ: thêm mới, xem chi tiết, chỉnh sửa.
const IndividualForm = ({ mode, id, initialValues }: IndividualFormProps) => {
  const navigate = useNavigate();
  const readOnly = mode === "view";
  const strict = mode !== "create";

  const [values, setValues] = useState<IndividualFormValues>(
    () => initialValues ?? emptyIndividual(),
  );
  const [errors, setErrors] = useState<Errors>({});

  // Cập nhật giá trị một trường của form và xóa lỗi tương ứng.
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

  /* -------------------------------- hành động ------------------------------- */
  // Kiểm tra dữ liệu, nếu hợp lệ thì thêm/cập nhật khách hàng rồi chuyển sang trang chi tiết.
  const handleSubmit = () => {
    const nextErrors = validateIndividual(values, mode);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (mode === "create") {
      navigate(`/customers/individual/${addIndividual(values)}`, {
        replace: true,
      });
    } else if (id) {
      updateIndividual(id, values);
      navigate(`/customers/individual/${id}`, { replace: true });
    }
  };

  // Hủy thao tác: về trang chi tiết nếu đang sửa, ngược lại về danh sách.
  const handleCancel = () => {
    if (mode === "edit" && id) navigate(`/customers/individual/${id}`);
    else navigate(LIST_PATH);
  };

  /* --------------------------------- render --------------------------------- */
  // Trả về placeholder; ở chế độ chỉ xem thì hiển thị "-".
  const ph = (text: string) => (readOnly ? "-" : text);

  // Tạo ô nhập văn bản cho một trường, tự định dạng khi nhập (ngày sinh, số điện thoại).
  const text = (
    key: TextKey,
    label: string,
    placeholder: string,
    required = false,
  ) => (
    <Input
      label={label}
      placeholder={ph(placeholder)}
      required={required}
      readOnly={readOnly}
      value={values[key]}
      onChange={(v) => set(key, (formatters[key] ?? ((x: string) => x))(v))}
      error={errors[key]}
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
        placeholder={ph(placeholder)}
        options={options}
        value={values[key]}
        onChange={(v) => set(key, asString(v))}
        readOnly={readOnly}
      />
      {errors[key] && (
        <div className={styles.boardRadio}>
          <span className={inputStyles["input-error-message"]}>{errors[key]}</span>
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
          onClick={() => navigate(LIST_PATH)}
        />
        <Button
          text="Chỉnh sửa"
          onClick={() => id && navigate(`/customers/individual/${id}/edit`)}
        />
      </>
    ) : (
      <>
        <Button text="Hủy" primary={false} onClick={handleCancel} />
        <Button
          text={mode === "create" ? "Thêm" : "Lưu"}
          onClick={handleSubmit}
        />
      </>
    );

  return (
    <CustomerFormLayout title={TITLES[mode]} locked={readOnly} footer={footer}>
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
              strict,
            )}

            <Radio
              name="individual-gender"
              label="Giới tính"
              required={strict}
              readOnly={readOnly}
              options={genderOptions}
              value={values.gender}
              onChange={(v) => set("gender", v as Gender)}
            />

            {text("phone", "Số điện thoại", "Nhập số điện thoại", strict)}
            {text("email", "Email", "Nhập email", true)}
            {text("unit", "Đơn vị", "Nhập đơn vị")}
          </FormSection>
        </div>

        <div className={styles.column}>
          <FormSection title="2. Ngành - Lĩnh vực">
            <Select
              label="Ngành"
              placeholder={ph("Chọn ngành")}
              options={industryOptions}
              value={values.industry}
              onChange={(v) => set("industry", asString(v))}
              readOnly={readOnly}
            />
            <Select
              label="Lĩnh vực"
              placeholder={ph("Chọn lĩnh vực")}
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
  );
};

export default IndividualForm;
