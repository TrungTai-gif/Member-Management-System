import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Button from "../../components/Button/Button";
import MemberSelect from "./MemberSelect";
import MobileFormHero from "../../components/MobileForm/MobileFormHero";
import { formatDate } from "../../utils/date";
import calendarIcon from "../../assets/icons/Calendar.svg";
import Input from "../../components/Input/Input";
import inputStyles from "../../components/Input/Input.module.css";
import ToastContainer from "../../components/ToastContainer/ToastContainer";
import { useBottomSheetDrag } from "../../hooks/useBottomSheetDrag";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useUnsavedCancel, toFormSnapshot } from "../../hooks/useUnsavedCancel";
import type {
  SponsorCustomer,
  SponsorDisplayRecord,
  SponsorFormValues,
  SponsorProfileResponse,
} from "../../types/typesDonation";
import { getProfile } from "../../services/apiAuth";
import { downloadSponsor } from "../../services/apiSponsor";
import { getErrorMessage } from "../../utils/errorMessage";
import { mapSponsorForm } from "../../utils/mapper/mapperSponsor";
import {
  SPONSOR_FILE_ACCEPT,
  validateSponsorFiles,
  validateSponsorForm,
} from "../../utils/validate/validateSponsor";
import type { Errors } from "../../utils/validate/validateCommon";
import { toast } from "../../utils/toast";
import styles from "./SponsorModal.module.css";

type SponsorModalProps = {
  open: boolean;
  record?: SponsorDisplayRecord;
  memberCode?: string;
  customers: SponsorCustomer[];
  onCustomerSelect?: (customer: SponsorCustomer) => void;
  onClose: () => void;
  onSubmit: (input: FormData) => Promise<void>;
};

// Tạo liên kết tải xuống và thu hồi URL khi danh sách tệp thay đổi.
export const SponsorAttachmentLinks = ({
  files,
  boxed = false,
  className = "",
}: {
  files?: File[];
  boxed?: boolean;
  className?: string;
}) => {
  const [links, setLinks] = useState<{ file: File; url: string }[]>([]);
  useEffect(() => {
    const next = (files ?? []).map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setLinks(next);
    return () => next.forEach(({ url }) => URL.revokeObjectURL(url));
  }, [files]);
  return (
    <span
      className={
        styles.attachmentLinks + (boxed ? " " + styles.boxedLinks : "")
      }
    >
      {links.map(({ file, url }, index) => (
        <a
          key={url + "-" + index}
          className={className || styles.attachmentLink}
          href={url}
          download={file.name}
          title={file.name}
        >
          {file.name}
        </a>
      ))}
    </span>
  );
};

type SponsorFormProps = Omit<SponsorModalProps, "open" | "record"> & {
  pending: boolean;
  onPendingChange: (pending: boolean) => void;
};

const initialValues: SponsorFormValues = {
  loginCode: "",
  sponsorDate: "",
  sponsorContent: "",
  product: "",
  unit: "",
  quantity: "",
  unitPrice: "",
  attachments: [],
};

// Nhận diện tệp theo tên, kích thước và thời gian chỉnh sửa.
const fileKey = (file: File) =>
  JSON.stringify([file.name, file.size, file.lastModified]);

