import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Button from "../../components/Button/Button";
import Input from "../../components/Input/Input";
import Select from "../../components/Select/Select";
import { calculateSponsorAmount, getSponsorCustomers, type SponsorInput, type SponsorListRecord } from "../../data/sponsor-history.mock";
import type { SponsorHistoryType } from "../../types/typesDonation";
import { asString } from "../../utils/formatCustomer";
import { getSession } from "../../services/authService";
import calendarIcon from "../../assets/icons/Calendar.svg";
import styles from "./SponsorModal.module.css";

type SponsorModalProps = {
  open: boolean;
  record?: SponsorListRecord;
  onClose: () => void;
  onSubmit: (input: SponsorInput) => void;
};

const customerTypes: Record<SponsorHistoryType, string> = {
  committee: "Ban chấp hành",
  enterprise: "Doanh nghiệp",
  individual: "Cá nhân",
  partner: "Đối tác",
};

export const SponsorAttachmentLinks = ({ files, boxed = false, className = "" }: {
  files?: File[];
  boxed?: boolean;
  className?: string;
}) => {
  const [links, setLinks] = useState<{ file: File; url: string }[]>([]);
  useEffect(() => {
    const next = (files ?? []).map((file) => ({ file, url: URL.createObjectURL(file) }));
    setLinks(next);
    return () => next.forEach(({ url }) => URL.revokeObjectURL(url));
  }, [files]);
  return <span className={`${styles.attachmentLinks} ${boxed ? styles.boxedLinks : ""}`}>
    {links.map(({ file, url }, index) => <a key={`${url}-${index}`} className={className || styles.attachmentLink} href={url} download={file.name} title={file.name}>{file.name}</a>)}
  </span>;
};

type FieldErrors = Partial<Record<"customer" | "date" | "product" | "unit" | "unitPrice" | "quantity" | "programCode", string>>;

