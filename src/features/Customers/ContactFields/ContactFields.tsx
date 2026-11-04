import React from "react";
import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import {
  genderOptions,
  type Contact,
  type Errors,
  type Gender,
} from "../../../types/typesCustomer";
import { formatPhoneInput } from "../../../utils/formatCustomer";
import { TODAY } from "../../../utils/validate/validateCustomer";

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

  return (
    <>
      <Input
        name={`${fieldKey}.fullName`}
        label="Họ và tên"
        placeholder="Nhập họ và tên"
        required={isRequired("fullName")}
        readOnly={readOnly}
        value={value.fullName ?? ""}
        onChange={(v) => onChange("fullName", v)}
        error={errors[`${fieldKey}.fullName`]}
      />

      {showBirthday && (
        <Input
          name={`${fieldKey}.birthday`}
          type="date"
          max={TODAY}
          label="Ngày sinh"
          placeholder="Nhập ngày sinh"
          readOnly={readOnly}
          value={value.birthday ?? ""}
          onChange={(v) => onChange("birthday", v)}
          error={errors[`${fieldKey}.birthday`]}
        />
      )}

      <Input
        name={`${fieldKey}.position`}
        label="Chức vụ"
        placeholder="Nhập chức vụ"
        required={isRequired("position")}
        readOnly={readOnly}
        value={value.position ?? ""}
        onChange={(v) => onChange("position", v)}
        error={errors[`${fieldKey}.position`]}
      />

      <Input
        name={`${fieldKey}.phone`}
        type="tel"
        label="Số điện thoại"
        placeholder="Nhập số điện thoại"
        required={isRequired("phone")}
        readOnly={readOnly}
        value={value.phone ?? ""}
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
        error={errors[`${fieldKey}.gender`]}
      />

      <Input
        name={`${fieldKey}.email`}
        label="Email liên hệ trực tiếp"
        placeholder="Nhập địa chỉ email"
        required={isRequired("email")}
        readOnly={readOnly}
        value={value.email ?? ""}
        onChange={(v) => onChange("email", v)}
        error={errors[`${fieldKey}.email`]}
      />
    </>
  );
};

export default ContactFields;
