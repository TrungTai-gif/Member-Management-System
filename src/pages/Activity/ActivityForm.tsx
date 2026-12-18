import { useEffect, useId, useMemo, useRef, useState } from "react";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import MobileFormHero from "../../components/MobileForm/MobileFormHero";
import MobileFormStepper from "../../components/MobileForm/MobileFormStepper";
import Select from "../../components/Select/Select";
import type { StatusType } from "../../components/Status/Status";
import Pagination from "../../components/Pagination/Pagination";
import Table, { type TableColumn } from "../../components/Table/Table";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useMobileStepForm } from "../../hooks/useMobileStepForm";
import { useUnsavedCancel, toFormSnapshot } from "../../hooks/useUnsavedCancel";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";
import { downloadEventFile } from "../../services/apiActivity";
import { getErrorMessage } from "../../utils/errorMessage";
import { toast } from "../../utils/toast";
import { createFormKeyDown } from "../../utils/handleFormEnter";
import type {
  ActivityErrors,
  ActivityGuest,
  ActivityMode,
  ActivityValues,
  Audience,
} from "../../types/typesActivity";
import {
  audienceOptions,
  audienceValues,
  createGuest,
  formatDateTime,
  getStatus,
  pageItems,
  pageNumber,
  statusLabels,
  validateActivity,
  validateTimes,
} from "./helpers";
import inputStyles from "../../components/Input/Input.module.css";
import styles from "./Activity.module.css";

type GuestTableProps = {
  guests: ActivityGuest[];
  errors: ActivityErrors;
  readOnly: boolean;
  lockedGuestIds?: Set<string>;
  disabled?: boolean;
  showPagination?: boolean;
  addLabel: string;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onChange: (id: string, field: "name" | "email", value: string) => void;
};

const pageSize = 6;

