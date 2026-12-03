import { useEffect, useId, useRef, useState } from "react";
import Button from "../../components/Button/Button";
import Checkbox from "../../components/Checkbox/Checkbox";
import Input from "../../components/Input/Input";
import Select from "../../components/Select/Select";
import calendarIcon from "../../assets/icons/Calendar.svg";
import type {
  PaymentRequest,
  UnpaidFeeYear,
  SearchMember,
} from "../../types/typesMembershipFee";
import { getUnpaidFeeYears } from "../../services/apiPayment";
import { getErrorMessage } from "../../utils/errorMessage";
import { search as searchMembers } from "../../services/apiSearch";
import { toast } from "../../utils/toast";
import MembershipFeeDialog from "./MembershipFeeDialog";
import styles from "./MembershipFeeModal.module.css";

type AddMembershipFeeModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (payments: PaymentRequest[]) => Promise<void>;
};

type FormErrors = Partial<Record<"customer" | "date" | "fees", string>>;

// Định dạng số tiền hội phí.
const formatAmount = (amount: number) =>
  new Intl.NumberFormat("vi-VN").format(amount);

// Form thêm thanh toán hội phí.
const AddMembershipFeeForm = ({
  onClose,
  onSubmit,
}: Omit<AddMembershipFeeModalProps, "open">) => {
  const id = useId();
  const dateRef = useRef<HTMLInputElement>(null);

  const [loginCode, setLoginCode] = useState("");
  const [paidDate, setPaidDate] = useState("");
  const [content, setContent] = useState("");
  const [selectedYears, setSelectedYears] = useState<number[]>([]);

  const [members, setMembers] = useState<SearchMember[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);

  const [unpaidYears, setUnpaidYears] = useState<UnpaidFeeYear[]>([]);
  const [isLoadingYears, setIsLoadingYears] = useState(false);
  const [yearsError, setYearsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [errors, setErrors] = useState<FormErrors>({});

  // Lấy thông tin thành viên đang được chọn.
  const customer = members.find((item) => item.loginCode === loginCode);

  // Lấy danh sách các năm đã chọn.
  const selectedFees = unpaidYears.filter((fee) =>
    selectedYears.includes(fee.year),
  );

  // Tính tổng tiền các năm đã chọn.
  const total = selectedFees.reduce((sum, fee) => sum + fee.amountMoney, 0);

  // Tải danh sách thành viên từ API Search.
  useEffect(() => {
    const controller = new AbortController();

    const fetchMembers = async () => {
      try {
        setIsLoadingMembers(true);

        const data = await searchMembers({
          memberType: 1,
          pageNumber: 1,
          pageSize: 100,
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setMembers(data);
        }
      } catch (error) {
        if (
          controller.signal.aborted ||
          (error instanceof Error && error.name === "AbortError")
        ) {
          return;
        }

        toast.error(
          getErrorMessage(
            error,
            "Không thể tải danh sách thành viên. Vui lòng thử lại!",
          ),
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingMembers(false);
        }
      }
    };

    fetchMembers();

    return () => controller.abort();
  }, []);

  // Lấy danh sách các năm chưa đóng phí khi chọn thành viên.
  useEffect(() => {
    const controller = new AbortController();

    const fetchUnpaidYears = async () => {
      if (!loginCode) {
        setUnpaidYears([]);
        setSelectedYears([]);
        setYearsError(false);
        setIsLoadingYears(false);
        return;
      }

      try {
        setIsLoadingYears(true);
        setYearsError(false);
        setUnpaidYears([]);
        setSelectedYears([]);

        const data = await getUnpaidFeeYears(loginCode, controller.signal);

        if (!controller.signal.aborted) {
          setUnpaidYears(data);
        }
      } catch (error) {
        if (
          controller.signal.aborted ||
          (error instanceof Error && error.name === "AbortError")
        ) {
          return;
        }

        setYearsError(true);
        toast.error(
          getErrorMessage(
            error,
            "Không thể tải danh sách năm chưa đóng phí. Vui lòng thử lại!",
          ),
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingYears(false);
        }
      }
    };

    fetchUnpaidYears();

    return () => controller.abort();
  }, [loginCode]);

  // Xóa lỗi validation khi người dùng thay đổi thông tin.
  const clearError = (key: keyof FormErrors) => {
    setErrors((previous) => ({
      ...previous,
      [key]: undefined,
    }));
  };

  // Mở bộ chọn ngày.
  const openDatePicker = () => {
    const input = dateRef.current;

    if (!input) return;

    try {
      if (typeof input.showPicker === "function") {
        input.showPicker();
      }
    } catch {
      // Trình duyệt không hỗ trợ showPicker vẫn cho phép chọn ngày trực tiếp.
    }
  };

  // Chọn hoặc bỏ chọn một năm hội phí.
  const handleYearChange = (year: number, checked: boolean) => {
    setSelectedYears((previous) =>
      checked ? [...previous, year] : previous.filter((item) => item !== year),
    );

    clearError("fees");
  };

  // Kiểm tra và gửi nhiều khoản thanh toán.
  const handleSubmit = async () => {
    const nextErrors: FormErrors = {};

    if (!customer) {
      nextErrors.customer = "Vui lòng chọn thành viên.";
    }

    if (!paidDate || Number.isNaN(new Date(`${paidDate}T00:00:00Z`).getTime())) {
      nextErrors.date = "Vui lòng chọn ngày đóng hợp lệ.";
    }

    if (selectedFees.length === 0 || total <= 0) {
      nextErrors.fees = "Vui lòng chọn năm hội phí cần đóng.";
    }

    setErrors(nextErrors);

    if (
      Object.keys(nextErrors).length > 0 ||
      !customer ||
      selectedFees.length === 0
    ) {
      return;
    }

    // Tạo một request cho mỗi năm được chọn.
    const payments: PaymentRequest[] = selectedFees.map((fee) => ({
      year: fee.year,
      loginCode: customer.loginCode,
      paymentAmount: fee.amountMoney,
      paymentDate: new Date(`${paidDate}T00:00:00Z`).toISOString(),
      paymentNote: content.trim(),
    }));

    try {
      setIsSubmitting(true);
      await onSubmit(payments);
    } catch (error) {
      const succeededYears =
        error &&
        typeof error === "object" &&
        "succeededYears" in error &&
        Array.isArray((error as { succeededYears?: unknown }).succeededYears)
          ? ((error as { succeededYears: number[] }).succeededYears)
          : [];
      if (succeededYears.length > 0) {
        setUnpaidYears((previous) =>
          previous.filter((item) => !succeededYears.includes(item.year)),
        );
        setSelectedYears((previous) =>
          previous.filter((year) => !succeededYears.includes(year)),
        );
      }
      toast.error(
        getErrorMessage(error, "Không thể thêm hội phí. Vui lòng thử lại!"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  return (
    <MembershipFeeDialog
      open
      title="Thêm hội phí"
      variant="add"
      onClose={handleClose}
      footer={
        <>
          <Button
            text="Hủy"
            primary={false}
            disabled={isSubmitting}
            onClick={handleClose}
          />
          <Button
            text={isSubmitting ? "Đang thêm..." : "Thêm"}
            onClick={handleSubmit}
            disabled={isSubmitting || isLoadingYears || isLoadingMembers}
          />
        </>
      }
    >
      <div className={styles.formGrid}>
        <div className={styles.column}>
          <div className={styles.field}>
            <Select
              label="Tên Khách hàng"
              required
              value={loginCode}
              options={members.map((item) => ({
                value: item.loginCode,
                label: `${item.memberName} (${item.loginCode})`,
              }))}
              placeholder={
                isLoadingMembers
                  ? "Đang tải danh sách thành viên..."
                  : "Chọn tên Khách hàng"
              }
              className={styles.customerSelect}
              onChange={(value) => {
                setLoginCode(Array.isArray(value) ? (value[0] ?? "") : value);
                setErrors({});
              }}
            />

            {errors.customer && (
              <span role="alert" className={styles.error}>
                {errors.customer}
              </span>
            )}
          </div>

          <Input
            label="Mã Khách hàng"
            value={customer?.loginCode ?? "Tự động [Mã Khách hàng]"}
            className={!customer ? styles.automaticEmpty : ""}
            onChange={() => {}}
            readOnly
            position="top"
          />

          <Input
            label="Email"
            value={customer?.email ?? "Tự động"}
            className={!customer ? styles.automaticEmpty : ""}
            onChange={() => {}}
            readOnly
            position="top"
          />

          <fieldset className={styles.fees}>
            <legend className={styles.label}>Hội phí</legend>

            {isLoadingYears && (
              <p className={styles.muted}>
                Đang tải danh sách năm chưa đóng...
              </p>
            )}

            {!isLoadingYears &&
              unpaidYears.map((fee) => (
                <Checkbox
                  key={fee.year}
                  label={`Năm ${fee.year} ${formatAmount(fee.amountMoney)}đ`}
                  checked={selectedYears.includes(fee.year)}
                  onChange={(event) =>
                    handleYearChange(fee.year, event.target.checked)
                  }
                />
              ))}

            {customer &&
              !isLoadingYears &&
              !yearsError &&
              unpaidYears.length === 0 && (
              <p className={styles.muted}>
                Thành viên không có hội phí chưa đóng.
              </p>
            )}

            {!customer && (
              <p className={styles.muted}>Vui lòng chọn thành viên.</p>
            )}

            {errors.fees && (
              <span role="alert" className={styles.error}>
                {errors.fees}
              </span>
            )}

            <p className={styles.total}>
              Tổng:{" "}
              <output
                className={styles.moneyValue}
                aria-label="Tổng tiền hội phí"
                aria-live="polite"
              >
                {formatAmount(total)}đ
              </output>
            </p>
          </fieldset>
        </div>

        <div className={styles.column}>
          <div className={styles.dateField}>
            <label className={styles.label} htmlFor={`${id}-date-button`}>
              Ngày đóng{" "}
              <span className={styles.required} aria-hidden="true">
                *
              </span>
            </label>

            <div className={styles.dateControl}>
              <span
                className={`${styles.dateButton} ${
                  errors.date ? styles.dateError : ""
                }`}
                aria-hidden="true"
              >
                <span
                  className={`${styles.dateValue} ${
                    !paidDate ? styles.datePlaceholder : ""
                  }`}
                >
                  {paidDate
                    ? paidDate.split("-").reverse().join("/")
                    : "Chọn ngày đóng"}
                </span>

                <img className={styles.dateIcon} src={calendarIcon} alt="" />
              </span>

              <input
                id={`${id}-date-button`}
                ref={dateRef}
                type="date"
                value={paidDate}
                className={styles.dateNative}
                aria-invalid={Boolean(errors.date)}
                onClick={openDatePicker}
                onChange={(event) => {
                  setPaidDate(event.target.value);
                  clearError("date");
                }}
              />
            </div>

            {errors.date && (
              <span role="alert" className={styles.error}>
                {errors.date}
              </span>
            )}
          </div>

          <Input
            label="Nội dung"
            value={content}
            placeholder="Nhập nội dung"
            position="top"
            onChange={setContent}
          />
        </div>
      </div>
    </MembershipFeeDialog>
  );
};

const AddMembershipFeeModal = ({
  open,
  ...props
}: AddMembershipFeeModalProps) =>
  open ? <AddMembershipFeeForm {...props} /> : null;

export default AddMembershipFeeModal;