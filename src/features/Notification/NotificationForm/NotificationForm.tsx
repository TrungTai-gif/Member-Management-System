import React, { useEffect, useRef, useState } from "react";
import styles from "./NotificationForm.module.css";
import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import Button from "../../../components/Button/Button";
import RichTextEditor from "../RichTextEditor/RichTextEditor";
import RecipientPicker from "../RecipientPicker/RecipientPicker";
import { toDateKey } from "../../../utils/date";
import { createFormKeyDown } from "../../../utils/handleFormEnter";
import {
  CHANNEL_OPTIONS,
  SEND_MODE_OPTIONS,
} from "../../../data/constantsNotification";
import {
  applySendMode,
  createEmptyNotificationForm,
  validateNotificationForm,
  validateTimePart,
} from "../../../utils/notification";
import type { Attendee, ExtraEmail } from "../../../types/typesMeeting";
import type {
  NotificationChannel,
  NotificationFormMode,
  NotificationFormValues,
  SendMode,
} from "../../../types/typesNotification";

type NotificationFormProps = {
  mode: NotificationFormMode; // create: Thêm thông báo mới, edit: Chỉnh sửa thông báo
  attendees: Attendee[]; // Toàn bộ khách hàng để chọn người nhận
  initialValues?: NotificationFormValues; // Giá trị ban đầu (mode edit)
  onSubmit: (values: NotificationFormValues) => void | Promise<void>;
  onCancel: () => void; // Nút Huỷ
};

// name của <input> -> key lỗi (các trường bắt buộc, kiểm tra khi nhấn Enter)
const ENTER_VALIDATE_KEY: Record<string, string> = {
  title: "title",
  programCode: "programCode",
  sendHour: "sendTime",
  sendMinute: "sendTime",
  sendDate: "sendTime",
};

