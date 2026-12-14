import React, { useCallback, useMemo, useState } from "react";
import styles from "./NotificationForm.module.css";
import inputStyles from "../../../components/Input/Input.module.css";
import Input from "../../../components/Input/Input";
import Radio from "../../../components/Radio/Radio";
import Button from "../../../components/Button/Button";
import MobileFormStepper from "../../../components/MobileForm/MobileFormStepper";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { useMobileStepForm } from "../../../hooks/useMobileStepForm";
import { useUnsavedCancel, toFormSnapshot } from "../../../hooks/useUnsavedCancel";
import RichTextEditor from "../RichTextEditor/RichTextEditor";
import { mergeNotificationRecipients } from "../../../utils/notificationRecipients";
import RecipientPicker from "../RecipientPicker/RecipientPicker";
import { isValidNotificationEmail } from "../../../utils/validate/validateNotification";
import { createFormKeyDown } from "../../../utils/handleFormEnter";
import { toast } from "../../../utils/toast";
import { getErrorMessage } from "../../../utils/errorMessage";
import {
  channelOptions,
  sendModeOptions,
} from "../../../constants/notification";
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
  serverPagination?: boolean;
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
  serverPagination = false,
  initialValues,
  onSubmit,
  onCancel,
}) => {
  const isEdit = mode === "edit";
  // Giữ hồ sơ người nhận khi chuyển sang trang khác.
  const [loadedRecipients, setLoadedRecipients] = useState<Attendee[]>([]);
  const knownRecipients = useMemo(
    () => mergeNotificationRecipients(attendees, loadedRecipients),
    [attendees, loadedRecipients],
  );
  // Giữ hồ sơ các trang đã tải để kiểm tra email và xem người đã chọn ngoài trang hiện tại.
  const handleRecipientsLoaded = useCallback((items: Attendee[]) => {
    setLoadedRecipients((previous) =>
      mergeNotificationRecipients(previous, items),
    );
  }, []);

  const [values, setValues] = useState<NotificationFormValues>(
    initialValues ?? createEmptyNotificationForm(),
  );
  const [initialSnapshot] = useState(() =>
    toFormSnapshot(initialValues ?? createEmptyNotificationForm()),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false); // chặn bấm / Enter nhiều lần
  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty: toFormSnapshot(values) !== initialSnapshot,
    onConfirmCancel: onCancel,
  });

  const isNow = values.sendMode === "now"; // "Ngay lập tức": giờ/ngày chỉ để xem, không sửa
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
        : name === "recipientIds"
          ? "recipients"
          : name;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      if (name === "extraEmails" && next.recipients) {
        delete next.recipients;
      }
      return next;
    });
  };

  const isMobile = useIsMobile();

  const steps = useMemo(
    () => [
      { key: "content", shortLabel: "Nội dung", label: "1. Thông tin & Nội dung" },
      { key: "recipients", shortLabel: "Người nhận", label: "2. Danh sách người nhận" },
    ],
    [],
  );

  const getStepForField = useCallback((field: string) => {
    if (field === "recipients" || field === "extraEmails") return 1;
    return 0;
  }, []);

  const validateAll = useCallback(() => {
    const errs = validateNotificationForm(values, mode);
    if (
      values.channel === "email" &&
      values.recipientIds.some((id) => {
        const attendee = knownRecipients.find((item) => item.id === id);
        return !attendee || !isValidNotificationEmail(attendee.email);
      })
    ) {
      errs.recipients = "Người nhận được chọn phải có địa chỉ email hợp lệ.";
    }
    return errs;
  }, [knownRecipients, mode, values]);

  const validateStep = useCallback(
    (stepIndex: number) => {
      const errs = validateAll();
      const stepErrors: Record<string, string> = {};
      Object.entries(errs).forEach(([key, msg]) => {
        if (msg && getStepForField(key) === stepIndex) {
          stepErrors[key] = msg;
        }
      });
      setErrors((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((key) => {
          if (getStepForField(key) === stepIndex) delete next[key];
        });
        return { ...next, ...stepErrors };
      });
      return Object.keys(stepErrors).length === 0;
    },
    [getStepForField, validateAll],
  );

  const stepper = useMobileStepForm({
    mode: isEdit ? "edit" : "create",
    steps,
    errors,
    getStepForField,
    validateStep,
  });

  const showStep = (stepIndex: number) =>
    !isMobile || stepper.activeStep === stepIndex;

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isMobile && !isEdit && !stepper.isLastStep) {
      stepper.goNext();
      return;
    }
    if (submitting) return;
    const errs = validateAll();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      if (isMobile) stepper.focusFirstErrorStep(errs);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (reason) {
      const message = getErrorMessage(
        reason,
        isEdit
          ? "Không thể cập nhật thông báo. Vui lòng thử lại!"
          : "Không thể tạo thông báo. Vui lòng thử lại!",
      );
      setErrors((previous) => ({
        ...previous,
        submit: message,
      }));
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      className={`${styles.form} mobile-form-surface`}
      onSubmit={handleSubmit}
      onKeyDown={formKeyDown}
      noValidate
    >
      <h1 className="h1">
        {isEdit ? "Chỉnh sửa thông báo" : "Thêm thông báo mới"}
      </h1>

      {isMobile && (
        <MobileFormStepper
          steps={stepper.enrichedSteps}
          activeStep={stepper.activeStep}
          maxReachedStep={stepper.maxReachedStep}
          mode={isEdit ? "free" : "linear"}
          onStepChange={stepper.selectStep}
        />
      )}

      {showStep(0) && (
      <div className={styles.fields}>
        {/* Tiêu đề */}
        <div className={styles.row}>
          <label className={styles.label} htmlFor="notification-title">
            Tiêu đề
            <span className={inputStyles["input-required"]} aria-hidden="true">
              {" "}
              *
            </span>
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
            <span className={inputStyles["input-required"]} aria-hidden="true">
              {" "}
              *
            </span>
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
            options={channelOptions}
            value={values.channel}
            onChange={(v) => setField("channel", v as NotificationChannel)}
          />

          <div className={styles.sendTime}>
            <Radio
              label="Thời gian gửi"
              name="sendMode"
              className={styles.radio}
              options={sendModeOptions}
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
                    max="23"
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
                    max="59"
                    onChange={(v) => setField("sendMinute", v)}
                  />
                </div>
                <div className={styles.timeDate}>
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
          <span id="notification-content-label" className={styles.label}>
            Nội dung
            <span className={inputStyles["input-required"]} aria-hidden="true">
              {" "}
              *
            </span>
          </span>
          <div className={styles.control}>
            <RichTextEditor
              id="notification-content"
              aria-labelledby="notification-content-label"
              value={values.content}
              error={errors.content}
              onChange={(html) => setField("content", html)}
            />
          </div>
        </div>
      </div>
      )}

      {/* Người nhận */}
      {showStep(1) && (
      <div className={styles.recipients}>
        <div className={styles["recipients-header"]}>
          <h2 className={styles.section}>Người nhận</h2>
          <span
            className={`${styles["selected-count"]} ${values.recipientIds.length ? styles["selected-count-active"] : ""}`}
            aria-live="polite"
          >
            {`Đã chọn ${values.recipientIds.length}`}
          </span>
        </div>
        <RecipientPicker
          attendees={knownRecipients}
          serverPagination={serverPagination}
          onRecipientsLoaded={handleRecipientsLoaded}
          selectedIds={values.recipientIds}
          onSelectedChange={(ids) => setField("recipientIds", ids)}
          extraEmails={values.extraEmails}
          onExtraEmailsChange={(emails: ExtraEmail[]) =>
            setField("extraEmails", emails)
          }
          error={errors.recipients}
          extraError={errors.extraEmails}
        />
      </div>
      )}

      {errors.submit && (
        <p className={styles.error} role="alert">
          {errors.submit}
        </p>
      )}
      <div className={`${styles.actions} mobile-sticky-pill`}>
        {isMobile && !isEdit ? (
          <>
            <Button
              text={stepper.isFirstStep ? "Huỷ" : "← Quay lại"}
              primary={false}
              disabled={submitting}
              onClick={() =>
                stepper.isFirstStep ? requestCancel() : stepper.goPrev()
              }
            />
            {stepper.isLastStep ? (
              <Button
                key="mobile-step-submit"
                text="Gửi"
                type="submit"
                loading={submitting}
              />
            ) : (
              <Button
                key="mobile-step-next"
                text="Tiếp theo →"
                type="button"
                onClick={() => stepper.goNext()}
              />
            )}
          </>
        ) : (
          <>
            <Button
              text="Huỷ"
              primary={false}
              disabled={submitting}
              onClick={requestCancel}
            />
            <Button
              text={isEdit ? "Lưu" : "Gửi"}
              type="submit"
              loading={submitting}
            />
          </>
        )}
      </div>
      {cancelModal}
    </form>
  );
};

export default NotificationForm;