const SponsorForm = ({ onClose, onSubmit }: Pick<SponsorModalProps, "onClose" | "onSubmit">) => {
  const id = useId();
  const dateRef = useRef<HTMLInputElement>(null);
  const customers = getSponsorCustomers();
  const [customerKey, setCustomerKey] = useState("");
  const [date, setDate] = useState("");
  const [product, setProduct] = useState("");
  const [unit, setUnit] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [programCode, setProgramCode] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const customer = customers.find((item) => JSON.stringify([item.type, item.id]) === customerKey);
  const amount = calculateSponsorAmount(Number(unitPrice), Number(quantity));
  const amountText = unitPrice.trim() && quantity.trim() && Number(unitPrice) > 0 && Number(quantity) > 0 && Number.isSafeInteger(amount) && amount > 0
    ? amount.toLocaleString("vi-VN") : "Tự động";

  const clearError = (key: keyof FieldErrors) => {
    setErrors((previous) => ({ ...previous, [key]: undefined }));
    setError("");
  };

  const openCalendar = () => {
    const input = dateRef.current;
    if (!input) return;
    try {
      if (typeof input.showPicker === "function") input.showPicker();
    } catch {
      // Trình duyệt không hỗ trợ showPicker vẫn xử lý thao tác chạm trực tiếp trên input.
    }
  };

  const handleSubmit = () => {
    const nextErrors: FieldErrors = {};
    const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : new Date(NaN);
    if (!customer) nextErrors.customer = "Vui lòng chọn người tài trợ.";
    if (!Number.isFinite(parsedDate.getTime()) || Number(date.slice(0, 4)) < 1 || parsedDate.toISOString().slice(0, 10) !== date) nextErrors.date = "Vui lòng chọn ngày tài trợ hợp lệ.";
    if (!product.trim()) nextErrors.product = "Vui lòng nhập sản phẩm tài trợ.";
    if (!unit.trim()) nextErrors.unit = "Vui lòng nhập đơn vị.";
    if (!Number.isFinite(Number(unitPrice)) || Number(unitPrice) <= 0) nextErrors.unitPrice = "Đơn giá phải lớn hơn 0.";
    if (!Number.isFinite(Number(quantity)) || Number(quantity) <= 0) nextErrors.quantity = "Số lượng phải lớn hơn 0.";
    if (!programCode.trim()) nextErrors.programCode = "Vui lòng nhập mã chương trình.";
    setErrors(nextErrors);
    if (!customer || Object.keys(nextErrors).length) return;
    try {
      onSubmit({
        entityType: customer.type, entityId: customer.id, date, product, unit,
        unitPrice: Number(unitPrice), quantity: Number(quantity), programCode, attachments,
        recipient: getSession()?.fullName ?? "", content,
      });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Không thể thêm tài trợ. Vui lòng thử lại.");
    }
  };

  return (
    <div className={styles.body}>
      <div className={styles.fields}>
        <div className={styles.column}>
          <div>
            <Select label="Người tài trợ (Tên Khách hàng)" value={customerKey} placeholder="Chọn người tài trợ" className={styles.field}
              options={customers.map((customer) => ({
                value: JSON.stringify([customer.type, customer.id]),
                label: `${customer.name} (${customer.code || customerTypes[customer.type]})`,
              }))}
              onChange={(value) => { setCustomerKey(asString(value)); clearError("customer"); }} />
              {errors.customer && <p role="alert" className={styles.fieldError}>{errors.customer}</p>}
          </div>
          <Input label="Mã Khách hàng" required value={customer ? customer.code || "--" : "Tự động"} readOnly onChange={() => {}} className={`${styles.field} ${!customer ? styles.automatic : ""}`} />
          <Input label="Email" required value={customer ? customer.email || "--" : "Tự động"} readOnly onChange={() => {}} className={`${styles.field} ${!customer ? styles.automatic : ""}`} />
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${id}-date-button`}>Ngày tài trợ <span className={styles.required}>*</span></label>
            <div>
              <div className={`${styles.dateControl} ${errors.date ? styles.invalid : ""}`}>
                <span className={styles.dateButton} aria-hidden="true">
                  <span className={!date ? styles.placeholder : ""}>{date ? date.split("-").reverse().join("/") : "Chọn ngày tài trợ"}</span><img src={calendarIcon} alt="" />
                </span>
                <input id={`${id}-date-button`} ref={dateRef} type="date" className={styles.dateNative} value={date} aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? `${id}-date-error` : undefined} onClick={openCalendar} onChange={(event) => { setDate(event.target.value); clearError("date"); }} />
              </div>
              {errors.date && <p id={`${id}-date-error`} role="alert" className={styles.error}>{errors.date}</p>}
            </div>
          </div>
          <Input label="Nội dung" placeholder="Nhập nội dung" value={content} onChange={setContent} className={styles.field} />
          <Input label="Mã chương trình" required placeholder="Nhập mã chương trình" value={programCode} onChange={(value) => { setProgramCode(value); clearError("programCode"); }} error={errors.programCode} className={styles.field} />
        </div>
        <div className={styles.column}>
          <Input label="Sản phẩm tài trợ" required placeholder="Nhập sản phẩm tài trợ" value={product} onChange={(value) => { setProduct(value); clearError("product"); }} error={errors.product} className={styles.field} />
          <Input label="Đơn vị" required placeholder="Nhập đơn vị" value={unit} onChange={(value) => { setUnit(value); clearError("unit"); }} error={errors.unit} className={styles.field} />
          <Input label="Đơn giá" required type="number" placeholder="Nhập đơn giá" value={unitPrice} onChange={(value) => { setUnitPrice(value); clearError("unitPrice"); }} error={errors.unitPrice} className={styles.field} />
          <Input label="Số lượng" required type="number" placeholder="Nhập số lượng" value={quantity} onChange={(value) => { setQuantity(value); clearError("quantity"); }} error={errors.quantity} className={styles.field} />
          <Input label="Thành tiền" value={amountText} readOnly onChange={() => {}} className={`${styles.field} ${amountText === "Tự động" ? styles.automatic : ""}`} />
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${id}-files`}>Đính kèm</label>
            <div className={styles.fileGroup}>
              <div className={styles.fileControl}>
                <span className={styles.placeholder}>{attachments.length ? `Đã chọn ${attachments.length} tệp` : "Chọn file đính kèm"}</span>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 12.5V6a4 4 0 0 1 8 0v11a5 5 0 0 1-10 0V8m7-2v11a2 2 0 0 1-4 0V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                <input id={`${id}-files`} type="file" multiple className={styles.fileInput} onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  setAttachments((previous) => Array.from(new Map([...previous, ...files].map((file) => [JSON.stringify([file.name, file.size, file.lastModified]), file])).values()));
                  event.target.value = "";
                }} />
              </div>
              {attachments.length > 0 && <ul className={styles.fileList}>{attachments.map((file, index) => (
                <li key={JSON.stringify([file.name, file.size, file.lastModified])}><span title={file.name}>{file.name}</span><button type="button" aria-label={`Bỏ tệp ${file.name}`} onClick={() => setAttachments((previous) => previous.filter((_, itemIndex) => itemIndex !== index))}>×</button></li>
              ))}</ul>}
            </div>
          </div>
        </div>
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <Button text="Hủy" primary={false} onClick={onClose} />
        <Button text="Thêm" onClick={handleSubmit} />
      </div>
    </div>
  );
};

