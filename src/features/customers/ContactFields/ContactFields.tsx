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

const ContactFields = ({
  value,
  onChange,
  fieldKey,
  errors,
  readOnly,
  showBirthday = false,
  required = [],
}: ContactFieldsProps) => {
  const isRequired = (field: keyof Contact) => required.includes(field);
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
          placeholder={ph("Nhập ngày sinh (dd/mm/yyyy)")}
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
