import React, { useCallback, useMemo, useRef, useState } from "react";
import styles from "./MeetingForm.module.css";
import Input from "../../../components/Input/Input";
import Button from "../../../components/Button/Button";
import MobileFormStepper from "../../../components/MobileForm/MobileFormStepper";
import AttendeeTable from "../AttendeeTable/AttendeeTable";
import Pagination from "../../../components/Pagination/Pagination";
import AttendeeFilter from "./AttendeeFilter";
import EmailList from "./EmailList";
import TimeField from "./TimeField";
import { createFormKeyDown } from "../../../utils/handleFormEnter";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { useMobileStepForm } from "../../../hooks/useMobileStepForm";
import { useUnsavedCancel, toFormSnapshot } from "../../../hooks/useUnsavedCancel";
import { usePermission } from "../../../hooks/usePermission";
import useTableParams from "../../../hooks/useTableParams";
import { useAttendeeSearch } from "../../../hooks/useAttendeeSearch";
import { useAttendeeFilterOptions } from "../../../hooks/useAttendeeFilterOptions";
import { useSelectAllAcrossPages } from "../../../hooks/useSelectAllAcrossPages";
import { getListMember } from "../../../services/apiMeeting";
import type { NotificationRecipientQuery } from "../../../services/apiNotificationRecipient";
import { getErrorMessage } from "../../../utils/errorMessage";
import { mapMemberToAttendee } from "../../../utils/mapper/mapperMeeting";
import { notificationRecipientQuery, mapRecipientLabels } from "../../../utils/notificationRecipients";
import { toast } from "../../../utils/toast";
import {
  emptyFilters,
  eventKindText,
  filterFields,
} from "../../../constants/meeting";
import {
  createEmptyForm,
  validateMeetingTimePart,
  validateMeetingForm,
} from "../../../utils/meeting";
import type {
  EventType,
  ExtraEmail,
  FormMode,
  MeetingFormValues,
} from "../../../types/typesMeeting";

// name của <input> -> key lỗi trong validateMeetingForm (chỉ các trường cần kiểm tra khi nhấn Enter)
const ENTER_VALIDATE_KEY: Record<string, string> = {
  host: "host",
  title: "title",
  location: "location",
  startHour: "startHour",
  startMinute: "startMinute",
  startDate: "startDate", // kiểm tra khi rời ô cuối của nhóm thời gian bắt đầu
  endHour: "endHour",
  endMinute: "endMinute",
  endDate: "endDate",
};

const ATTENDEE_PAGE_SIZE = 6; // số người tham dự mỗi trang

type MeetingFormProps = {
  mode: FormMode; // create: Thêm mới, edit: Chỉnh sửa
  kind?: EventType; // meeting (mặc định) | event: đổi tiêu đề và nhãn
  initialValues?: MeetingFormValues; // Giá trị ban đầu (mode edit)
  onSubmit: (values: MeetingFormValues) => void | Promise<void>;
  onCancel: () => void; // Nút Huỷ
  onCancelMeeting?: () => void; // Nút "Hủy lịch" (chỉ mode edit) - page nên mở ConfirmModal type="danger"
};

