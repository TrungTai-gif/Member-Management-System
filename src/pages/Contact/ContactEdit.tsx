
import { useEffect, useState } from "react";
import {
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router-dom";
import type { FormEvent, KeyboardEvent } from "react";

import Input from "../../components/Input/Input";
import Button from "../../components/Button/Button";
import type { MainContext } from "../../layouts/MainScreen/MainScreen";
import { createFormKeyDown } from "../../utils/handleFormEnter";
import { formatPhoneInput } from "../../utils/formatCustomer";
import {
  validateContact,
  validateContactField,
} from "../../utils/validate/validateContact";

import styles from "./ContactEdit.module.css";

export type ContactInfo = {
  hotline: string;
  website: string;
  fanpage: string;
  email: string;
  address: string;
};

const initialContactInfo: ContactInfo = {
  hotline: "(+84) 283 932 0999",
  website: "www.hca.org.vn",
  fanpage: "HCAVietNam",
  email: "hca@hca.org.vn",
  address:
    "224 Điện Biên Phủ, Phường Võ Thị Sáu, Quận 3, Thành phố Hồ Chí Minh",
};

const contactFields = [
  { name: "hotline", label: "Tổng đài" },
  { name: "website", label: "Website" },
  { name: "fanpage", label: "Fanpage" },
  { name: "email", label: "Email" },
  { name: "address", label: "Địa chỉ" },
] as const;

/** Cho phep chinh sua va cap nhat thong tin lien he. */
const ContactEdit = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setActions } = useOutletContext<MainContext>();

  const savedInfo = location.state?.contactInfo as
    | Partial<ContactInfo>
    | undefined;

  const [formData, setFormData] = useState<ContactInfo>(() => ({
    ...initialContactInfo,
    ...savedInfo,
  }));

  const [errors, setErrors] = useState<
    Partial<Record<keyof ContactInfo, string>>
  >({});

  // An action ben phai khi dang chinh sua.
  useEffect(() => {
    setActions([]);

    return () => setActions([]);
  }, [setActions]);

  /**
   * Cap nhat gia tri va validate truong thong tin lien he.
   */
  const handleChange = (name: keyof ContactInfo, value: string) => {
    const normalizedValue =
      name === "hotline" ? formatPhoneInput(value) : value;

    setFormData((previous) => ({
      ...previous,
      [name]: normalizedValue,
    }));

    setErrors((previous) => {
      const next = { ...previous };

      if (!normalizedValue.trim()) {
        delete next[name];
      } else {
        const error = validateContactField(name, normalizedValue);

        if (error) next[name] = error;
        else delete next[name];
      }

      return next;
    });
  };

  /**
   * Kiem tra toan bo thong tin truoc khi cap nhat.
   */
  const validateForm = () => {
    const nextErrors = validateContact(formData);

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  /**
   * Cap nhat thong tin va quay lai trang xem.
   */
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validateForm()) return;

    navigate("/settings/contact", {
      state: { contactInfo: formData },
    });
  };

  /**
   * Kiem tra truong hien tai truoc khi chuyen xuong bang Enter.
   */
  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== "Enter") {
      createFormKeyDown()(event);
      return;
    }

    const target = event.target;

    if (!(target instanceof HTMLInputElement)) {
      createFormKeyDown()(event);
      return;
    }

    event.preventDefault();

    const fieldName = target.name as keyof ContactInfo;
    const value = formData[fieldName]?.trim() ?? "";
    const field = contactFields.find((item) => item.name === fieldName);

    // Kiem tra truong bat buoc va dinh dang.
    const error = !value
      ? `Vui lòng nhập ${field?.label.toLowerCase() ?? "thông tin"}`
      : validateContactField(fieldName, value);

    // Giu con tro tai truong hien tai neu du lieu khong hop le.
    if (error) {
      setErrors((previous) => ({
        ...previous,
        [fieldName]: error,
      }));

      target.focus();
      return;
    }

    // Chuyen xuong truong tiep theo khi truong hien tai hop le.
    const inputs = Array.from(
      event.currentTarget.querySelectorAll<HTMLInputElement>(
        'input:not([type="hidden"]):not([disabled])'
      )
    );

    const currentIndex = inputs.indexOf(target);

    if (currentIndex >= 0 && currentIndex < inputs.length - 1) {
      inputs[currentIndex + 1].focus();
    }
  };

  /**
   * Huy thay doi va quay lai trang xem.
   */
  const handleCancel = () => {
    navigate("/settings/contact", {
      state: { contactInfo: savedInfo ?? initialContactInfo },
    });
  };

  return (
    <div className={`content ${styles["contact-edit-page"]}`}>
      <h1 className="h1">Liên hệ</h1>

      <section className={styles["contact-edit-card"]}>
        <form
          className={styles["contact-edit-form"]}
          onSubmit={handleSubmit}
          onKeyDown={handleKeyDown}
          noValidate
        >
          <div className={styles["contact-edit-fields"]}>
            {contactFields.map((field) => (
              <Input
                key={field.name}
                id={`contact-edit-${field.name}`}
                name={field.name}
                label={field.label}
                value={formData[field.name]}
                onChange={(value) => handleChange(field.name, value)}
                error={errors[field.name]}
                position="left"
                className={styles["contact-edit-input"]}
              />
            ))}
          </div>

          <div className={styles["contact-edit-actions"]}>
            <Button
              text="Hủy"
              primary={false}
              onClick={handleCancel}
              className={styles["contact-edit-button"]}
            />

            <Button
              text="Cập nhật"
              primary
              type="submit"
              className={styles["contact-edit-button"]}
            />
          </div>
        </form>
      </section>
    </div>
  );
};

export default ContactEdit;
