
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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Cho phep chinh sua va cap nhat thong tin lien he. */
const ContactEdit = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const context = useOutletContext<MainContext>();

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
    context.setActions([]);

    return () => context.setActions([]);
  }, [context.setActions]);

  // Cap nhat gia tri va kiem tra email ngay khi nhap.
  const handleChange = (name: keyof ContactInfo, value: string) => {
    setFormData((previous) => ({ ...previous, [name]: value }));

    setErrors((previous) => {
      const next = { ...previous };

      if (name === "email") {
        const email = value.trim();

        if (email && !EMAIL_REGEX.test(email)) {
          next.email = "Email không hợp lệ";
        } else {
          delete next.email;
        }
      } else {
        delete next[name];
      }

      return next;
    });
  };

  // Kiem tra truong bat buoc va dinh dang email.
  const validateForm = () => {
    const nextErrors: Partial<Record<keyof ContactInfo, string>> = {};

    contactFields.forEach((field) => {
      const value = formData[field.name].trim();

      if (!value) {
        nextErrors[field.name] =
          `Vui lòng nhập ${field.label.toLowerCase()}`;
      }
    });

    const email = formData.email.trim();

    if (email && !EMAIL_REGEX.test(email)) {
      nextErrors.email = "Email không hợp lệ";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  // Cap nhat thong tin va quay lai trang xem.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validateForm()) return;

    navigate("/settings/contact", {
      state: { contactInfo: formData },
    });
  };

  // Kiem tra truong hien tai truoc khi chuyen xuong bang Enter.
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

    // Giu con tro tai truong hien tai neu chua nhap du lieu.
    if (!value) {
      setErrors((previous) => ({
        ...previous,
        [fieldName]: `Vui lòng nhập ${
          field?.label.toLowerCase() ?? "thông tin"
        }`,
      }));

      target.focus();
      return;
    }

    // Kiem tra email nhung khong doi den khi nhan Enter moi hien loi.
    if (fieldName === "email" && !EMAIL_REGEX.test(value)) {
      setErrors((previous) => ({
        ...previous,
        email: "Email không hợp lệ",
      }));

      target.focus();
      return;
    }

    // Chi chuyen xuong truong tiep theo khi truong hien tai hop le.
    const inputs = Array.from(
      event.currentTarget.querySelectorAll<HTMLInputElement>(
        'input:not([type="hidden"]):not([disabled])',
      ),
    );

    const currentIndex = inputs.indexOf(target);

    if (currentIndex >= 0 && currentIndex < inputs.length - 1) {
      inputs[currentIndex + 1].focus();
    }
  };

  // Huy thay doi va quay lai voi thong tin truoc khi chinh sua.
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
