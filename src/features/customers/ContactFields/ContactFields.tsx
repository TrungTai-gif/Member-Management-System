import React from "react";
import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import { genderOptions } from "../../../data/options.mock";
import type { Contact, Errors, Gender } from "../../../types/typesCustomer";
import {
  formatDateInput,
  formatPhoneInput,
} from "../../../utils/formatCustomer";

type ContactFieldsProps = {
  value: Contact;
  onChange: (field: keyof Contact, value: string) => void;
  fieldKey: string;
  errors: Errors;
  readOnly: boolean;
  showBirthday?: boolean;
  required?: Array<keyof Contact>;
};

// Nhóm các ô nhập thông tin liên hệ (họ tên, ngày sinh, chức vụ, SĐT, giới tính, email), hỗ trợ chế độ chỉ xem.
const ContactFields = ({
  value,
  onChange,
  fieldKey,
  errors,
  readOnly,
  showBirthday = false,
  required = [],
}: ContactFieldsProps) => {
  // Kiểm tra trường có nằm trong danh sách bắt buộc nhập hay không.
  const isRequired = (field: keyof Contact) => required.includes(field);
  // Trả về placeholder; ở chế độ chỉ xem thì hiển thị "-" thay cho gợi ý nhập.
  const ph = (text: string) => (readOnly ? "-" : text);

  return (
    <>
      <Input
        label="Họ và tên"
        placeholder={ph("Nhập họ và tên")}
        required={isRequired("fullName")}
        readOnly={readOnly}
        value={value.fullName}
        onChange={(v) => onChange("fullName", v)}
        error={errors[`${fieldKey}.fullName`]}
      />

      {showBirthday && (
        <Input
          label="Ngày sinh"
          placeholder={ph("Nhập ngày sinh")}
          readOnly={readOnly}
          value={value.birthday}
          onChange={(v) => onChange("birthday", formatDateInput(v))}
          error={errors[`${fieldKey}.birthday`]}
        />
      )}

      <Input
        label="Chức vụ"
        placeholder={ph("Nhập chức vụ")}
        required={isRequired("position")}
        readOnly={readOnly}
        value={value.position}
        onChange={(v) => onChange("position", v)}
        error={errors[`${fieldKey}.position`]}
      />

      <Input
        label="Số điện thoại"
        placeholder={ph("Nhập số điện thoại")}
        required={isRequired("phone")}
        readOnly={readOnly}
        value={value.phone}
        onChange={(v) => onChange("phone", formatPhoneInput(v))}
        error={errors[`${fieldKey}.phone`]}
      />

      <Radio
        name={`${fieldKey}-gender`}
        label="Giới tính"
        required={isRequired("gender")}
        readOnly={readOnly}
        options={genderOptions}
        value={value.gender}
        onChange={(v) => onChange("gender", v as Gender)}
      />

      <Input
        label="Email liên hệ trực tiếp"
        placeholder={ph("Nhập địa chỉ email")}
        required={isRequired("email")}
        readOnly={readOnly}
        value={value.email}
        onChange={(v) => onChange("email", v)}
        error={errors[`${fieldKey}.email`]}
      />
    </>
  );
};

export default ContactFields;