// Nhập và kiểm tra thông tin tài trợ trước khi lưu.
const SponsorForm = ({
  memberCode,
  customers,
  onCustomerSelect,
  pending,
  onPendingChange,
  onClose,
  onSubmit,
}: SponsorFormProps) => {
  const id = useId();
  const dateRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<SponsorFormValues>(() => ({
    ...initialValues,
    loginCode: memberCode ?? "",
  }));
  const [initialSnapshot] = useState(() =>
    toFormSnapshot({ ...initialValues, loginCode: memberCode ?? "" }),
  );
  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty: toFormSnapshot(values) !== initialSnapshot,
    onConfirmCancel: onClose,
    portal: false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const submitting = useRef(false);
  const formActive = useRef(false);
  const [selectedCustomer, setSelectedCustomer] = useState<SponsorCustomer | undefined>(
    () => customers.find((customer) => customer.code === (memberCode ?? "")),
  );
  const unitPrice = Number(values.unitPrice);
  const quantity = Number(values.quantity);
  const amount = unitPrice * quantity;
  const amountText =
    unitPrice > 0 && quantity > 0 && Number.isFinite(amount)
      ? amount.toLocaleString("vi-VN")
      : "Tự động";

  useEffect(() => {
    formActive.current = true;
    return () => {
      formActive.current = false;
    };
  }, []);

  useEffect(() => {
    const customer = customers.find((item) => item.code === values.loginCode);
    if (customer) setSelectedCustomer(customer);
  }, [customers, values.loginCode]);

  // Cập nhật một trường và kiểm tra lại lỗi đang hiển thị của trường đó.
  const handleChange = <K extends keyof SponsorFormValues>(
    key: K,
    value: SponsorFormValues[K],
  ) => {
    if (submitting.current) return;
    const nextValues = { ...values, [key]: value };
    setValues(nextValues);
    setErrors((previous) => {
      if (!previous[key]) return previous;
      const nextErrors = { ...previous };
      const message = validateSponsorForm(nextValues)[key];
      if (message) nextErrors[key] = message;
      else delete nextErrors[key];
      return nextErrors;
    });
  };

  // Gộp tệp mới vào danh sách và bỏ các tệp trùng.
  const handleFiles = (files: File[]) => {
    if (submitting.current) return;
    const fileError = validateSponsorFiles(files);
    if (fileError) {
      setErrors((previous) => ({ ...previous, attachments: fileError }));
      return;
    }
    handleChange(
      "attachments",
      Array.from(
        new Map(
          [...values.attachments, ...files].map((file) => [
            fileKey(file),
            file,
          ]),
        ).values(),
      ),
    );
  };

  // Bỏ tệp tại vị trí được chọn.
  const handleRemoveFile = (index: number) => {
    handleChange(
      "attachments",
      values.attachments.filter((_, fileIndex) => fileIndex !== index),
    );
  };

  // Mở lịch gốc, giữ thao tác chạm trực tiếp cho trình duyệt mobile.
  const openCalendar = () => {
    if (pending) return;
    try {
      dateRef.current?.showPicker?.();
    } catch {
      dateRef.current?.focus();
    }
  };

  // Xác minh mã thành viên rồi gửi thông tin tài trợ.
  const handleSubmit = async () => {
    if (submitting.current) return;
    const nextErrors = validateSponsorForm(values);
    if (!selectedCustomer)
      nextErrors.loginCode = "Vui lòng chọn người tài trợ.";
    else if (selectedCustomer.name.trim().length > 150)
      nextErrors.loginCode = "Tên người tài trợ tối đa 150 ký tự.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    submitting.current = true;
    onPendingChange(true);
    try {
      const profile: SponsorProfileResponse = await getProfile(
        values.loginCode,
      );
      if (!formActive.current) return;
      const memberCode = profile.memberCode?.trim();
      if (!memberCode) throw new Error("Không xác định được mã thành viên.");
      if (memberCode.length > 5)
        throw new Error("Mã thành viên tối đa 5 ký tự.");
      const payload = mapSponsorForm(
        values,
        memberCode,
        selectedCustomer?.name ?? "",
      );
      await onSubmit(payload);
    } catch (submitError) {
      // getProfile đã thông báo lỗi phản hồi; tránh hiện thêm cùng một lỗi ở form.
      if (
        submitError instanceof Error &&
        submitError.message === "Không thể lấy thông tin profile"
      )
        return;
      if (formActive.current) {
        toast.error(
          getErrorMessage(
            submitError,
            "Không thể thêm tài trợ. Vui lòng thử lại!",
          ),
        );
      }
    } finally {
      submitting.current = false;
      onPendingChange(false);
    }
  };

  return (
    <div className={styles.body}>
      <div className={styles.fields}>
        <div className={styles.column}>
          <div>
            <MemberSelect
              memberType={0}
              label="Người tài trợ (Tên Khách hàng)"
              required
              value={values.loginCode}
              selected={selectedCustomer ? { loginCode: selectedCustomer.code, memberName: selectedCustomer.name, email: selectedCustomer.email } : undefined}
              placeholder="Chọn người tài trợ"
              className={styles.field}
              readOnly={pending}
              onChange={(member) => {
                const customer = member ? { code: member.loginCode, name: member.memberName, email: member.email } : undefined;
                setSelectedCustomer(customer);
                if (customer) onCustomerSelect?.(customer);
                handleChange("loginCode", member?.loginCode ?? "");
              }}
            />
            {errors.loginCode && (
              <p role="alert" className={styles.fieldError}>
                {errors.loginCode}
              </p>
            )}
          </div>
          <Input
            label="Mã Khách hàng"
            required
            value={selectedCustomer ? selectedCustomer.code : "Tự động"}
            readOnly
            onChange={() => { }}
            className={`${styles.field} ${!selectedCustomer ? styles.automatic : ""}`}
          />
          <Input
            label="Email"
            required
            value={
              selectedCustomer ? (selectedCustomer.email ?? "") : "Tự động"
            }
            readOnly
            onChange={() => { }}
            className={`${styles.field} ${!selectedCustomer ? styles.automatic : ""}`}
          />
          <div
            className={`${styles.field} ${inputStyles["input-position-left"]}`}
          >
            <label
              className={inputStyles["input-label"]}
              htmlFor={`${id}-date-button`}
            >
              Ngày tài trợ{" "}
              <span className={inputStyles["input-required"]}>*</span>
            </label>
            <div>
              <div
                className={`${styles.dateControl} ${errors.sponsorDate ? styles.invalid : ""}`}
              >
                <span className={styles.dateButton} aria-hidden="true">
                  <span
                    className={!values.sponsorDate ? styles.placeholder : ""}
                  >
                    {values.sponsorDate
                      ? formatDate(`${values.sponsorDate}T00:00:00`)
                      : "Chọn ngày tài trợ"}
                  </span>
                  <img src={calendarIcon} alt="" />
                </span>
                <input
                  id={`${id}-date-button`}
                  ref={dateRef}
                  type="date"
                  className={styles.dateNative}
                  value={values.sponsorDate}
                  disabled={pending}
                  aria-invalid={Boolean(errors.sponsorDate)}
                  aria-describedby={
                    errors.sponsorDate ? `${id}-date-error` : undefined
                  }
                  onClick={openCalendar}
                  onChange={(event) =>
                    handleChange("sponsorDate", event.target.value)
                  }
                />
              </div>
              {errors.sponsorDate && (
                <p
                  id={`${id}-date-error`}
                  role="alert"
                  className={styles.error}
                >
                  {errors.sponsorDate}
                </p>
              )}
            </div>
          </div>
          <Input
            label="Nội dung"
            required
            placeholder="Nhập nội dung"
            value={values.sponsorContent}
            readOnly={pending}
            onChange={(value) => handleChange("sponsorContent", value)}
            error={errors.sponsorContent}
            className={styles.field}
          />
        </div>
        <div className={styles.column}>
          <Input
            label="Sản phẩm tài trợ"
            required
            placeholder="Nhập sản phẩm tài trợ"
            value={values.product}
            readOnly={pending}
            onChange={(value) => handleChange("product", value)}
            error={errors.product}
            className={styles.field}
          />
          <Input
            label="Đơn vị"
            required
            placeholder="Nhập đơn vị"
            value={values.unit}
            readOnly={pending}
            onChange={(value) => handleChange("unit", value)}
            error={errors.unit}
            className={styles.field}
          />
          <Input
            label="Đơn giá"
            required
            type="number"
            inputMode="decimal"
            placeholder="Nhập đơn giá"
            value={values.unitPrice}
            readOnly={pending}
            onChange={(value) => handleChange("unitPrice", value)}
            error={errors.unitPrice}
            className={styles.field}
          />
          <Input
            label="Số lượng"
            required
            type="number"
            inputMode="numeric"
            placeholder="Nhập số lượng"
            value={values.quantity}
            readOnly={pending}
            onChange={(value) => handleChange("quantity", value)}
            error={errors.quantity}
            className={styles.field}
          />
          <Input
            label="Thành tiền"
            value={amountText}
            readOnly
            onChange={() => { }}
            className={`${styles.field} ${amountText === "Tự động" ? styles.automatic : ""}`}
          />
          <div
            className={`${styles.field} ${inputStyles["input-position-left"]}`}
          >
            <label
              className={inputStyles["input-label"]}
              htmlFor={`${id}-files`}
            >
              Đính kèm
            </label>
            <div className={styles.fileGroup}>
              <div className={styles.fileControl}>
                <span className={styles.placeholder}>
                  {values.attachments.length
                    ? `Đã chọn ${values.attachments.length} tệp`
                    : "Chọn file đính kèm"}
                </span>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M8 12.5V6a4 4 0 0 1 8 0v11a5 5 0 0 1-10 0V8m7-2v11a2 2 0 0 1-4 0V7"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                <input
                  id={`${id}-files`}
                  type="file"
                  accept={SPONSOR_FILE_ACCEPT}
                  multiple
                  disabled={pending}
                  className={styles.fileInput}
                  aria-invalid={Boolean(errors.attachments)}
                  aria-describedby={
                    errors.attachments ? `${id}-files-error` : undefined
                  }
                  onChange={(event) => {
                    handleFiles(Array.from(event.target.files ?? []));
                    event.target.value = "";
                  }}
                />
              </div>
              {values.attachments.length > 0 && (
                <ul className={styles.fileList}>
                  {values.attachments.map((file, index) => (
                    <li key={fileKey(file)}>
                      <span title={file.name}>{file.name}</span>
                      <button
                        type="button"
                        disabled={pending}
                        aria-label={`Bỏ tệp ${file.name}`}
                        onClick={() => handleRemoveFile(index)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {errors.attachments && (
                <p
                  id={`${id}-files-error`}
                  role="alert"
                  className={styles.error}
                >
                  {errors.attachments}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className={styles.actions}>
        <Button
          text="Hủy"
          primary={false}
          disabled={pending}
          onClick={requestCancel}
        />
        <Button text="Thêm" loading={pending} onClick={handleSubmit} />
      </div>
      {cancelModal}
    </div>
  );
};

// Hiển thị thông tin chi tiết của bản ghi đã chọn.
const SponsorDetail = ({
  record,
  onClose,
}: {
  record: SponsorDisplayRecord;
  onClose: () => void;
}) => {
  const isMobile = useIsMobile();
  const amount =
    record.quantity !== undefined && record.unitPrice !== undefined
      ? record.quantity * record.unitPrice
      : undefined;

  // Tải tệp từ server và lưu với tên được trả về trong danh sách file.
  const handleDownload = async (fileName: string) => {
    try {
      const blob = await downloadSponsor(record.id, fileName);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Không thể tải tệp tài trợ. Vui lòng thử lại!"),
      );
    }
  };

  if (isMobile) {
    const unitQtyText = [
      record.unit,
      record.quantity !== undefined && record.unitPrice !== undefined
        ? `${record.quantity.toLocaleString("vi-VN")} × ${record.unitPrice.toLocaleString("vi-VN")} VNĐ`
        : undefined,
    ]
      .filter(Boolean)
      .join(" · ");

    return (
      <div className={`${styles.body} ${styles.mobileDetailBody}`}>
        <MobileFormHero
          name={record.customerName || record.memberCode || "Người tài trợ"}
          code={record.customerName ? (record.memberCode ?? undefined) : undefined}
          subtitle={
            [record.email, record.date ? `Ngày: ${record.date}` : ""]
              .filter(Boolean)
              .join(" · ") || undefined
          }
          status={
            amount !== undefined
              ? {
                type: "success",
                text: `Thành tiền: ${amount.toLocaleString("vi-VN")} VNĐ`,
              }
              : undefined
          }
        />

        <div className={styles.mobileCard}>
          <div className={styles.mobileKv}>
            <span className={styles.mobileK}>Nội dung tài trợ</span>
            <span className={styles.mobileV}>
              {record.sponsorContent || "-"}
            </span>
          </div>
          <div className={styles.mobileKv}>
            <span className={styles.mobileK}>Sản phẩm đóng góp</span>
            <span className={styles.mobileV}>{record.product || "-"}</span>
          </div>
          <div className={styles.mobileKv}>
            <span className={styles.mobileK}>Người nhận</span>
            <span className={styles.mobileV}>{record.receivedBy || "-"}</span>
          </div>
        </div>

        <div className={styles.mobileCard}>
          <div className={styles.mobileKv}>
            <span className={styles.mobileK}>Đơn vị · Số lượng · Đơn giá</span>
            <span className={styles.mobileV}>{unitQtyText || "-"}</span>
          </div>
          <div className={styles.mobileKv}>
            <span className={styles.mobileK}>Đính kèm</span>
            {record.fileNames?.length ? (
              <div className={styles.mobileFileChips}>
                {record.fileNames.map((fileName) => (
                  <a
                    key={fileName}
                    className={styles.mobileFileChip}
                    href={`/api/Sponsor/download/${record.id}/${encodeURIComponent(fileName)}`}
                    download={fileName}
                    title={fileName}
                    onClick={(event) => {
                      event.preventDefault();
                      void handleDownload(fileName);
                    }}
                  >
                    {fileName}
                  </a>
                ))}
              </div>
            ) : (
              <span className={styles.mobileV}>-</span>
            )}
          </div>
        </div>

        <div className={`${styles.actions} ${styles.sheetActions}`}>
          <Button text="Đóng" primary={false} onClick={onClose} />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.body}>
      <div className={styles.fields}>
        <div className={styles.column}>
          <Input
            label="Người tài trợ (Tên Khách hàng)"
            value={record.customerName ?? ""}
            readOnly
            onChange={() => { }}
            className={styles.field}
          />
          <Input
            label="Mã thành viên"
            value={record.memberCode ?? ""}
            readOnly
            onChange={() => { }}
            className={styles.field}
          />
          <Input
            label="Email"
            value={record.email ?? ""}
            readOnly
            onChange={() => { }}
            className={styles.field}
          />
          <Input
            label="Ngày tài trợ"
            value={record.date ?? ""}
            readOnly
            onChange={() => { }}
            className={styles.field}
          />
          <Input
            label="Người nhận"
            value={record.receivedBy ?? ""}
            readOnly
            onChange={() => { }}
            className={styles.field}
          />
          <Input
            label="Nội dung"
            value={record.sponsorContent ?? ""}
            readOnly
            onChange={() => { }}
            className={styles.field}
          />
          <Input
            label="Sản phẩm đóng góp"
            value={record.product ?? ""}
            readOnly
            onChange={() => { }}
            className={styles.field}
          />
        </div>
        <div className={styles.column}>
          <Input
            label="Đơn vị"
            value={record.unit ?? ""}
            readOnly
            onChange={() => { }}
            className={styles.field}
          />
          <Input
            label="Đơn giá"
            value={
              record.unitPrice === undefined
                ? ""
                : `${record.unitPrice.toLocaleString("vi-VN")} VNĐ`
            }
            readOnly
            onChange={() => { }}
            className={styles.field}
          />
          <Input
            label="Số lượng"
            value={
              record.quantity === undefined
                ? ""
                : record.quantity.toLocaleString("vi-VN")
            }
            readOnly
            onChange={() => { }}
            className={styles.field}
          />
          <Input
            label="Thành tiền"
            value={
              amount === undefined
                ? ""
                : `${amount.toLocaleString("vi-VN")} VNĐ`
            }
            readOnly
            onChange={() => { }}
            className={styles.field}
          />
          {record.fileNames?.length ? (
            <div
              className={`${styles.field} ${inputStyles["input-position-left"]}`}
              role="group"
              aria-label="Đính kèm"
            >
              <span className={inputStyles["input-label"]}>Đính kèm</span>
              <span
                className={`${styles.attachmentLinks} ${styles.boxedLinks}`}
              >
                {record.fileNames.map((fileName) => (
                  <a
                    key={fileName}
                    className={styles.attachmentLink}
                    href={`/api/Sponsor/download/${record.id}/${encodeURIComponent(fileName)}`}
                    download={fileName}
                    title={fileName}
                    onClick={(event) => {
                      event.preventDefault();
                      void handleDownload(fileName);
                    }}
                  >
                    {fileName}
                  </a>
                ))}
              </span>
            </div>
          ) : (
            <Input
              label="Đính kèm"
              value=""
              readOnly
              onChange={() => { }}
              className={styles.field}
            />
          )}
        </div>
      </div>
      <div className={styles.actions}>
        <Button text="Đóng" primary={false} onClick={onClose} />
      </div>
    </div>
  );
};

// Quản lý dialog, focus và thao tác đóng trong lúc gửi request.
const SponsorModal = ({
  open,
  record,
  memberCode,
  customers,
  onCustomerSelect,
  onClose,
  onSubmit,
}: SponsorModalProps) => {
  const isMobile = useIsMobile();
  const useBottomSheet = isMobile;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const [pending, setPending] = useState(false);
  const { sheetStyle, touchHandlers, reset } = useBottomSheetDrag({
    enabled: useBottomSheet,
    onClose: () => {
      if (!pending) onClose();
    },
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    reset();
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    titleRef.current?.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus();
    };
  }, [open, reset]);

  if (!open) return null;
  return createPortal(
    <dialog
      ref={dialogRef}
      style={sheetStyle}
      {...touchHandlers}
      className={[
        styles.dialog,
        !record ? styles.add : "",
        useBottomSheet ? styles.detailSheet : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (!pending) onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || pending) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          onClose();
      }}
    >
      {useBottomSheet && (
        <div
          className={styles.sheetGrabber}
          data-sheet-handle="true"
          aria-hidden="true"
        />
      )}
      <div className={styles.titleRow} data-sheet-handle="true">
        <h2
          ref={titleRef}
          id={titleId}
          tabIndex={-1}
          autoFocus
          className={"h1 " + styles.title}
        >
          {record ? "Chi tiết tài trợ" : "Thêm tài trợ"}
        </h2>
      </div>
      {record ? (
        <SponsorDetail record={record} onClose={onClose} />
      ) : (
        <SponsorForm
          memberCode={memberCode}
          customers={customers}
          onCustomerSelect={onCustomerSelect}
          pending={pending}
          onPendingChange={setPending}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
      <ToastContainer />
    </dialog>,
    document.body,
  );
};

export default SponsorModal;