/** Form dùng chung cho Thêm thông báo mới và Chỉnh sửa thông báo */
const NotificationForm: React.FC<NotificationFormProps> = ({
  mode,
  attendees,
  initialValues,
  onSubmit,
  onCancel,
}) => {
  const isEdit = mode === "edit";

  const [values, setValues] = useState<NotificationFormValues>(
    initialValues ?? createEmptyNotificationForm(),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false); // chặn bấm / Enter nhiều lần

  const isNow = values.sendMode === "now"; // "Ngay lập tức": giờ/ngày chỉ để xem, không sửa
  const dateRef = useRef<HTMLDivElement>(null);

  // Giới hạn các phần thời gian và ngày gửi trực tiếp trên input dùng chung.
  useEffect(() => {
    const form = dateRef.current?.closest("form");
    const dateInput = dateRef.current?.querySelector<HTMLInputElement>("input");
    const hourInput = form?.querySelector<HTMLInputElement>(
      'input[name="sendHour"]',
    );
    const minuteInput = form?.querySelector<HTMLInputElement>(
      'input[name="sendMinute"]',
    );
    if (hourInput) {
      hourInput.min = "0";
      hourInput.max = "23";
    }
    if (minuteInput) {
      minuteInput.min = "0";
      minuteInput.max = "59";
    }
    if (!dateInput) return;
    dateInput.min = toDateKey(new Date());
    dateInput.readOnly = true;
    const openPicker = () => {
      try {
        dateInput.showPicker?.();
      } catch {
        dateInput.focus();
      }
    };
    dateInput.addEventListener("click", openPicker);
    return () => dateInput.removeEventListener("click", openPicker);
  }, [values.sendMode]);

  // Enter trên ô bắt buộc: để trống/không hợp lệ thì hiện lỗi tại ô, giữ focus, không sang ô kế tiếp
  const validateField = (name: string) => {
    const key = ENTER_VALIDATE_KEY[name];
    if (!key) return true;
    let message: string | undefined;
    if (name === "sendHour")
      message = validateTimePart("hour", values.sendHour) || undefined;
    else if (name === "sendMinute")
      message = validateTimePart("minute", values.sendMinute) || undefined;
    else message = validateNotificationForm(values, mode)[key];
    setErrors((prev) => {
      const next = { ...prev };
      if (message) next[key] = message;
      else delete next[key];
      return next;
    });
    return !message;
  };

  const formKeyDown = createFormKeyDown({ validateField });

  // Handler chung cho các ô nhập text (theo tên field)
  const setField = <K extends keyof NotificationFormValues>(
    name: K,
    value: NotificationFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    // Sửa lại ô đang báo lỗi thì xóa lỗi của ô đó
    const key =
      name === "sendHour" || name === "sendMinute" || name === "sendDate"
        ? "sendTime"
        : name;
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (submitting) return;
    const errs = validateNotificationForm(values, mode);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setSubmitting(true);
    try {
      await onSubmit(values);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      onKeyDown={formKeyDown}
      noValidate
    >
      <h1 className="h1">
        {isEdit ? "Chỉnh sửa thông báo" : "Thêm thông báo mới"}
      </h1>

      <div className={styles.fields}>
        {/* Tiêu đề */}
        <div className={styles.row}>
          <label className={styles.label} htmlFor="notification-title">
            Tiêu đề
          </label>
          <div className={styles.control}>
            <Input
              id="notification-title"
              name="title"
              className={styles.full}
              placeholder="Nhập tiêu đề thông báo"
              value={values.title}
              error={errors.title}
              onChange={(v) => setField("title", v)}
            />
          </div>
        </div>

        {/* Chương trình */}
        <div className={styles.row}>
          <label className={styles.label} htmlFor="notification-program">
            Chương trình
          </label>
          <div className={styles.control}>
            <Input
              id="notification-program"
              name="programCode"
              className={styles.full}
              placeholder="Chọn/nhập mã chương trình"
              value={values.programCode}
              error={errors.programCode}
              onChange={(v) => setField("programCode", v)}
            />
          </div>
        </div>

        {/* Hình thức + Thời gian gửi */}
        <div className={styles.sendRow}>
          <Radio
            label="Hình thức"
            name="channel"
            className={styles.radio}
            options={CHANNEL_OPTIONS}
            value={values.channel}
            onChange={(v) => setField("channel", v as NotificationChannel)}
          />

          <div className={styles.sendTime}>
            <Radio
              label="Thời gian gửi"
              name="sendMode"
              className={styles.radio}
              options={SEND_MODE_OPTIONS}
              value={values.sendMode}
              onChange={(v) =>
                setValues((prev) => applySendMode(prev, v as SendMode))
              }
            />

            <div className={styles.timeIndent}>
              <div
                className={`${styles.timeInputs} ${isNow ? styles.timeDisabled : ""}`}
              >
                <div className={styles.timeSmall}>
                  <Input
                    type="number"
                    name="sendHour"
                    className={styles.full}
                    placeholder="Giờ"
                    value={values.sendHour}
                    readOnly={isNow}
                    onChange={(v) => setField("sendHour", v)}
                  />
                </div>
                <span className={styles.colon}>:</span>
                <div className={styles.timeSmall}>
                  <Input
                    type="number"
                    name="sendMinute"
                    className={styles.full}
                    placeholder="Phút"
                    value={values.sendMinute}
                    readOnly={isNow}
                    onChange={(v) => setField("sendMinute", v)}
                  />
                </div>
                <div className={styles.timeDate} ref={dateRef}>
                  <Input
                    type="date"
                    name="sendDate"
                    className={styles.full}
                    value={values.sendDate}
                    readOnly={isNow}
                    onChange={(v) => setField("sendDate", v)}
                  />
                </div>
              </div>
              {errors.sendTime && (
                <span className={styles.error} role="alert">
                  {errors.sendTime}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Nội dung */}
        <div className={styles.row}>
          <label className={styles.label} htmlFor="notification-content">
            Nội dung
          </label>
          <div className={styles.control}>
            <RichTextEditor
              id="notification-content"
              value={values.content}
              error={errors.content}
              onChange={(html) => setField("content", html)}
            />
          </div>
        </div>
      </div>

      {/* Người nhận */}
      <div className={styles.recipients}>
        <h2 className={styles.section}>Người nhận</h2>
        <RecipientPicker
          attendees={attendees}
          selectedIds={values.recipientIds}
          onSelectedChange={(ids) => setField("recipientIds", ids)}
          extraEmails={values.extraEmails}
          onExtraEmailsChange={(emails: ExtraEmail[]) =>
            setField("extraEmails", emails)
          }
          error={errors.recipients}
          extraError={errors.extraEmails}
          compact={values.sendMode === "custom"}
        />
      </div>

      <div className={styles.actions}>
        <Button text="Huỷ" primary={false} onClick={onCancel} />
        <Button
          text={isEdit ? "Lưu" : "Gửi"}
          type="submit"
          disabled={submitting}
        />
      </div>
    </form>
  );
};

export default NotificationForm;
