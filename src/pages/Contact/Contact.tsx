import { useEffect } from "react";
import { useOutletContext } from "react-router-dom";

import Input from "../../components/Input/Input";
import type {
  MainContext,
  PageAction,
} from "../../layouts/MainScreen/MainScreen";
import { createFormKeyDown } from "../../utils/handleFormEnter";
import { usePermission } from "../../hooks/usePermission";
import { toast } from "../../utils/toast";

import styles from "./Contact.module.css";

const DEFAULT_CONTACT_INFO = {
  hotline: "(+84) 283 932 0999",
  website: "www.hca.org.vn",
  fanpage: "https://www.facebook.com/HCAVietNam",
  email: "hca@hca.org.vn",
  address:
    "224 Điện Biên Phủ, Phường Võ Thị Sáu, Quận 3, Thành phố Hồ Chí Minh",
  coordinates: "10.782095897064256, 106.68896174907589",
} as const;

const contactFields = [
  { name: "hotline", label: "Tổng đài" },
  { name: "website", label: "Website" },
  { name: "fanpage", label: "Fanpage" },
  { name: "email", label: "Email" },
  { name: "address", label: "Địa chỉ" },
  { name: "coordinates", label: "Vĩ độ, kinh độ" },
] as const;

/** Hiển thị thông tin liên hệ mặc định ở FE và nút chỉnh sửa (đang phát triển). */
const Contact = () => {
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();

  // Hiển thị action chỉnh sửa trên thanh bên phải; thông báo tính năng đang phát triển.
  useEffect(() => {
    const actions: PageAction[] = [];
    if (hasPermission("22.2")) {
      actions.push({
        type: "edit",
        text: "Chỉnh sửa",
        onClick: () => toast.info("Tính năng đang phát triển"),
      });
    }
    setActions(actions);

    return () => setActions([]);
  }, [setActions, hasPermission]);

  // Ngăn form chỉ đọc gửi dữ liệu khi nhấn Enter.
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <div className={`content ${styles["contact-page"]} mobile-form-surface mobile-view-cards`}>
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
                  value={DEFAULT_CONTACT_INFO[field.name]}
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
