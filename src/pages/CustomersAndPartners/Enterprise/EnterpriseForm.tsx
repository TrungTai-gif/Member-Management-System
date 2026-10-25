import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../../components/Button/Button";
import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import Select from "../../../components/Select/Select";
import Status from "../../../components/Status/Status";
import ContactFields from "../../../features/customers/ContactFields/ContactFields";
import CustomerFormLayout from "../../../features/customers/CustomerFormLayout/CustomerFormLayout";
import FormSection from "../../../features/customers/FormSection/FormSection";
import {
  addEnterprise,
  emptyContact,
  emptyEnterprise,
  updateEnterprise,
} from "../../../data/customers.mock";
import {
  activeOptions,
  certificateOptions,
  clubOptions,
  fieldOptions,
  industryOptions,
  marketOptions,
  sizeOptions,
  targetCustomerOptions,
} from "../../../data/options.mock";
import type {
  Contact,
  EnterpriseFormValues,
  Errors,
  FormMode,
} from "../../../types/typesCustomer";
import {
  asArray,
  asString,
  formatDateInput,
  formatMoneyInput,
  formatPhoneInput,
} from "../../../utils/formatCustomer";
import { validateEnterprise } from "../../../utils/validateCustomer";
import styles from "./EnterpriseForm.module.css";

const LIST_PATH = "/customers/enterprise";

type TextKey =
  | "loginCode"
  | "cardCode"
  | "nameVi"
  | "nameEn"
  | "shortName"
  | "headOffice"
  | "transactionOffice"
  | "taxCode"
  | "phone"
  | "website"
  | "fanpage"
  | "foundedDate"
  | "charterCapital"
  | "revenue2021"
  | "email"
  | "certificate"
  | "award"
  | "commendation";

const formatters: Partial<Record<TextKey, (value: string) => string>> = {
  phone: formatPhoneInput,
  foundedDate: formatDateInput,
  charterCapital: formatMoneyInput,
  revenue2021: formatMoneyInput,
};

const MONEY_KEYS: TextKey[] = ["charterCapital", "revenue2021"];

const TITLES: Record<FormMode, string> = {
  create: "Thêm Khách hàng",
  view: "Chi tiết Khách hàng",
  edit: "Chỉnh sửa Khách hàng",
};

type EnterpriseFormProps = {
  mode: FormMode;
  id?: string;
  initialValues?: EnterpriseFormValues;
};