// Bảng người ngoài hệ thống dùng chung cho thêm, xem và cập nhật hoạt động.
const GuestTable = ({
  guests,
  errors,
  readOnly,
  lockedGuestIds,
  disabled = false,
  showPagination = false,
  addLabel,
  onAdd,
  onRemove,
  onChange,
}: GuestTableProps) => {
  const [page, setPage] = useState(1);
  const currentPage = pageNumber(guests.length, page, pageSize);

  // Table dựng cả bảng và card; mỗi phiên bản cần ID riêng để nhãn trỏ đúng ô nhập.
  const renderField = (
    guest: ActivityGuest,
    field: "name" | "email",
    mobile = false,
  ) => {
    const inputId = `${guest.id}-${field}-${mobile ? "mobile" : "table"}`;
    const labelId = `${inputId}-label`;
    const label = field === "name" ? "Họ và tên" : "Email";
    const emailLocked =
      field === "email" && Boolean(lockedGuestIds?.has(guest.id));
    return (
      <div className={styles["guest-field"]}>
        <label
          id={labelId}
          htmlFor={inputId}
          className={mobile ? inputStyles["input-label"] : styles["sr-only"]}
        >
          {label}
          {!mobile &&
            ` người tham dự ${guests.findIndex((item) => item.id === guest.id) + 1}`}
        </label>
        <Input
          id={inputId}
          aria-labelledby={labelId}
          name={`guests.${guest.id}.${field}`}
          type={field === "email" ? "email" : "text"}
          placeholder={field === "name" ? "Nhập họ và tên" : "Nhập email"}
          value={guest[field]}
          onChange={(value) => onChange(guest.id, field, value)}
          required={!emailLocked}
          readOnly={emailLocked}
          error={errors[`guests.${guest.id}.${field}`]}
        />
      </div>
    );
  };

  // Giữ cùng thao tác xóa cho dòng desktop và card mobile; ẩn nút xóa với khách mời đã lưu trước đó.
  const renderRemove = (guest: ActivityGuest) => {
    if (lockedGuestIds?.has(guest.id)) return null;
    return (
      <button
        type="button"
        className={styles["delete-guest"]}
        disabled={disabled}
        onClick={() => onRemove(guest.id)}
        aria-label={`Xóa người tham dự ${guest.name || guests.indexOf(guest) + 1}`}
      >
        <img src={deleteIcon} alt="" />
      </button>
    );
  };

  const columns: TableColumn<ActivityGuest>[] = [
    {
      key: "stt",
      title: "STT",
      width: "max(56px, calc(80px * var(--s)))",
      align: "center",
      render: (_value, _guest, index) =>
        readOnly ? (
          (currentPage - 1) * pageSize + index + 1
        ) : (
          <div className={styles["guest-cell"]}>
            {(currentPage - 1) * pageSize + index + 1}
          </div>
        ),
    },
    {
      key: "name",
      title: "Họ và tên",
      dataIndex: "name",
      width: "40%",
      render: readOnly
        ? undefined
        : (_value, guest) => renderField(guest, "name"),
    },
    {
      key: "email",
      title: "Email",
      dataIndex: "email",
      render: readOnly
        ? undefined
        : (_value, guest) => renderField(guest, "email"),
    },
  ];
  if (!readOnly)
    columns.push({
      key: "actions",
      title: "Hành động",
      width: "max(112px, calc(144px * var(--s)))",
      align: "center",
      render: (_value, guest) => (
        <div className={styles["guest-cell"]}>{renderRemove(guest)}</div>
      ),
    });

  return (
    <section
      className={styles["guest-section"]}
      aria-labelledby="activity-guests-title"
    >
      <div className={styles["guest-heading"]}>
        <h2 id="activity-guests-title">Người ngoài hệ thống</h2>
        {!readOnly && (
          <Button
            text={`+ ${addLabel}`}
            primary={false}
            disabled={disabled}
            className={styles["wide-button"]}
            onClick={() => {
              onAdd();
              setPage(Math.ceil((guests.length + 1) / pageSize));
            }}
          />
        )}
      </div>
      <div className={styles["table-scroll"]}>
        <Table
          columns={columns}
          data={pageItems(guests, currentPage, pageSize)}
          rowKey="id"
          className={`${styles["guest-table"]} ${!readOnly ? styles["editable-guests"] : ""}`}
          renderMobileCard={
            readOnly
              ? undefined
              : (guest, index) => (
                  <div className={styles["guest-card"]}>
                    <div className={styles["guest-card-heading"]}>
                      <span>
                        Người tham dự {(currentPage - 1) * pageSize + index + 1}
                      </span>
                      {renderRemove(guest)}
                    </div>
                    {renderField(guest, "name", true)}
                    {renderField(guest, "email", true)}
                  </div>
                )
          }
        />
      </div>
      {(showPagination || guests.length > pageSize) && (
        <Pagination
          total={guests.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onChange={setPage}
          className={styles["guest-pagination"]}
        />
      )}
    </section>
  );
};

type FormProps = {
  mode: ActivityMode;
  activityId?: string;
  initialValues: ActivityValues;
  onSave: (values: ActivityValues) => Promise<string | undefined>;
  onClose: () => void;
  onParticipants?: () => void;
};

const titles = {
  create: "Thêm hoạt động",
  view: "Chi tiết hoạt động",
  edit: "Cập nhật hoạt động",
};

// Form duy nhất cho thêm, xem và cập nhật, dùng các control chung của dự án.
const ActivityForm = ({
  mode,
  activityId,
  initialValues,
  onSave,
  onClose,
  onParticipants,
}: FormProps) => {
  const readOnly = mode === "view";
  const isEdit = mode === "edit";
  const fieldId = useId();
  const lockedAudiences = useMemo(
    () => (isEdit ? initialValues.audience : []),
    [isEdit, initialValues.audience],
  );
  const lockedAudienceSet = useMemo(
    () => new Set<Audience>(lockedAudiences),
    [lockedAudiences],
  );
  const lockedGuestIds = useMemo(
    () => new Set(isEdit ? initialValues.guests.map((guest) => guest.id) : []),
    [isEdit, initialValues.guests],
  );
  const selectAudienceOptions = useMemo(
    () =>
      audienceOptions.map((option) => ({
        ...option,
        disabled:
          option.value === "all"
            ? isEdit && lockedAudienceSet.size === audienceValues.length
            : lockedAudienceSet.has(option.value as Audience),
      })),
    [isEdit, lockedAudienceSet],
  );
  const fileInput = useRef<HTMLInputElement>(null);
  const savePending = useRef(false);
  const [saving, setSaving] = useState(false);
  const [downloadingFile, setDownloadingFile] = useState(false);
  const [values, setValues] = useState<ActivityValues>(() => ({
    ...initialValues,
    guests: initialValues.guests.map((guest) => ({ ...guest })),
  }));
  const [initialSnapshot] = useState(() => toFormSnapshot(initialValues));
  const [errors, setErrors] = useState<ActivityErrors>({});
  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty: !readOnly && toFormSnapshot(values) !== initialSnapshot,
    onConfirmCancel: onClose,
  });
  const [fileHref, setFileHref] = useState("");
  const selectedFile = values.attachment?.file;
  const allSelected = values.audience.length === audienceValues.length;
  const isMobile = useIsMobile();
  const isMobileView = isMobile && readOnly;
  const activityStatus = getStatus(values);
  const heroStatusType: StatusType =
    activityStatus === "ongoing"
      ? "success"
      : activityStatus === "ended"
        ? "error"
        : "warning";
  const selectedAudienceLabels = allSelected
    ? ["Tất cả"]
    : audienceOptions
        .filter((option) => values.audience.includes(option.value as Audience))
        .map((option) => option.label);

  const steps = useMemo(
    () => [
      { key: "info", shortLabel: "Thông tin", label: "1. Thông tin hoạt động" },
      {
        key: "participants",
        shortLabel: "Tham dự",
        label: "2. Đối tượng & Khách mời",
      },
    ],
    [],
  );

  const getStepForField = (field: string) => {
    if (field === "audience" || field.startsWith("guests.")) return 1;
    return 0;
  };

  const stepper = useMobileStepForm({
    mode,
    steps,
    errors,
    getStepForField,
    validateStep: (stepIndex) => {
      const nextErrors = validateActivity(values, mode === "create");
      const stepErrors: ActivityErrors = {};
      Object.entries(nextErrors).forEach(([key, msg]) => {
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
  });

  const showMobileStepper = isMobile && !readOnly;
  const showStep = (stepIndex: number) =>
    !showMobileStepper || stepper.activeStep === stepIndex;

  // Chọn tất cả hoặc thêm nhóm mới; ở chế độ sửa luôn giữ lại các nhóm đã lưu trước đó.
  const changeAudience = (next: string | string[]) => {
    if (!Array.isArray(next)) return;
    const toggledAll = next.includes("all") !== allSelected;
    const picked = toggledAll
      ? next.includes("all")
        ? [...audienceValues]
        : []
      : next.filter((value): value is Audience =>
          audienceValues.includes(value as Audience),
        );
    const audience =
      lockedAudiences.length > 0
        ? audienceValues.filter(
            (value) => lockedAudienceSet.has(value) || picked.includes(value),
          )
        : picked;
    changeValues({ ...values, audience });
  };

  // Chỉ tạo liên kết cho file thực được chọn; thu hồi URL khi thay file hoặc rời form.
  useEffect(() => {
    if (!selectedFile || typeof URL.createObjectURL !== "function") {
      setFileHref("");
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setFileHref(url);
    return () => {
      if (typeof URL.revokeObjectURL === "function") {
        URL.revokeObjectURL(url);
      }
    };
  }, [selectedFile]);

  const canDownloadServerFile = Boolean(
    !fileHref && activityId && values.attachment?.name,
  );

  const handleDownloadServerFile = async () => {
    if (!activityId || !values.attachment?.name || downloadingFile) return;
    setDownloadingFile(true);
    try {
      await downloadEventFile(activityId, values.attachment.name);
    } catch (error) {
      toast.error(getErrorMessage(error, "Tải tệp đính kèm thất bại"));
    } finally {
      setDownloadingFile(false);
    }
  };

  // Báo lỗi định dạng của ô vừa nhập; ô trống chỉ báo bắt buộc khi submit.
  const changeValues = (
    next: ActivityValues,
    changes: Record<string, string> = {},
    checkTimes = false,
  ) => {
    if (readOnly) return;
    setValues(next);
    setErrors((current) => {
      const checked = validateActivity(next, mode === "create");
      const remaining: ActivityErrors = {};
      Object.keys(current).forEach((key) => {
        if (checked[key]) remaining[key] = checked[key];
      });
      Object.entries(changes).forEach(([key, value]) => {
        if (value.trim() && checked[key]) remaining[key] = checked[key];
        else delete remaining[key];
      });
      if (checkTimes)
        Object.assign(remaining, validateTimes(next, mode === "create"));
      return remaining;
    });
  };

  // Kiểm tra dữ liệu trước khi chuyển cho page thêm hoặc cập nhật cùng nguồn mock.
  const handleSave = async () => {
    if (readOnly || savePending.current) return;
    if (showMobileStepper && mode === "create" && !stepper.isLastStep) {
      stepper.goNext();
      return;
    }
    const nextErrors = validateActivity(values, mode === "create");
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      if (isMobile) stepper.focusFirstErrorStep(nextErrors);
      return;
    }
    savePending.current = true;
    setSaving(true);
    try {
      const error = await onSave({
        ...values,
        name: values.name.trim(),
        guests: values.guests.map((guest) => ({
          ...guest,
          name: guest.name.trim(),
          email: guest.email.trim(),
        })),
      });
      if (error) setErrors({ submit: error });
    } finally {
      savePending.current = false;
      setSaving(false);
    }
  };

  // Chưa báo required khi Enter chuyển ô trống; giữ focus khi có lỗi định dạng.
  const validateField = (name: string, input: HTMLInputElement) => {
    const error = input.value.trim()
      ? validateActivity(values, mode === "create")[name]
      : undefined;
    setErrors((current) => {
      const next = { ...current };
      if (error) next[name] = error;
      else delete next[name];
      return next;
    });
    return !error;
  };

  // Ghép nhãn riêng theo bố cục Figma với Input chung, không chỉnh CSS của Input.
  const renderText = (
    key: "name" | "startsAt" | "endsAt" | "location" | "content",
    label: string,
    placeholder: string,
  ) => {
    const dateField = key === "startsAt" || key === "endsAt";
    const required = key === "name" || key === "location" || dateField;
    return (
      <div className={styles.field} key={key}>
        {readOnly ? (
          <span
            id={`${fieldId}-${key}-label`}
            className={styles["field-label"]}
          >
            {label}
            {required && (
              <span className={inputStyles["input-required"]}> *</span>
            )}
          </span>
        ) : (
          <label
            id={`${fieldId}-${key}-label`}
            htmlFor={`${fieldId}-${key}`}
            className={styles["field-label"]}
          >
            {label}
            {required && (
              <span className={inputStyles["input-required"]}> *</span>
            )}
          </label>
        )}
        <div
          className={
            dateField && !readOnly
              ? `${styles["date-control"]} ${!values[key] ? styles["date-empty"] : ""}`
              : undefined
          }
        >
          <Input
            id={`${fieldId}-${key}`}
            aria-labelledby={`${fieldId}-${key}-label`}
            name={key}
            value={
              readOnly && dateField ? formatDateTime(values[key]) : values[key]
            }
            type={!readOnly && dateField ? "datetime-local" : "text"}
            onChange={(value) =>
              changeValues(
                { ...values, [key]: value },
                { [key]: value },
                dateField,
              )
            }
            placeholder={placeholder}
            required={required}
            readOnly={readOnly}
            error={errors[key]}
          />
          {dateField && !readOnly && !values[key] && (
            <span className={styles["date-placeholder"]} aria-hidden="true">
              {placeholder}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <form
      className={[
        "content",
        styles.card,
        "mobile-form-surface",
        readOnly ? "mobile-view-cards" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      noValidate
      onKeyDown={createFormKeyDown({ validateField })}
      onSubmit={(event) => {
        event.preventDefault();
        handleSave();
      }}
    >
      <h1 className="h1">{titles[mode]}</h1>

      {isMobileView && (
        <MobileFormHero
          name={values.name}
          status={{
            type: heroStatusType,
            text: statusLabels[activityStatus],
          }}
        />
      )}

      {showMobileStepper && (
        <MobileFormStepper
          steps={stepper.enrichedSteps}
          activeStep={stepper.activeStep}
          maxReachedStep={stepper.maxReachedStep}
          mode={mode === "create" ? "linear" : "free"}
          onStepChange={stepper.selectStep}
        />
      )}

      {isMobileView ? (
        <>
          <h2 className={styles["mobile-section-title"]}>
            1. Thông tin hoạt động
          </h2>
          <div className={styles["form-panel"]}>
            <div className={styles["mobile-kv-row"]}>
              <span className={styles["mobile-kv-label"]}>
                Thời gian bắt đầu
              </span>
              <span className={styles["mobile-kv-value"]}>
                {formatDateTime(values.startsAt) || "-"}
              </span>
            </div>
            <div className={styles["mobile-kv-row"]}>
              <span className={styles["mobile-kv-label"]}>
                Thời gian kết thúc
              </span>
              <span className={styles["mobile-kv-value"]}>
                {formatDateTime(values.endsAt) || "-"}
              </span>
            </div>
            <div className={styles["mobile-kv-row"]}>
              <span className={styles["mobile-kv-label"]}>Địa điểm</span>
              <span className={styles["mobile-kv-value"]}>
                {values.location || "-"}
              </span>
            </div>
            <div className={styles["mobile-kv-row"]}>
              <span className={styles["mobile-kv-label"]}>
                Nội dung hoạt động
              </span>
              <span className={styles["mobile-kv-value"]}>
                {values.content || "-"}
              </span>
            </div>
            <div className={styles["mobile-kv-row"]}>
              <span className={styles["mobile-kv-label"]}>File đính kèm</span>
              {fileHref ? (
                <a
                  id={`${fieldId}-file`}
                  href={fileHref}
                  download={values.attachment?.name}
                  className={styles["file-link"]}
                >
                  {values.attachment?.name}
                </a>
              ) : canDownloadServerFile ? (
                <button
                  id={`${fieldId}-file`}
                  type="button"
                  disabled={downloadingFile}
                  onClick={handleDownloadServerFile}
                  className={`${styles["file-link"]} ${styles["file-link-btn"]}`}
                >
                  {values.attachment?.name}
                </button>
              ) : (
                <span
                  id={`${fieldId}-file`}
                  className={styles["mobile-kv-muted"]}
                  title={values.attachment ? "Tệp chưa khả dụng" : undefined}
                >
                  {values.attachment?.name || "Không có tệp đính kèm"}
                </span>
              )}
            </div>
            <div className={styles["mobile-kv-row"]}>
              <span className={styles["mobile-kv-label"]}>
                Đối tượng được tham gia
              </span>
              <span className={styles["mobile-kv-value"]}>
                {selectedAudienceLabels.join(", ") || "-"}
              </span>
            </div>
          </div>

          <h2 className={styles["mobile-section-title"]}>
            2. Người ngoài hệ thống
          </h2>
          <div className={styles["mobile-guest-card"]}>
            {values.guests.length > 0 ? (
              values.guests.map((guest) => (
                <div key={guest.id} className={styles["mobile-guest-row"]}>
                  <span className={styles["mobile-guest-name"]}>
                    {guest.name || "-"}
                  </span>
                  <span className={styles["mobile-guest-email"]}>
                    {guest.email || "-"}
                  </span>
                </div>
              ))
            ) : (
              <span className={styles["mobile-guest-empty"]}>
                Không có người ngoài hệ thống
              </span>
            )}
          </div>
        </>
      ) : (
        <>
          <div className={styles["form-columns"]}>
            {showStep(0) && (
              <div className={styles["form-panel"]}>
                {renderText("name", "Tên hoạt động", "Nhập tên hoạt động")}
                {renderText(
                  "startsAt",
                  "Thời gian bắt đầu",
                  "Chọn ngày giờ bắt đầu",
                )}
                {renderText(
                  "endsAt",
                  "Thời gian kết thúc",
                  "Chọn ngày giờ kết thúc",
                )}
                {renderText("location", "Địa điểm", "Nhập địa điểm")}
                {renderText("content", "Nội dung hoạt động", "Nhập nội dung")}
                <div className={styles.field}>
                  {readOnly ? (
                    <span className={styles["field-label"]}>File đính kèm</span>
                  ) : (
                    <label
                      htmlFor={`${fieldId}-file`}
                      className={styles["field-label"]}
                    >
                      File đính kèm
                    </label>
                  )}
                  <div className={inputStyles["input-control"]}>
                    {readOnly ? (
                      fileHref ? (
                        <a
                          id={`${fieldId}-file`}
                          href={fileHref}
                          download={values.attachment?.name}
                          className={styles["file-readonly"]}
                        >
                          {values.attachment?.name}
                        </a>
                      ) : canDownloadServerFile ? (
                        <button
                          id={`${fieldId}-file`}
                          type="button"
                          disabled={downloadingFile}
                          onClick={handleDownloadServerFile}
                          className={`${styles["file-readonly"]} ${styles["file-server-link"]}`}
                        >
                          {values.attachment?.name}
                        </button>
                      ) : (
                        <span
                          id={`${fieldId}-file`}
                          className={`${styles["file-readonly"]} ${styles["file-unavailable"]}`}
                          title={
                            values.attachment ? "Tệp chưa khả dụng" : undefined
                          }
                        >
                          {values.attachment?.name || "Không có tệp đính kèm"}
                        </span>
                      )
                    ) : (
                      <>
                        <div className={styles["file-picker-row"]}>
                          <button
                            id={`${fieldId}-file`}
                            type="button"
                            disabled={saving}
                            className={`${styles["file-picker"]} ${!values.attachment ? styles["file-placeholder"] : ""} ${values.attachment ? styles["file-has-clear"] : ""}`}
                            onClick={() => fileInput.current?.click()}
                          >
                            {values.attachment?.name || "Tải lên"}
                          </button>
                          {values.attachment && (
                            <button
                              type="button"
                              className={styles["file-clear"]}
                              disabled={saving}
                              aria-label="Xóa tệp đính kèm"
                              onClick={() => {
                                changeValues({ ...values, attachment: null });
                                if (fileInput.current)
                                  fileInput.current.value = "";
                              }}
                            >
                              ×
                            </button>
                          )}
                        </div>
                        <input
                          ref={fileInput}
                          id={`${fieldId}-file-input`}
                          name="attachment"
                          type="file"
                          aria-label="Chọn tệp đính kèm"
                          hidden
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file)
                              changeValues({
                                ...values,
                                attachment: { name: file.name, file },
                              });
                            event.target.value = "";
                          }}
                        />
                        {fileHref ? (
                          <a
                            href={fileHref}
                            download={values.attachment?.name}
                            className={styles["file-download"]}
                          >
                            Tải tệp đính kèm
                          </a>
                        ) : canDownloadServerFile ? (
                          <button
                            type="button"
                            disabled={downloadingFile}
                            onClick={handleDownloadServerFile}
                            className={`${styles["file-download"]} ${styles["file-download-btn"]}`}
                          >
                            Tải tệp đính kèm
                          </button>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
            {showStep(1) && (
              <div className={styles["form-panel"]}>
                <div
                  className={styles.field}
                  role="group"
                  aria-labelledby={`${fieldId}-audience-label`}
                  aria-describedby={
                    errors.audience ? `${fieldId}-audience-error` : undefined
                  }
                >
                  {readOnly ? (
                    <span
                      id={`${fieldId}-audience-label`}
                      className={styles["field-label"]}
                    >
                      Đối tượng được tham gia
                    </span>
                  ) : (
                    <label
                      id={`${fieldId}-audience-label`}
                      htmlFor={`${fieldId}-audience`}
                      className={styles["field-label"]}
                    >
                      Đối tượng được tham gia
                      <span className={inputStyles["input-required"]}> *</span>
                    </label>
                  )}
                  <div className={styles["field-control"]}>
                    {readOnly ? (
                      <Input
                        id={`${fieldId}-audience`}
                        aria-labelledby={`${fieldId}-audience-label`}
                        name="audience"
                        value={
                          allSelected
                            ? "Tất cả"
                            : audienceOptions
                                .filter((option) =>
                                  values.audience.includes(
                                    option.value as Audience,
                                  ),
                                )
                                .map((option) => option.label)
                                .join(", ")
                        }
                        onChange={() => undefined}
                        readOnly
                      />
                    ) : (
                      <Select
                        id={`${fieldId}-audience`}
                        name="audience"
                        options={selectAudienceOptions}
                        multiple
                        value={
                          allSelected
                            ? ["all", ...values.audience]
                            : values.audience
                        }
                        onChange={changeAudience}
                        placeholder="Chọn đối tượng"
                        required
                      />
                    )}
                    {errors.audience && (
                      <span
                        id={`${fieldId}-audience-error`}
                        className={inputStyles["input-error-message"]}
                        role="alert"
                      >
                        {errors.audience}
                      </span>
                    )}
                  </div>
                </div>
                {readOnly && onParticipants && (
                  <Button
                    text="Danh sách Khách hàng"
                    className={styles["participants-button"]}
                    onClick={onParticipants}
                  />
                )}
              </div>
            )}
          </div>
          {showStep(1) && (
            <GuestTable
              guests={values.guests}
              errors={errors}
              readOnly={readOnly}
              lockedGuestIds={lockedGuestIds}
              disabled={saving}
              showPagination={mode === "edit"}
              addLabel={
                mode === "create" ? "Thêm người nhận" : "Thêm người tham dự"
              }
              onAdd={() =>
                changeValues({
                  ...values,
                  guests: [...values.guests, createGuest()],
                })
              }
              onRemove={(id) => {
                if (lockedGuestIds.has(id)) return;
                changeValues({
                  ...values,
                  guests: values.guests.filter((guest) => guest.id !== id),
                });
              }}
              onChange={(id, field, value) => {
                if (field === "email" && lockedGuestIds.has(id)) return;
                changeValues(
                  {
                    ...values,
                    guests: values.guests.map((guest) =>
                      guest.id === id ? { ...guest, [field]: value } : guest,
                    ),
                  },
                  { [`guests.${id}.${field}`]: value },
                );
              }}
            />
          )}
        </>
      )}
      {errors.submit && (
        <p className={styles["submit-error"]} role="alert">
          {errors.submit}
        </p>
      )}
      <div
        className={`${styles.footer} ${styles["form-footer"]} mobile-sticky-pill`}
      >
        {showMobileStepper && mode === "create" ? (
          <>
            <Button
              text={stepper.isFirstStep ? "Hủy" : "← Quay lại"}
              primary={false}
              disabled={saving}
              onClick={() =>
                stepper.isFirstStep ? requestCancel() : stepper.goPrev()
              }
            />
            {stepper.isLastStep ? (
              <Button
                key="mobile-step-submit"
                text="Thêm"
                type="submit"
                loading={saving}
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
              text={readOnly ? "Đóng" : "Hủy"}
              primary={false}
              disabled={!readOnly && saving}
              onClick={readOnly ? onClose : requestCancel}
            />
            {isMobileView && onParticipants && (
              <Button text="Danh sách KH" onClick={onParticipants} />
            )}
            {!readOnly && (
              <Button
                text={mode === "create" ? "Thêm" : "Cập nhật"}
                type="submit"
                loading={saving}
                className={
                  mode === "edit" ? styles["update-button"] : undefined
                }
              />
            )}
          </>
        )}
      </div>
      {cancelModal}
    </form>
  );
};

export default ActivityForm;