const SponsorDetail = ({ record, onClose }: { record: SponsorListRecord; onClose: () => void }) => {
  const customer = getSponsorCustomers().find((item) => item.type === record.entityType && item.id === record.entityId);
  return (
    <div className={styles.body}>
      <div className={styles.fields}>
        <div className={styles.column}>
          <Input label="Người tài trợ (Tên Khách hàng)" value={record.customerName} readOnly onChange={() => {}} className={styles.field} />
          <Input label="Mã thành viên" value={customer?.code || "--"} readOnly onChange={() => {}} className={styles.field} />
          <Input label="Email" value={customer?.email || "--"} readOnly onChange={() => {}} className={styles.field} />
          <Input label="Ngày tài trợ" value={record.date.split("-").reverse().join("/")} readOnly onChange={() => {}} className={styles.field} />
          <Input label="Nội dung" value={record.content || "--"} readOnly onChange={() => {}} className={styles.field} />
          <Input label="Sản phẩm đóng góp" value={record.product} readOnly onChange={() => {}} className={styles.field} />
        </div>
        <div className={styles.column}>
          <Input label="Đơn vị" value={record.unit} readOnly onChange={() => {}} className={styles.field} />
          <Input label="Đơn giá" value={record.unitPrice === undefined ? "--" : `${record.unitPrice.toLocaleString("vi-VN")} VNĐ`} readOnly onChange={() => {}} className={styles.field} />
          <Input label="Số lượng" value={record.quantity.toLocaleString("vi-VN")} readOnly onChange={() => {}} className={styles.field} />
          <Input label="Thành tiền" value={`${record.amount.toLocaleString("vi-VN")} VNĐ`} readOnly onChange={() => {}} className={styles.field} />
          {record.attachments?.length || record.attachmentUrl ? (
            <div className={styles.field}>
              <span className={styles.label}>Đính kèm</span>
              {record.attachments?.length ? (
                <SponsorAttachmentLinks files={record.attachments} boxed />
              ) : (
                <a className={styles.attachmentLink} href={record.attachmentUrl} target="_blank" rel="noopener noreferrer">{record.attachment || "Xem file đính kèm"}</a>
              )}
            </div>
          ) : (
            <Input label="Đính kèm" value="" readOnly onChange={() => {}} className={styles.field} />
          )}
        </div>
      </div>
      <div className={styles.actions}><Button text="Đóng" primary={false} onClick={onClose} /></div>
    </div>
  );
};

const SponsorModal = ({ open, record, onClose, onSubmit }: SponsorModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    titleRef.current?.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <dialog ref={dialogRef} className={`${styles.dialog} ${!record ? styles.add : ""}`} aria-labelledby={titleId}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
      }}>
      <h2 ref={titleRef} id={titleId} tabIndex={-1} autoFocus className={`h1 ${styles.title}`}>{record ? "Chi tiết tài trợ" : "Thêm tài trợ"}</h2>
      {record ? <SponsorDetail record={record} onClose={onClose} /> : <SponsorForm onClose={onClose} onSubmit={onSubmit} />}
    </dialog>,
    document.body,
  );
};

export default SponsorModal;