// Form khách hàng doanh nghiệp dùng chung cho 3 chế độ: thêm mới, xem chi tiết, chỉnh sửa.
const EnterpriseForm = ({ mode, id, initialValues }: EnterpriseFormProps) => {
  const navigate = useNavigate();
  const readOnly = mode === "view";

  const [values, setValues] = useState<EnterpriseFormValues>(
    () => initialValues ?? emptyEnterprise(),
  );
  const [errors, setErrors] = useState<Errors>({});

  /* ---------------------------- cập nhật state ---------------------------- */
  // Xóa lỗi của một trường khi người dùng bắt đầu sửa lại trường đó.
  const clearError = (key: string) =>
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

  // Cập nhật giá trị một trường của form và xóa lỗi tương ứng.
  const set = <K extends keyof EnterpriseFormValues>(
    key: K,
    value: EnterpriseFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    clearError(key);
  };

  // Cập nhật một trường trong thông tin lãnh đạo đơn vị.
  const updateLeader = (field: keyof Contact, value: string) => {
    setValues((prev) => ({
      ...prev,
      leader: { ...prev.leader, [field]: value },
    }));
    clearError(`leader.${field}`);
  };

  // Cập nhật một trường của người phụ trách kết nối tại vị trí index.
  const updateContact = (
    index: number,
    field: keyof Contact,
    value: string,
  ) => {
    setValues((prev) => ({
      ...prev,
      contacts: prev.contacts.map((contact, i) =>
        i === index ? { ...contact, [field]: value } : contact,
      ),
    }));
    clearError(`contacts.${index}.${field}`);
  };

  // Thêm một người phụ trách kết nối mới (rỗng) vào danh sách.
  const addContact = () =>
    setValues((prev) => ({
      ...prev,
      contacts: [...prev.contacts, emptyContact()],
    }));

  /* -------------------------------- hành động ------------------------------- */
  // Kiểm tra dữ liệu, nếu hợp lệ thì thêm/cập nhật khách hàng rồi chuyển sang trang chi tiết.
  const handleSubmit = () => {
    const nextErrors = validateEnterprise(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (mode === "create") {
      navigate(`/customers/enterprise/${addEnterprise(values)}`, {
        replace: true,
      });
    } else if (id) {
      updateEnterprise(id, values);
      navigate(`/customers/enterprise/${id}`, { replace: true });
    }
  };

  // Hủy thao tác: về trang chi tiết nếu đang sửa, ngược lại về danh sách.
  const handleCancel = () => {
    if (mode === "edit" && id) navigate(`/customers/enterprise/${id}`);
    else navigate(LIST_PATH);
  };

  /* --------------------------------- render --------------------------------- */
  // Trả về placeholder; ở chế độ chỉ xem thì hiển thị "-".
  const ph = (text: string) => (readOnly ? "-" : text);

  // Tạo ô nhập văn bản cho một trường, tự định dạng khi nhập và thêm "VNĐ" cho trường tiền ở chế độ xem.
  const text = (
    key: TextKey,
    label: string,
    placeholder: string,
    required = false,
  ) => {
    const raw = values[key];
    const display =
      readOnly && raw && MONEY_KEYS.includes(key) ? `${raw} VNĐ` : raw;

    return (
      <Input
        label={label}
        placeholder={ph(placeholder)}
        required={required}
        readOnly={readOnly}
        value={display}
        onChange={(v) => set(key, (formatters[key] ?? ((x: string) => x))(v))}
        error={errors[key]}
      />
    );
  };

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
          onClick={() => id && navigate(`/customers/enterprise/${id}/edit`)}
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
        {/* ============================ CỘT TRÁI ============================ */}
        <div className={styles.column}>
          <FormSection title="1. Thông tin doanh nghiệp">
            {text(
              "loginCode",
              mode === "create" ? "Mã đăng nhập" : "Mã Khách hàng",
              "Nhập mã Khách hàng",
              true,
            )}
            {text("cardCode", "Mã thẻ", "Nhập mã thẻ")}
            {text(
              "nameVi",
              "Tên doanh nghiệp (Tiếng Việt)",
              "Nhập tên doanh nghiệp",
              true,
            )}
            {text(
              "nameEn",
              "Tên doanh nghiệp (Tiếng Anh)",
              "Nhập tên doanh nghiệp",
            )}
            {text(
              "shortName",
              "Tên doanh nghiệp (Tên viết tắt)",
              "Nhập tên doanh nghiệp",
            )}
            {text(
              "headOffice",
              "Địa chỉ trụ sở chính",
              "Nhập địa chỉ trụ sở chính",
              true,
            )}
            {text(
              "transactionOffice",
              "Địa chỉ văn phòng giao dịch",
              "Nhập địa chỉ văn phòng giao dịch",
            )}
            {text("taxCode", "Mã số thuế", "Nhập mã số thuế")}
            {text("phone", "Số điện thoại", "Nhập số điện thoại", true)}
            {text("website", "Website", "Nhập website")}
            {text("fanpage", "Fanpage", "Nhập fanpage")}
            {text("foundedDate", "Ngày thành lập", "Nhập ngày thành lập")}
            {text("charterCapital", "Vốn điều lệ", "Nhập số vốn điều lệ")}
            {text(
              "revenue2021",
              mode === "create"
                ? "Doanh thu trước gia nhập"
                : "Doanh thu năm 2021",
              "Nhập doanh thu năm 2021",
            )}
            {text("email", "Email", "Nhập email", true)}
          </FormSection>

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

          <FormSection title="3. Thị trường">
            <Select
              multiple
              label="Thị trường"
              placeholder={ph("Chọn thị trường")}
              options={marketOptions}
              value={values.markets}
              onChange={(v) => set("markets", asArray(v))}
              readOnly={readOnly}
            />
          </FormSection>

          <FormSection title="4. Khách hàng mục tiêu">
            <Select
              multiple
              label="Khách hàng mục tiêu"
              placeholder={ph("Chọn khách hàng mục tiêu")}
              options={targetCustomerOptions}
              value={values.targetCustomers}
              onChange={(v) => set("targetCustomers", asArray(v))}
              readOnly={readOnly}
            />
          </FormSection>

          <FormSection title="5. Quy mô doanh nghiệp">
            <Radio
              className={styles.sizeRadio}
              name="enterprise-size"
              readOnly={readOnly}
              options={sizeOptions}
              value={values.size}
              onChange={(v) => set("size", v)}
            />
          </FormSection>
        </div>

        {/* ============================ CỘT PHẢI ============================ */}
        <div className={styles.column}>
          <FormSection title="6. Chứng chỉ và giải thưởng">
            <Select
              label="Chứng chỉ"
              placeholder={ph("Chọn chứng chỉ")}
              options={certificateOptions}
              value={values.certificate}
              onChange={(v) => set("certificate", asString(v))}
              readOnly={readOnly}
            />
            {text("award", "Giải thưởng", "Nhập giải thưởng")}
            {text(
              "commendation",
              "Bằng khen, giấy khen",
              "Nhập bằng khen, giấy khen",
            )}
          </FormSection>

          <FormSection title="7. Lãnh đạo đơn vị">
            <ContactFields
              fieldKey="leader"
              value={values.leader}
              onChange={updateLeader}
              errors={errors}
              readOnly={readOnly}
              showBirthday={mode !== "create"}
              required={["email"]}
            />
          </FormSection>

          <FormSection title="8. Phụ trách kết nối">
            {values.contacts.map((contact, index) => (
              <div
                key={index}
                className={index > 0 ? styles.contactDivided : styles.contact}
              >
                <ContactFields
                  fieldKey={`contacts.${index}`}
                  value={contact}
                  onChange={(field, value) =>
                    updateContact(index, field, value)
                  }
                  errors={errors}
                  readOnly={readOnly}
                  required={["fullName", "position", "phone", "gender"]}
                />
              </div>
            ))}

            {!readOnly && (
              <div className={styles.addRow}>
                <button
                  type="button"
                  className={styles.addButton}
                  onClick={addContact}
                >
                  <span className={styles.addIcon} aria-hidden="true">
                    +
                  </span>
                  Thêm người phụ trách
                </button>
              </div>
            )}
          </FormSection>

          <FormSection title="9. Câu lạc bộ">
            <Select
              multiple
              label="Câu lạc bộ"
              placeholder={
                readOnly ? "-" : "Chọn câu lạc bộ (được phép chọn nhiều)"
              }
              options={clubOptions}
              value={values.clubs}
              onChange={(v) => set("clubs", asArray(v))}
              readOnly={readOnly}
            />
          </FormSection>

          {mode !== "create" && (
            <FormSection title="10. Thông tin tài khoản">
              <Input
                label="Thông tin đăng nhập"
                readOnly
                value={values.loginCode}
                onChange={() => undefined}
              />

              {readOnly ? (
                <div className={styles.statusRow}>
                  <span className={styles.statusLabel}>
                    Tình trạng hoạt động
                  </span>
                  <Status
                    status={values.isActive ? "success" : "error"}
                    text={
                      values.isActive ? "Đang hoạt động" : "Ngưng hoạt động"
                    }
                  />
                </div>
              ) : (
                <Radio
                  name="enterprise-active"
                  label="Tình trạng hoạt động"
                  options={activeOptions}
                  value={values.isActive ? "active" : "inactive"}
                  onChange={(v) => set("isActive", v === "active")}
                />
              )}
            </FormSection>
          )}
        </div>
      </div>
    </CustomerFormLayout>
  );
};

export default EnterpriseForm;