/** Form dùng chung cho Thêm lịch họp và Chỉnh sửa lịch họp */
const MeetingForm: React.FC<MeetingFormProps> = ({
  mode,
  kind = "meeting",
  initialValues,
  onSubmit,
  onCancel,
  onCancelMeeting,
}) => {
  const { hasPermission } = usePermission();
  const isEdit = mode === "edit";
  const text = eventKindText[kind];

  const [values, setValues] = useState<MeetingFormValues>(
    initialValues ?? createEmptyForm(),
  );
  const [lockedAttendeeIds] = useState<Set<string>>(() =>
    isEdit ? new Set(initialValues?.attendeeIds ?? []) : new Set(),
  );
  const [lockedExtraCount] = useState<number>(() => {
    if (!isEdit || !initialValues) return 0;
    return initialValues.extraEmails.filter(
      (email) => email.checked && email.value.trim() !== "",
    ).length;
  });
  const [initialSnapshot] = useState(() =>
    toFormSnapshot(initialValues ?? createEmptyForm()),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty: toFormSnapshot(values) !== initialSnapshot,
    onConfirmCancel: onCancel,
  });
  // Từ khóa, bộ lọc và trang hiện tại (đồng bộ với URL; đổi lọc / từ khóa tự về trang 1)
  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    flushSearch,
    filters,
    setFilter,
    setMultipleFilters,
  } = useTableParams({ defaultFilters: emptyFilters });
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const [submitting, setSubmitting] = useState(false); // chặn bấm / Enter nhiều lần

  // gọi API Search theo lọc, từ khóa, trang; vượt trang cuối thì lùi về trang cuối
  const {
    items: pageItems,
    total: totalAttendees,
    loading: attendeesLoading,
  } = useAttendeeSearch({
    filters,
    search,
    page,
    pageSize: ATTENDEE_PAGE_SIZE,
    onPageOutOfRange: setPage,
  });
  const startIndex = (page - 1) * ATTENDEE_PAGE_SIZE;

  // option dùng chung cho Filter và để tra tên cho các cột mã trong bảng
  const { options: filterOptions } = useAttendeeFilterOptions();
  const tableItems = useMemo(
    () =>
      pageItems.map((attendee) => {
        const row = { ...attendee };
        for (const { key } of filterFields) {
          // danh mục API chưa tải xong thì dùng danh mục mặc định
          const catalog = filterOptions[key].filter((o) => o.value !== "");
          row[key] = mapRecipientLabels(
            attendee[key],
            key,
            catalog.length > 0 ? catalog : undefined,
          );
        }
        return row;
      }),
    [pageItems, filterOptions],
  );

  // Enter trên Input: kiểm tra trường, hiện lỗi tại trường; trả về false nếu không hợp lệ
  const validateField = (name: string) => {
    const isTimePart = name.endsWith("Hour") || name.endsWith("Minute");

    if (isTimePart) {
      const value = values[name as keyof MeetingFormValues] as string;
      const part = name.endsWith("Hour") ? "hour" : "minute";
      const message = !value
        ? `Vui lòng nhập ${part === "hour" ? "giờ" : "phút"}`
        : validateMeetingTimePart(part, value);

      setErrors((prev) => {
        const next = { ...prev };
        if (message) next[name] = message;
        else delete next[name];
        return next;
      });
      return !message;
    }

    if (name === "startDate" || name === "endDate") {
      const hasIncompleteEnd =
        name === "endDate" &&
        (values.endDate === "" ||
          values.endHour === "" ||
          values.endMinute === "");
      const message = hasIncompleteEnd
        ? "Vui lòng nhập đầy đủ thời gian kết thúc"
        : validateMeetingForm(values, mode, kind)[name];

      setErrors((prev) => {
        const next = { ...prev };
        if (message) next[name] = message;
        else delete next[name];
        return next;
      });
      return !message;
    }

    const key = ENTER_VALIDATE_KEY[name];
    if (!key) return true;
    const message = validateMeetingForm(values, mode, kind)[key];
    setErrors((prev) => {
      const next = { ...prev };
      if (message) next[key] = message;
      else delete next[key];
      return next;
    });
    return !message;
  };

  // Enter ở ô ngay trước "Nội dung" -> (hợp lệ) focus vào textarea
  const focusContentOnEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    e.stopPropagation(); // không cho form xử lý Enter lần nữa
    if (!validateField(e.currentTarget.name)) return; // lỗi: giữ focus tại ô
    contentRef.current?.focus();
  };

  const formKeyDown = createFormKeyDown({ validateField });

  // Enter: ô ngày kết thúc nhảy thẳng xuống ô email đầu tiên (bỏ qua ô tìm kiếm),
  // các phím/ô còn lại do createFormKeyDown xử lý
  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    const t = e.target;
    if (
      e.key === "Enter" &&
      !e.defaultPrevented &&
      !e.nativeEvent.isComposing &&
      t instanceof HTMLInputElement &&
      t.name === "endDate"
    ) {
      e.preventDefault();
      if (validateField("endDate")) {
        e.currentTarget
          .querySelector<HTMLInputElement>('input[name="extraEmail0"]')
          ?.focus();
      }
      return;
    }
    formKeyDown(e);
  };

  // Handler chung cho mọi Input/textarea (theo name field)
  const handleChange = (name: string, value: string) => {
    const next = {
      ...values,
      [name as keyof MeetingFormValues]: value,
    };
    const error =
      name.endsWith("Hour") || name.endsWith("Minute")
        ? validateMeetingTimePart(
            name.endsWith("Hour") ? "hour" : "minute",
            value,
          )
        : undefined;

    setValues(next);
    setErrors((current) => {
      const updated = { ...current };
      if (error) updated[name] = error;
      else delete updated[name];

      if (name === "startDate" && value === "") {
        updated.startDate = "Vui lòng nhập ngày bắt đầu";
      } else if (name === "startDate" && value !== "") {
        delete updated.startDate;
      }
      if (name === "endDate" && value === "") {
        if (next.endHour !== "" || next.endMinute !== "") {
          updated.endDate = "Vui lòng nhập ngày kết thúc";
        } else {
          delete updated.endDate;
        }
      } else if (name === "endDate" && value !== "") {
        delete updated.endDate;
      }
      return updated;
    });
  };

  // Enter ở ô tìm kiếm: áp dụng từ khóa ngay, không nhảy ô / không gửi form
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    e.stopPropagation();
    flushSearch();
  };

  // Chọn / bỏ chọn 1 người tham dự (khóa các thành viên đã mời khi đang sửa)
  const toggleAttendee = (id: string) => {
    if (lockedAttendeeIds.has(id)) return;
    setValues((prev) => ({
      ...prev,
      attendeeIds: prev.attendeeIds.includes(id)
        ? prev.attendeeIds.filter((x) => x !== id)
        : [...prev.attendeeIds, id],
    }));
  };

  // Chọn / bỏ chọn tất cả các trang (theo bộ lọc & từ khóa hiện tại)
  const attendeeQuery = useMemo(
    () =>
      notificationRecipientQuery(filters, search, page, ATTENDEE_PAGE_SIZE),
    [filters, search, page],
  );
  const fetchAttendeePage = useCallback(
    async (q: NotificationRecipientQuery, signal?: AbortSignal) => {
      const list = await getListMember({ ...q, signal });
      return list.map(mapMemberToAttendee);
    },
    [],
  );
  const handleSelectedAttendeesChange = useCallback(
    (ids: string[]) => {
      setValues((prev) => ({
        ...prev,
        attendeeIds:
          lockedAttendeeIds.size > 0
            ? Array.from(new Set([...Array.from(lockedAttendeeIds), ...ids]))
            : ids,
      }));
    },
    [lockedAttendeeIds],
  );
  const handleSelectAllError = useCallback((err: unknown) => {
    toast.error(
      getErrorMessage(
        err,
        "Không thể tải toàn bộ danh sách người tham dự. Vui lòng thử lại!",
      ),
    );
  }, []);
  const {
    allChecked: allAttendeesChecked,
    someChecked: someAttendeesChecked,
    selectingAll: selectingAllAttendees,
    toggleAllPages: toggleAllAttendeePages,
  } = useSelectAllAcrossPages({
    query: attendeeQuery,
    totalCount: totalAttendees,
    pageItems,
    selectedIds: values.attendeeIds,
    onSelectedChange: handleSelectedAttendeesChange,
    fetchPage: fetchAttendeePage,
    onError: handleSelectAllError,
  });

  const setEmails = (extraEmails: ExtraEmail[]) =>
    setValues((prev) => ({ ...prev, extraEmails }));

  const isMobile = useIsMobile();

  const steps = useMemo(
    () => [
      { key: "info", shortLabel: "Thông tin", label: "1. Thông tin lịch" },
      {
        key: "attendees",
        shortLabel: "Người tham dự",
        label: "2. Người tham dự",
      },
    ],
    [],
  );

  const getStepForField = (field: string) => {
    if (field === "extraEmails" || field === "attendeeIds") return 1;
    return 0;
  };

  const validateStep = (stepIndex: number) => {
    const errs = validateMeetingForm(values, mode, kind);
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
  };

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
    const errs = validateMeetingForm(values, mode, kind);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      if (isMobile) stepper.focusFirstErrorStep(errs);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(values);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      className={`${styles.form} mobile-form-surface`}
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      noValidate
    >
      <h1 className={styles["form__title"]}>
        {isEdit ? text.editTitle : text.createTitle}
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
        <div className={styles["form__grid"]}>
          {/* Cột trái */}
          <div className={styles["form__col"]}>
            <Input
              label={text.host}
              name="host"
              required
              placeholder={text.host}
              value={values.host}
              error={errors.host}
              onChange={(v) => handleChange("host", v)}
            />
            <Input
              label="Tiêu đề"
              name="title"
              required
              placeholder="Nhập tiêu đề"
              value={values.title}
              error={errors.title}
              onChange={(v) => handleChange("title", v)}
              onKeyDown={isEdit ? focusContentOnEnter : undefined}
            />
            {/* Nội dung: textarea (chưa có component chung) */}
            <div className={styles.field}>
              <label
                className={styles["field__label"]}
                htmlFor="meeting-content"
              >
                {text.content}
              </label>
              <textarea
                ref={contentRef}
                id="meeting-content"
                name="content"
                className={styles["field__textarea"]}
                placeholder={`Nhập ${text.content.toLowerCase()}`}
                value={values.content}
                onChange={(e) => handleChange("content", e.target.value)}
              />
            </div>
          </div>

          {/* Cột phải */}
          <div className={styles["form__col"]}>
            <Input
              label="Địa điểm"
              name="location"
              required
              placeholder="Nhập địa điểm"
              value={values.location}
              error={errors.location}
              onChange={(v) => handleChange("location", v)}
            />
            <TimeField
              label="Thời gian bắt đầu"
              prefix="start"
              required
              hour={values.startHour}
              minute={values.startMinute}
              date={values.startDate}
              hourError={errors.startHour}
              minuteError={errors.startMinute}
              error={errors.startDate}
              onChange={handleChange}
            />
            <TimeField
              label="Thời gian kết thúc"
              prefix="end"
              required
              hour={values.endHour}
              minute={values.endMinute}
              date={values.endDate}
              hourError={errors.endHour}
              minuteError={errors.endMinute}
              error={errors.endDate}
              onChange={handleChange}
            />
            {isEdit && hasPermission("11.2") && (
              <div className={styles["form__cancel-meeting"]}>
                <Button
                  text="Hủy lịch"
                  disabled={submitting}
                  onClick={onCancelMeeting}
                  className={styles["form__danger"]}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {showStep(1) && (
      <div className={styles["form__attendees"]}>
        <div className={styles["form__attendees-header"]}>
          <h2 className={styles["form__section"]}>Người tham dự</h2>
          <span
            className={`${styles["selected-count"]} ${values.attendeeIds.length ? styles["selected-count-active"] : ""}`}
            aria-live="polite"
          >
            {`Đã chọn ${values.attendeeIds.length}`}
          </span>
        </div>
        <AttendeeFilter
          options={filterOptions}
          filters={filters}
          keyword={searchInput}
          onFilterChange={setFilter}
          onClearFilters={() => setMultipleFilters(emptyFilters)}
          onKeywordChange={setSearchInput}
          onKeywordKeyDown={handleSearchKeyDown}
        />
        <AttendeeTable
          mode="select"
          attendees={tableItems}
          loading={attendeesLoading}
          startIndex={startIndex}
          pagination={
            <Pagination
              total={totalAttendees}
              currentPage={page}
              pageSize={ATTENDEE_PAGE_SIZE}
              onChange={setPage}
            />
          }
          selectedIds={values.attendeeIds}
          lockedIds={lockedAttendeeIds}
          allSelected={allAttendeesChecked}
          someSelected={someAttendeesChecked}
          selectAllDisabled={selectingAllAttendees || !totalAttendees}
          onToggle={toggleAttendee}
          onToggleAll={(checked) => {
            void toggleAllAttendeePages(checked);
          }}
          extra={
            <EmailList
              emails={values.extraEmails}
              lockedCount={lockedExtraCount}
              error={errors.extraEmails}
              onChange={setEmails}
            />
          }
        />
      </div>
      )}

      <div className={`${styles["form__actions"]} mobile-sticky-pill`}>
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
                text="Thêm"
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
              text={isEdit ? "Cập nhật" : "Thêm"}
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

export default MeetingForm;
