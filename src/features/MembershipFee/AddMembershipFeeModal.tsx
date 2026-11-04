import { useId, useRef, useState } from "react";
import Button from "../../components/Button/Button";
import Checkbox from "../../components/Checkbox/Checkbox";
import Input from "../../components/Input/Input";
import Select from "../../components/Select/Select";
import plusIcon from "../../assets/icons/plus-circle.svg";
import calendarIcon from "../../assets/icons/Calendar.svg";
import {
  annualMembershipFee,
  calculateMembershipFeeTotal,
  formatMembershipFeeAmount,
  getAdvanceStartYear,
  getMembershipFeeCustomers,
  getMembershipFeeYears,
  isMembershipFeeDateValid,
} from "../../data/membership-fee.mock";
import type { MembershipFeePayment, MembershipFeeRecord } from "../../types/typesMembershipFee";
import MembershipFeeDialog from "./MembershipFeeDialog";
import styles from "./MembershipFeeModal.module.css";

type AddMembershipFeeModalProps = {
  open: boolean;
  records: MembershipFeeRecord[];
  onClose: () => void;
  onSubmit: (payment: MembershipFeePayment) => void;
};

type FormErrors = Partial<Record<"customer" | "date" | "fees" | "years", string>>;

const AddMembershipFeeForm = ({ records, onClose, onSubmit }: Omit<AddMembershipFeeModalProps, "open">) => {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const [customerId, setCustomerId] = useState("");
  const [paidDate, setPaidDate] = useState("");
  const [content, setContent] = useState("");
  const [debtRecordIds, setDebtRecordIds] = useState<string[]>([]);
  const [payInAdvance, setPayInAdvance] = useState(false);
  const [yearsText, setYearsText] = useState("1");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState("");
  const customers = getMembershipFeeCustomers();
  const customer = customers.find((item) => item.id === customerId);
  const debts = getMembershipFeeYears(records, customerId).filter((fee) => fee.status === "pending");
  const allDebtIds = debts.flatMap((fee) => fee.pendingRecordIds);
  const advanceYears = payInAdvance ? Number(yearsText) : 0;
  const startYear = getAdvanceStartYear(records, customerId, paidDate);
  const validYears = !payInAdvance || (
    yearsText.trim() !== "" && Number.isInteger(advanceYears) && advanceYears > 0 && startYear + advanceYears <= 10000
  );
  const total = calculateMembershipFeeTotal(records, customerId, debtRecordIds, validYears ? advanceYears : 0);

  const clearError = (key: keyof FormErrors) => {
    setErrors((previous) => ({ ...previous, [key]: undefined }));
    setSubmitError("");
  };

  const openDatePicker = () => {
    const input = dateRef.current;
    if (!input) return;
    try {
      if (typeof input.showPicker === "function") input.showPicker();
      else {
        input.focus();
        input.click();
      }
    } catch {
      input.focus();
    }
  };

  const handleSubmit = () => {
    const nextErrors: FormErrors = {};
    if (!customer) nextErrors.customer = "Vui lòng chọn khách hàng.";
    if (!isMembershipFeeDateValid(paidDate)) nextErrors.date = "Vui lòng chọn ngày đóng hợp lệ.";
    if (!validYears) nextErrors.years = "Nhập số năm nguyên dương, không vượt quá năm 9999.";
    if (customer && total <= 0) nextErrors.fees = "Vui lòng chọn khoản hội phí cần đóng.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    try {
      onSubmit({ customerId, paidDate, content: content.trim(), debtRecordIds, advanceYears, attachments });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Không thể thêm hội phí. Vui lòng thử lại.");
    }
  };

  return (
    <MembershipFeeDialog
      open
      title="Thêm hội phí"
      variant="add"
      onClose={onClose}
      footer={<><Button text="Hủy" primary={false} onClick={onClose} /><Button text="Thêm" onClick={handleSubmit} /></>}
    >
      <div className={styles.formGrid}>
        <div className={styles.column}>
          <div className={styles.field}>
            <Select
              label="Tên Khách hàng"
              required
              value={customerId}
              options={customers.map((item) => ({ value: item.id, label: `${item.name} (${item.code})` }))}
              placeholder="Chọn tên Khách hàng"
              className={styles.customerSelect}
              onChange={(value) => {
                setCustomerId(Array.isArray(value) ? value[0] ?? "" : value);
                setDebtRecordIds([]);
                setPayInAdvance(false);
                setYearsText("1");
                setErrors({});
                setSubmitError("");
              }}
            />
            {errors.customer && <span role="alert" className={styles.error}>{errors.customer}</span>}
          </div>
          <Input label="Mã Khách hàng" value={customer?.code ?? "Tự động [Mã Khách hàng]"} className={!customer ? styles.automaticEmpty : ""} onChange={() => {}} readOnly position="top" />
          <Input label="Email" value={customer?.email ?? "Tự động"} className={!customer ? styles.automaticEmpty : ""} onChange={() => {}} readOnly position="top" />
          <fieldset className={styles.fees}>
            <legend className={styles.label}>Hội phí</legend>
            <Checkbox
              label="Tất toán nợ"
              checked={allDebtIds.length > 0 && allDebtIds.every((recordId) => debtRecordIds.includes(recordId))}
              disabled={!customer || allDebtIds.length === 0}
              onChange={(event) => { setDebtRecordIds(event.target.checked ? allDebtIds : []); clearError("fees"); }}
            />
            <div className={styles.debtYears}>
              {debts.map((fee) => (
                <Checkbox
                  key={fee.year}
                  label={`Năm ${fee.year} ${formatMembershipFeeAmount(fee.pendingAmount)}đ`}
                  checked={fee.pendingRecordIds.every((recordId) => debtRecordIds.includes(recordId))}
                  onChange={(event) => {
                    setDebtRecordIds((previous) => event.target.checked
                      ? Array.from(new Set([...previous, ...fee.pendingRecordIds]))
                      : previous.filter((recordId) => !fee.pendingRecordIds.includes(recordId)));
                    clearError("fees");
                  }}
                />
              ))}
              {customer && debts.length === 0 && <p className={styles.muted}>Không có hội phí chưa đóng.</p>}
            </div>
            <Checkbox
              label="Đóng trước"
              checked={payInAdvance}
              disabled={!customer}
              onChange={(event) => { setPayInAdvance(event.target.checked); clearError("fees"); clearError("years"); }}
            />
            {payInAdvance && (
              <div className={styles.advance}>
                <label htmlFor={`${id}-years`}>Chọn số năm:</label>
                <input
                  id={`${id}-years`}
                  className={styles.yearInput}
                  type="number"
                  min="1"
                  max={10000 - startYear}
                  step="1"
                  value={yearsText}
                  aria-invalid={Boolean(errors.years)}
                  aria-describedby={errors.years ? `${id}-years-error` : undefined}
                  onChange={(event) => { setYearsText(event.target.value); clearError("years"); clearError("fees"); }}
                />
                <span>năm</span>
                <span className={styles.advanceAmount}>
                  <span>=</span>
                  <span className={styles.moneyValue}>{formatMembershipFeeAmount(validYears ? advanceYears * annualMembershipFee : 0)}đ</span>
                </span>
                {errors.years && <span id={`${id}-years-error`} role="alert" className={styles.error}>{errors.years}</span>}
              </div>
            )}
            <p className={styles.total}>Tổng: <output className={styles.moneyValue} aria-label="Tổng tiền hội phí" aria-live="polite">{formatMembershipFeeAmount(total)}đ</output></p>
            {errors.fees && <span role="alert" className={styles.error}>{errors.fees}</span>}
          </fieldset>
        </div>
        <div className={styles.column}>
          <div className={styles.dateField}>
            <label className={styles.label} htmlFor={`${id}-date-button`}>
              Ngày đóng <span className={styles.required} aria-hidden="true">*</span>
            </label>
            <div className={styles.dateControl}>
              <button
                id={`${id}-date-button`}
                type="button"
                className={`${styles.dateButton} ${errors.date ? styles.dateError : ""}`}
                aria-label={paidDate ? `Ngày đóng: ${paidDate.split("-").reverse().join("/")}` : "Chọn ngày đóng"}
                aria-haspopup="dialog"
                aria-invalid={Boolean(errors.date)}
                aria-describedby={errors.date ? `${id}-date-error` : undefined}
                onClick={openDatePicker}
              >
                <span className={`${styles.dateValue} ${!paidDate ? styles.datePlaceholder : ""}`}>
                  {paidDate ? paidDate.split("-").reverse().join("/") : "Chọn ngày đóng"}
                </span>
                <img className={styles.dateIcon} src={calendarIcon} alt="" />
              </button>
              <input
                ref={dateRef}
                type="date"
                value={paidDate}
                className={styles.dateNative}
                tabIndex={-1}
                aria-hidden="true"
                onChange={(event) => { setPaidDate(event.target.value); clearError("date"); clearError("years"); }}
              />
            </div>
            {errors.date && <span id={`${id}-date-error`} role="alert" className={styles.error}>{errors.date}</span>}
          </div>
          <Input label="Nội dung" value={content} placeholder="Nhập nội dung" position="top" onChange={setContent} />
          <div className={styles.field}>
            <label className={styles.label} htmlFor={`${id}-attachment`}>Đính kèm</label>
            <div className={styles.attachmentControl}>
              <span className={styles.attachmentPlaceholder}>{attachments.length ? `Đã chọn ${attachments.length} tệp` : "Chọn file đính kèm"}</span>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 12.5V6a4 4 0 0 1 8 0v11a5 5 0 0 1-10 0V8m7-2v11a2 2 0 0 1-4 0V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
              <input
                id={`${id}-attachment`}
                ref={fileRef}
                type="file"
                multiple
                className={styles.fileInput}
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  setAttachments((previous) => Array.from(new Map([...previous, ...files].map((file) => [JSON.stringify([file.name, file.size, file.lastModified]), file])).values()));
                  event.target.value = "";
                }}
              />
            </div>
            <button type="button" className={styles.addAttachment} onClick={() => fileRef.current?.click()}><img src={plusIcon} alt="" />Thêm file đính kèm</button>
            {attachments.length > 0 && (
              <ul className={styles.attachmentList}>
                {attachments.map((file, index) => (
                  <li key={JSON.stringify([file.name, file.size, file.lastModified])}>
                    <span title={file.name}>{file.name}</span>
                    <button type="button" aria-label={`Bỏ tệp ${file.name}`} onClick={() => setAttachments((previous) => previous.filter((_, fileIndex) => fileIndex !== index))}>×</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      {submitError && <p role="alert" className={styles.error}>{submitError}</p>}
    </MembershipFeeDialog>
  );
};

const AddMembershipFeeModal = ({ open, ...props }: AddMembershipFeeModalProps) => open ? <AddMembershipFeeForm {...props} /> : null;

export default AddMembershipFeeModal;
