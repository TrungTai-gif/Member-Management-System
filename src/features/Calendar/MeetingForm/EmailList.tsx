import React from "react";
import styles from "./EmailList.module.css";
import Input from "../../../components/Input/Input";
import Checkbox from "../../../components/Checkbox/Checkbox";
import type { ExtraEmail } from "../../../types/typesMeeting";
import { getExtraEmailError } from "../../../utils/validate/validateCalendar";

type EmailListProps = {
  emails: ExtraEmail[];
  error?: string; // có giá trị = form đã kiểm tra → hiện lỗi ở từng ô sai
  isValid?: (email: string) => boolean; // cách kiểm tra định dạng (mặc định: email lịch)
  onChange: (emails: ExtraEmail[]) => void;
};

/**
 * Vùng "Khác": nhập email ngoài danh sách, có thể thêm nhiều email.
 * Mỗi dòng là lưới cùng cột với bảng người tham dự phía trên:
 * checkbox (cột chọn) | chữ "Khác" | ô nhập email (thẳng cột Email).
 */
const EmailList: React.FC<EmailListProps> = ({
  emails,
  error,
  isValid,
  onChange,
}) => {
  // Cập nhật 1 dòng theo index
  const update = (index: number, patch: Partial<ExtraEmail>) =>
    onChange(emails.map((e, i) => (i === index ? { ...e, ...patch } : e)));

  // Gõ email thì tự tick chọn
  const handleInput = (index: number, value: string) =>
    update(index, { value, checked: value.trim() !== "" });

  return (
    <div className={styles.emails}>
      {emails.map((e, i) => (
        <div key={i} className={styles["emails__row"]}>
          <div className={styles["emails__check"]}>
            <Checkbox
              checked={e.checked}
              onChange={(ev) => update(i, { checked: ev.target.checked })}
            />
          </div>

          {/* Chữ "Khác" chỉ hiện ở dòng đầu */}
          <span className={styles["emails__title"]}>
            {i === 0 ? "Khác" : ""}
          </span>

          <div className={styles["emails__input"]}>
            <Input
              name={`extraEmail${i}`}
              placeholder="Nhập email"
              value={e.value}
              error={error ? getExtraEmailError(e, isValid) : undefined}
              onChange={(value) => handleInput(i, value)}
            />
          </div>
        </div>
      ))}

      <div className={styles["emails__row"]}>
        <button
          type="button"
          className={styles["emails__add"]}
          onClick={() => onChange([...emails, { value: "", checked: false }])}
        >
          <span className={styles["emails__plus"]}>+</span> Thêm email
        </button>
      </div>
    </div>
  );
};

export default EmailList;
