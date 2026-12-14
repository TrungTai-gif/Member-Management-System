import React from "react";
import styles from "./EmailList.module.css";
import inputStyles from "../../../components/Input/Input.module.css";
import Input from "../../../components/Input/Input";
import Checkbox from "../../../components/Checkbox/Checkbox";
import type { ExtraEmail } from "../../../types/typesMeeting";
import { getExtraEmailError } from "../../../utils/validate/validateCalendar";

type EmailListProps = {
  emails: ExtraEmail[];
  lockedCount?: number; // số email ngoài cũ đã mời trước đó (khóa không cho bỏ chọn hoặc xóa/sửa)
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
  lockedCount = 0,
  error,
  isValid,
  onChange,
}) => {
  const isRowLocked = (index: number) => index < lockedCount;

  // Cập nhật 1 dòng theo index (bỏ qua nếu dòng đã khóa)
  const update = (index: number, patch: Partial<ExtraEmail>) => {
    if (isRowLocked(index)) return;
    onChange(emails.map((e, i) => (i === index ? { ...e, ...patch } : e)));
  };

  // Gõ email thì tự tick chọn
  const handleInput = (index: number, value: string) =>
    update(index, { value, checked: value.trim() !== "" });

  const removeRow = (index: number) => {
    if (isRowLocked(index)) return;
    const next = emails.filter((_, i) => i !== index);
    onChange(next.length > 0 ? next : [{ value: "", checked: false }]);
  };

  return (
    <div className={styles.emails}>
      {emails.map((e, i) => {
        const locked = isRowLocked(i);
        const canRemove = !locked && emails.length > Math.max(lockedCount + 1, 2);
        return (
          <div key={i} className={styles["emails__row"]}>
            <div className={styles["emails__check"]}>
              <Checkbox
                checked={e.checked}
                disabled={locked}
                onChange={(ev) => update(i, { checked: ev.target.checked })}
              />
            </div>

            {/* Chữ "Khác" chỉ hiện ở dòng đầu */}
            <span className={styles["emails__title"]}>
              {i === 0 ? "Khác" : ""}
            </span>

            <div className={styles["emails__input"]}>
              {locked ? (
                <input
                  type="text"
                  name={`extraEmail${i}`}
                  placeholder="Nhập email"
                  value={e.value}
                  readOnly
                  aria-readonly="true"
                  className={`${inputStyles["input-element"]} ${inputStyles["input-readonly"]} ${inputStyles["input-filled"]}`}
                  onChange={() => undefined}
                />
              ) : (
                <Input
                  name={`extraEmail${i}`}
                  placeholder="Nhập email"
                  value={e.value}
                  error={error ? getExtraEmailError(e, isValid) : undefined}
                  onChange={(value) => handleInput(i, value)}
                />
              )}
            </div>

            {canRemove && (
              <button
                type="button"
                className={styles["emails__remove"]}
                aria-label={`Xóa email ngoài ${e.value || i + 1}`}
                onClick={() => removeRow(i)}
              >
                ×
              </button>
            )}
          </div>
        );
      })}

      <div className={styles["emails__row"]}>
        <button
          type="button"
          className={styles["emails__add"]}
          onClick={() => onChange([...emails, { value: "", checked: true }])}
        >
          <span className={styles["emails__plus"]}>+</span> Thêm email
        </button>
      </div>
    </div>
  );
};

export default EmailList;
