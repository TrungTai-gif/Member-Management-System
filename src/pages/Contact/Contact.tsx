import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useLocation } from "react-router-dom";

import Input from "../../components/Input/Input";
import type {
  MainContext,
  PageAction,
} from "../../layouts/MainScreen/MainScreen";
import {
  getContactInfo,
  type SystemContactInfo,
} from "../../services/apiContact";
import { isAbortError } from "../../services/apiHelper";
import { createFormKeyDown } from "../../utils/handleFormEnter";
import { usePermission } from "../../hooks/usePermission";
import { toast } from "../../utils/toast";

import styles from "./Contact.module.css";

const EMPTY_CONTACT_INFO: SystemContactInfo = {
  hotline: "",
  website: "",
  fanpage: "",
  email: "",
  address: "",
  coordinates: "",
};

const contactFields = [
  { name: "hotline", label: "Tổng đài" },
  { name: "website", label: "Website" },
  { name: "fanpage", label: "Fanpage" },
  { name: "email", label: "Email" },
  { name: "address", label: "Địa chỉ" },
  { name: "coordinates", label: "Vĩ độ, kinh độ" },
] as const;

/** Hien thi thong tin lien he va action chinh sua. */
const Contact = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();

  const [contactData, setContactData] = useState<SystemContactInfo>(() => {
    const savedInfo = location.state?.contactInfo as
      | Partial<SystemContactInfo>
      | undefined;

    return {
      ...EMPTY_CONTACT_INFO,
      ...savedInfo,
    };
  });

  // Tai thong tin lien he tu API khi mo trang.
  useEffect(() => {
    const controller = new AbortController();
    getContactInfo(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setContactData(data);
      })
      .catch((error) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        console.error("Không thể tải thông tin liên hệ:", error);
        toast.error("Không thể tải thông tin liên hệ.");
      });

    return () => controller.abort();
  }, []);

  // Nhan thong tin tu trang chinh sua va xoa state khoi lich su.
  useEffect(() => {
    const savedInfo = location.state?.contactInfo as
      | Partial<SystemContactInfo>
      | undefined;

    if (!savedInfo) return;

    setContactData((previous) => ({
      ...previous,
      ...savedInfo,
    }));

    navigate(location.pathname, {
      replace: true,
      state: null,
    });
  }, [location.key, location.pathname, location.state, navigate]);

  // Hien thi action chinh sua tren thanh ben phai.
  useEffect(() => {
    const actions: PageAction[] = [];
    if (hasPermission("22.2")) {
      actions.push({
        type: "edit",
        text: "Chỉnh sửa",
        onClick: () =>
          navigate("/settings/contact/edit", {
            state: { contactInfo: contactData },
          }),
      });
    }
    setActions(actions);

    return () => setActions([]);
  }, [setActions, navigate, contactData, hasPermission]);

  // Ngan form chi doc gui du lieu khi nhan Enter.
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <div className={`content ${styles["contact-page"]}`}>
      <h1 className="h1">Liên hệ</h1>

      <section className={styles["contact-card"]}>
        <form
          className={styles["contact-form"]}
          onSubmit={handleSubmit}
          onKeyDown={createFormKeyDown()}
        >
          <div className={styles["contact-grid"]}>
            {contactFields.map((field) => (
              <div className={styles["contact-row"]} key={field.name}>
                <Input
                  id={`contact-${field.name}`}
                  name={field.name}
                  label={field.label}
                  value={contactData[field.name]}
                  onChange={() => undefined}
                  readOnly
                  position="left"
                  className={styles["contact-input"]}
                />
              </div>
            ))}
          </div>
        </form>
      </section>
    </div>
  );
};

export default Contact;
