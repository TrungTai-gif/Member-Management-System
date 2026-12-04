import { useEffect, useState } from "react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import type { FormEvent, KeyboardEvent } from "react";

import Input from "../../components/Input/Input";
import Button from "../../components/Button/Button";
import type { MainContext } from "../../layouts/MainScreen/MainScreen";
import {
  getContactInfo,
  updateContactInfo,
  type SystemContactInfo,
} from "../../services/apiContact";
import { isAbortError } from "../../services/apiHelper";
import { createFormKeyDown } from "../../utils/handleFormEnter";
import { toast } from "../../utils/toast";
import {
  validateContact,
  validateContactField,
} from "../../utils/validate/validateContact";

import styles from "./ContactEdit.module.css";

export type ContactInfo = SystemContactInfo;

const EMPTY_CONTACT_INFO: SystemContactInfo = {
  hotline: "",
  website: "",
  fanpage: "",
  email: "",
  address: "",
  coordinates: "",
};

const contactFields = [
  { name: "hotline", label: "Tổng đài", type: "tel" as const },
  { name: "website", label: "Website" },
  { name: "fanpage", label: "Fanpage" },
  { name: "email", label: "Email" },
  { name: "address", label: "Địa chỉ" },
  { name: "coordinates", label: "Vĩ độ, kinh độ" },
] as const;

/** Cho phep chinh sua va cap nhat thong tin lien he. */
const ContactEdit = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setActions } = useOutletContext<MainContext>();

  const savedInfo = location.state?.contactInfo as
    | Partial<SystemContactInfo>
    | undefined;

  const hasSavedInfo = Boolean(
    savedInfo &&
      Object.values(savedInfo).some(
        (value) => typeof value === "string" && value.trim(),
      ),
  );

  const [initialLoaded, setInitialLoaded] = useState<SystemContactInfo>(() => ({
    ...EMPTY_CONTACT_INFO,
    ...savedInfo,
  }));

  const [formData, setFormData] = useState<SystemContactInfo>(() => ({
    ...EMPTY_CONTACT_INFO,
    ...savedInfo,
  }));

  const [loading, setLoading] = useState(!hasSavedInfo);
  const [submitting, setSubmitting] = useState(false);

  const [errors, setErrors] = useState<
    Partial<Record<keyof SystemContactInfo, string>>
  >({});

  // Tai thong tin lien he tu API neu mo truc tiep URL chinh sua hoac du lieu state con rong.
  useEffect(() => {
    if (hasSavedInfo) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    getContactInfo(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setInitialLoaded(data);
        setFormData(data);
      })
      .catch((error) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        console.error("Không thể tải thông tin liên hệ:", error);
        toast.error("Không thể tải thông tin liên hệ.");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [hasSavedInfo]);

  // An action ben phai khi dang chinh sua.
  useEffect(() => {
    setActions([]);

    return () => setActions([]);
  }, [setActions]);

  /**
   * Cap nhat gia tri va validate truong thong tin lien he.
   */
  const handleChange = (name: keyof SystemContactInfo, value: string) => {
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => {
      const next = { ...previous };

      if (!value.trim()) {
        delete next[name];
      } else {
        const error = validateContactField(name, value);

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
   * Cap nhat thong tin qua API va quay lai trang xem.
   */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting || !validateForm()) return;

    setSubmitting(true);
    try {
      const trimmedPayload: SystemContactInfo = {
        hotline: formData.hotline.trim(),
        website: formData.website.trim(),
        fanpage: formData.fanpage.trim(),
        email: formData.email.trim(),
        address: formData.address.trim(),
        coordinates: formData.coordinates.trim(),
      };
      const updated = await updateContactInfo(trimmedPayload);
      navigate("/settings/contact", {
        state: { contactInfo: updated },
      });
    } catch (error) {
      console.error("Lỗi cập nhật thông tin liên hệ:", error);
    } finally {
      setSubmitting(false);
    }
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
      ? fieldName === "coordinates"
        ? undefined
        : `Vui lòng nhập ${field?.label.toLowerCase() ?? "thông tin"}`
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
        'input:not([type="hidden"]):not([disabled])',
      ),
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
      state: { contactInfo: initialLoaded },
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
                type={"type" in field ? field.type : "text"}
                label={field.label}
                value={formData[field.name]}
                readOnly={loading || submitting}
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
              disabled={submitting}
              onClick={handleCancel}
              className={styles["contact-edit-button"]}
            />

            <Button
              text="Cập nhật"
              primary
              type="submit"
              loading={submitting}
              disabled={loading}
              className={styles["contact-edit-button"]}
            />
          </div>
        </form>
      </section>
    </div>
  );
};

export default ContactEdit;
