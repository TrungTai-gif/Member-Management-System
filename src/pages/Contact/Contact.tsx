import { useEffect, useState } from "react";
import {
  useNavigate,
  useOutletContext,
  useLocation,
} from "react-router-dom";

import Input from "../../components/Input/Input";
import type { MainContext, PageAction } from "../../layouts/MainScreen/MainScreen";
import { createFormKeyDown } from "../../utils/handleFormEnter";
import { usePermission } from "../../hooks/usePermission";

import styles from "./Contact.module.css";

type ContactInfo = {
  hotline: string;
  website: string;
  fanpage: string;
  email: string;
  address: string;
  coordinates: string;
};

const initialContactInfo: ContactInfo = {
  hotline: "(+84) 283 932 0999",
  website: "www.hca.org.vn",
  fanpage: "HCAVietNam",
  email: "hca@hca.org.vn",
  address:
    "224 Điện Biên Phủ, Phường Võ Thị Sáu, Quận 3, Thành phố Hồ Chí Minh",
  coordinates: "10.782095897064256, 106.68896174907589",
};

const contactFields = [
  { name: "hotline", label: "Tổng đài" },
  { name: "website", label: "Website" },
  { name: "fanpage", label: "Fanpage" },
  { name: "email", label: "Email" },
  { name: "address", label: "Địa chỉ" },
  { name: "coordinates", label: "Kinh độ x vĩ độ" },
] as const;

/** Hien thi thong tin lien he va action chinh sua. */
const Contact = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();

  const [contactData, setContactData] =
    useState<ContactInfo>(() => {
      const savedInfo = location.state?.contactInfo as
        | Partial<ContactInfo>
        | undefined;

      return {
        ...initialContactInfo,
        ...savedInfo,
      };
    });

  // Nhan thong tin tu trang chinh sua va xoa state khoi lich su.
  useEffect(() => {
    const savedInfo = location.state?.contactInfo as
      | Partial<ContactInfo>
      | undefined;

    if (!savedInfo) return;

    setContactData({
      ...initialContactInfo,
      ...savedInfo,
    });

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