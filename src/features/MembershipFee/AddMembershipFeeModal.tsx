import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Button from "../../components/Button/Button";
import Checkbox from "../../components/Checkbox/Checkbox";
import Input from "../../components/Input/Input";
import LoadingState from "../../components/LoadingState/LoadingState";
import Radio, { type RadioOption } from "../../components/Radio/Radio";
import MemberSelect, { type MemberOption } from "../Sponsor/MemberSelect";
import calendarIcon from "../../assets/icons/Calendar.svg";
import type {
  PaymentRequest,
  UnpaidFeeYear,
} from "../../types/typesMembershipFee";
import type {
  AdvancePaymentRequest,
  VietQrPaymentResponse,
  VietQrStatusResponse,
} from "../../services/generated";
import {
  createVietQrPayment,
  getUnpaidFeeYears,
  getVietQrStatus,
} from "../../services/apiPayment";
import { getErrorMessage } from "../../utils/errorMessage";
import { toast } from "../../utils/toast";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useUnsavedCancel } from "../../hooks/useUnsavedCancel";
import MembershipFeeDialog from "./MembershipFeeDialog";
import styles from "./MembershipFeeModal.module.css";

type PaymentMethod = "CASH" | "VIETQR";

type AddMembershipFeeModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (
    payments: PaymentRequest[],
    advance?: AdvancePaymentRequest,
  ) => Promise<void>;
  onVietQrPaid?: () => Promise<void> | void;
};

type FormErrors = Partial<Record<"customer" | "date" | "fees", string>>;

const PAYMENT_METHOD_OPTIONS: RadioOption[] = [
  { value: "CASH", label: "Tiền mặt" },
  { value: "VIETQR", label: "Chuyển khoản" },
];

// Định dạng số tiền hội phí.
const formatAmount = (amount: number) =>
  new Intl.NumberFormat("vi-VN").format(amount);

const formatCountdown = (seconds: number): string => {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const getRemainingSeconds = (expiresAt?: string): number => {
  if (!expiresAt) return 0;
  const target = new Date(expiresAt).getTime();
  if (Number.isNaN(target)) return 0;
  return Math.max(0, Math.floor((target - Date.now()) / 1000));
};

// Form thêm thanh toán hội phí (Tiền mặt & Chuyển khoản VietQR).
const AddMembershipFeeForm = ({
  onClose,
  onSubmit,
  onVietQrPaid,
}: Omit<AddMembershipFeeModalProps, "open">) => {
  const id = useId();
  const dateRef = useRef<HTMLInputElement>(null);

  const [customer, setCustomer] = useState<MemberOption | null>(null);
  const loginCode = customer?.loginCode ?? "";
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [paidDate, setPaidDate] = useState("");
  const [content, setContent] = useState("");
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [advanceChecked, setAdvanceChecked] = useState(false);
  const [advanceYearCount, setAdvanceYearCount] = useState("");

  const [unpaidYears, setUnpaidYears] = useState<UnpaidFeeYear[]>([]);
  const [isLoadingYears, setIsLoadingYears] = useState(false);
  const [yearsError, setYearsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isMobile = useIsMobile();

  const [errors, setErrors] = useState<FormErrors>({});

  // State cho bước thanh toán VietQR (Bước 2)
  const [qrOrder, setQrOrder] = useState<VietQrPaymentResponse | null>(null);
  const [qrStatus, setQrStatus] = useState<VietQrStatusResponse | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const notifiedPaidRef = useRef(false);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const debtYears = useMemo(
    () =>
      unpaidYears
        .filter((fee) => !fee.isAdvance)
        .sort((a, b) => a.year - b.year),
    [unpaidYears],
  );
  const advanceYears = useMemo(
    () =>
      unpaidYears
        .filter((fee) => Boolean(fee.isAdvance))
        .sort((a, b) => a.year - b.year),
    [unpaidYears],
  );

  // Lấy danh sách các năm nợ đã chọn.
  const selectedDebtFees = useMemo(
    () => debtYears.filter((fee) => selectedYears.includes(fee.year)),
    [debtYears, selectedYears],
  );

  const parsedAdvanceCount =
    advanceYearCount.trim() === ""
      ? 0
      : Math.floor(Number(advanceYearCount));

  const validAdvanceCount =
    advanceYears.length > 0 &&
    Number.isFinite(parsedAdvanceCount) &&
    parsedAdvanceCount >= 1
      ? Math.min(parsedAdvanceCount, advanceYears.length)
      : 0;

  const selectedAdvanceFees = useMemo(
    () => (advanceChecked && validAdvanceCount > 0 ? advanceYears.slice(0, validAdvanceCount) : []),
    [advanceChecked, advanceYears, validAdvanceCount],
  );

  const getFeeAmount = (fee: UnpaidFeeYear) =>
    Number(fee.remainingAmount ?? fee.amountMoney ?? 0);

  const advancePreviewAmount = useMemo(
    () =>
      validAdvanceCount > 0
        ? advanceYears
            .slice(0, validAdvanceCount)
            .reduce((sum, fee) => sum + getFeeAmount(fee), 0)
        : 0,
    [advanceYears, validAdvanceCount],
  );

  // Tính tổng tiền (tất toán nợ + đóng trước).
  const total =
    selectedDebtFees.reduce((sum, fee) => sum + getFeeAmount(fee), 0) +
    selectedAdvanceFees.reduce((sum, fee) => sum + getFeeAmount(fee), 0);

  const allDebtSelected =
    debtYears.length > 0 &&
    debtYears.every((fee) => selectedYears.includes(fee.year));

  const effectiveQrStatus = qrStatus?.status ?? qrOrder?.status ?? "Pending";

  // Dọn các timer khi component unmount.
  useEffect(() => {
    return () => {
      if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Lấy danh sách các năm chưa đóng phí khi chọn thành viên.
  useEffect(() => {
    const controller = new AbortController();

    const fetchUnpaidYears = async () => {
      if (!loginCode) {
        setUnpaidYears([]);
        setSelectedYears([]);
        setAdvanceChecked(false);
        setAdvanceYearCount("");
        setYearsError(false);
        setIsLoadingYears(false);
        return;
      }

      try {
        setIsLoadingYears(true);
        setYearsError(false);
        setUnpaidYears([]);
        setSelectedYears([]);
        setAdvanceChecked(false);
        setAdvanceYearCount("");

        const data = await getUnpaidFeeYears(loginCode, controller.signal, 10);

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

  // Kích hoạt refetch & tự động đóng sau khi VietQR chuyển sang trạng thái Paid.
  const handleQrPaidSuccess = useCallback(() => {
    if (notifiedPaidRef.current) return;
    notifiedPaidRef.current = true;
    toast.success("Thanh toán VietQR thành công!");
    void onVietQrPaid?.();
    if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
    autoCloseTimerRef.current = setTimeout(() => {
      onClose();
    }, 1500);
  }, [onClose, onVietQrPaid]);

  // Đếm ngược thời gian hết hạn của mã QR.
  useEffect(() => {
    if (!qrOrder?.expiresAt || effectiveQrStatus === "Paid" || effectiveQrStatus === "Expired") {
      return;
    }

    setCountdownSeconds(getRemainingSeconds(qrOrder.expiresAt));
    const timer = setInterval(() => {
      setCountdownSeconds(getRemainingSeconds(qrOrder.expiresAt));
    }, 1000);

    return () => clearInterval(timer);
  }, [qrOrder?.expiresAt, effectiveQrStatus]);

  // Polling kiểm tra trạng thái thanh toán VietQR mỗi 3 giây.
  useEffect(() => {
    const orderCode = qrOrder?.orderCode;
    if (!orderCode || effectiveQrStatus === "Paid" || effectiveQrStatus === "Expired") {
      return;
    }

    let cancelled = false;
    const poll = async () => {
      try {
        const next = await getVietQrStatus(orderCode);
        if (cancelled) return;
        setQrStatus(next);
        if (next.status === "Paid") {
          handleQrPaidSuccess();
        }
      } catch {
        // Bỏ qua lỗi tạm thời trong lúc polling, lần kế tiếp sẽ thử lại.
      }
    };

    const interval = setInterval(() => {
      void poll();
    }, 3000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [qrOrder?.orderCode, effectiveQrStatus, handleQrPaidSuccess]);

  const clearError = (key: keyof FormErrors) => {
    setErrors((previous) => ({
      ...previous,
      [key]: undefined,
    }));
  };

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

  const handleToggleAllDebt = (checked: boolean) => {
    setSelectedYears(checked ? debtYears.map((fee) => fee.year) : []);
    clearError("fees");
  };

  const handleYearChange = (year: number, checked: boolean) => {
    setSelectedYears((previous) =>
      checked ? [...previous, year] : previous.filter((item) => item !== year),
    );
    clearError("fees");
  };

  const handleCopyText = async (key: string, value?: string | null) => {
    if (!value) return;
    try {
      await navigator.clipboard?.writeText(value);
      setCopiedKey(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      toast.error("Không thể sao chép vào clipboard.");
    }
  };

  const createQrSession = async (targetLoginCode: string, years: number[]) => {
    setIsSubmitting(true);
    notifiedPaidRef.current = false;
    try {
      const response = await createVietQrPayment({
        loginCode: targetLoginCode,
        years,
      });
      setQrOrder(response);
      setQrStatus(null);
      setCountdownSeconds(getRemainingSeconds(response.expiresAt));
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Không thể tạo mã QR thanh toán. Vui lòng thử lại!"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Kiểm tra và gửi khoản thanh toán tiền mặt hoặc tạo đơn chuyển khoản VietQR.
  const handleSubmit = async () => {
    const nextErrors: FormErrors = {};

    if (!customer) {
      nextErrors.customer = "Vui lòng chọn thành viên.";
    }

    if (
      paymentMethod === "CASH" &&
      (!paidDate ||
        Number.isNaN(new Date(`${paidDate}T00:00:00Z`).getTime()))
    ) {
      nextErrors.date = "Vui lòng chọn ngày đóng hợp lệ.";
    }

    if (advanceChecked && validAdvanceCount === 0 && selectedDebtFees.length === 0) {
      nextErrors.fees = "Vui lòng nhập số năm đóng trước.";
    } else if (
      (selectedDebtFees.length === 0 && selectedAdvanceFees.length === 0) ||
      total <= 0
    ) {
      nextErrors.fees = "Vui lòng chọn năm hội phí cần đóng.";
    }

    setErrors(nextErrors);

    if (
      Object.keys(nextErrors).length > 0 ||
      !customer ||
      (selectedDebtFees.length === 0 && selectedAdvanceFees.length === 0)
    ) {
      return;
    }

    if (paymentMethod === "VIETQR") {
      const allYears = Array.from(
        new Set([
          ...selectedDebtFees.map((f) => f.year),
          ...selectedAdvanceFees.map((f) => f.year),
        ]),
      ).sort((a, b) => a - b);

      await createQrSession(customer.loginCode, allYears);
      return;
    }

    const isoPaidDate = new Date(`${paidDate}T00:00:00Z`).toISOString();
    const trimmedNote = content.trim();

    const payments: PaymentRequest[] = selectedDebtFees.map((fee) => ({
      year: fee.year,
      loginCode: customer.loginCode,
      paymentAmount: getFeeAmount(fee),
      paymentDate: isoPaidDate,
      paymentNote: trimmedNote,
    }));

    const advancePayload: AdvancePaymentRequest | undefined =
      selectedAdvanceFees.length > 0
        ? {
            loginCode: customer.loginCode,
            years: selectedAdvanceFees.map((fee) => fee.year),
            numberOfYears: selectedAdvanceFees.length,
            paymentDate: isoPaidDate,
            paymentNote: trimmedNote || undefined,
          }
        : undefined;

    try {
      setIsSubmitting(true);
      await onSubmit(payments, advancePayload);
    } catch (error) {
      const succeededYears =
        error &&
        typeof error === "object" &&
        "succeededYears" in error &&
        Array.isArray((error as { succeededYears?: unknown }).succeededYears)
          ? (error as { succeededYears: number[] }).succeededYears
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

  const handleRegenerateQr = () => {
    if (!qrOrder?.loginCode || !qrOrder.targetYears?.length) return;
    void createQrSession(qrOrder.loginCode, qrOrder.targetYears);
  };

  const handleBackToForm = () => {
    if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
    setQrOrder(null);
    setQrStatus(null);
    notifiedPaidRef.current = false;
  };

  const handleFinishPaid = () => {
    if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
    onClose();
  };

  const isDirty = Boolean(
    !qrOrder &&
      (customer ||
        paidDate ||
        content.trim() ||
        selectedYears.length > 0 ||
        advanceChecked),
  );
  const { requestCancel, cancelModal } = useUnsavedCancel({
    isDirty,
    onConfirmCancel: onClose,
    portal: false,
  });

  const handleClose = () => {
    if (qrOrder) {
      if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
      onClose();
      return;
    }
    if (!isSubmitting) {
      requestCancel();
    }
  };

  if (qrOrder) {
    const qrAmount = Number(qrStatus?.expectedAmount ?? qrOrder.amount ?? 0);
    const qrYears = (qrStatus?.targetYears ?? qrOrder.targetYears ?? []).join(
      ", ",
    );

    return (
      <MembershipFeeDialog
        open
        title="Thanh toán hội phí qua VietQR"
        variant="add"
        mobileSheet={isMobile}
        onClose={handleClose}
        footer={
          effectiveQrStatus === "Paid" ? (
            <Button text="Hoàn tất" onClick={handleFinishPaid} />
          ) : effectiveQrStatus === "Expired" ? (
            <>
              <Button text="Đóng" primary={false} onClick={handleClose} />
              <Button
                text="Tạo mã QR mới"
                className={styles.wideButton}
                loading={isSubmitting}
                onClick={handleRegenerateQr}
              />
            </>
          ) : (
            <>
              <Button
                text="Đổi hình thức"
                className={styles.wideButton}
                primary={false}
                onClick={handleBackToForm}
              />
              <Button text="Đóng" primary={false} onClick={handleClose} />
            </>
          )
        }
      >
        <div className={styles.vietqrLayout}>
          <div className={styles.vietqrQrCard}>
            {qrOrder.qrImageUrl && (
              <img
                src={qrOrder.qrImageUrl}
                alt={qrOrder.orderCode || "VietQR"}
                className={styles.vietqrImage}
              />
            )}
            <span className={styles.vietqrCountdown}>
              {effectiveQrStatus === "Expired"
                ? "Mã QR đã hết hạn"
                : `Thời gian còn lại: ${formatCountdown(countdownSeconds)}`}
            </span>
          </div>

          <div className={styles.vietqrInfoCard}>
            <div className={styles.vietqrRows}>
              <div className={styles.vietqrRow}>
                <span className={styles.vietqrRowLabel}>Hội viên</span>
                <span className={styles.vietqrRowValue}>
                  {qrOrder.memberName || qrOrder.loginCode}
                </span>
              </div>
              <div className={styles.vietqrRow}>
                <span className={styles.vietqrRowLabel}>Các năm thanh toán</span>
                <span className={styles.vietqrRowValue}>{qrYears || "—"}</span>
              </div>
              <div className={styles.vietqrRow}>
                <span className={styles.vietqrRowLabel}>Ngân hàng</span>
                <span className={styles.vietqrRowValue}>
                  {qrOrder.bankShortName || qrOrder.bankBin || "—"}
                </span>
              </div>
              <div className={styles.vietqrRow}>
                <span className={styles.vietqrRowLabel}>Số tài khoản</span>
                <span className={styles.vietqrRowValueWrap}>
                  <span className={styles.vietqrRowValue}>
                    {qrOrder.accountNumber || "—"}
                  </span>
                  {qrOrder.accountNumber && (
                    <button
                      type="button"
                      className={styles.vietqrCopyBtn}
                      onClick={() =>
                        void handleCopyText("account", qrOrder.accountNumber)
                      }
                    >
                      {copiedKey === "account" ? "Đã chép" : "Copy"}
                    </button>
                  )}
                </span>
              </div>
              <div className={styles.vietqrRow}>
                <span className={styles.vietqrRowLabel}>Chủ tài khoản</span>
                <span className={styles.vietqrRowValue}>
                  {qrOrder.accountName || "—"}
                </span>
              </div>
              <div className={styles.vietqrRow}>
                <span className={styles.vietqrRowLabel}>Số tiền</span>
                <span className={styles.vietqrRowValueWrap}>
                  <span className={styles.vietqrRowValue}>
                    {formatAmount(qrAmount)} đ
                  </span>
                  <button
                    type="button"
                    className={styles.vietqrCopyBtn}
                    onClick={() =>
                      void handleCopyText("amount", String(qrAmount))
                    }
                  >
                    {copiedKey === "amount" ? "Đã chép" : "Copy"}
                  </button>
                </span>
              </div>
              <div className={styles.vietqrRow}>
                <span className={styles.vietqrRowLabel}>
                  Nội dung chuyển khoản
                </span>
                <span className={styles.vietqrRowValueWrap}>
                  <span className={styles.vietqrRowValue}>
                    {qrOrder.transferContent || qrOrder.orderCode || "—"}
                  </span>
                  {(qrOrder.transferContent || qrOrder.orderCode) && (
                    <button
                      type="button"
                      className={styles.vietqrCopyBtn}
                      onClick={() =>
                        void handleCopyText(
                          "content",
                          qrOrder.transferContent || qrOrder.orderCode,
                        )
                      }
                    >
                      {copiedKey === "content" ? "Đã chép" : "Copy"}
                    </button>
                  )}
                </span>
              </div>
            </div>

            <div className={styles.vietqrHintBox}>
              Vui lòng giữ nguyên số tiền và nội dung chuyển khoản để hệ thống tự
              xác nhận.
            </div>

            {effectiveQrStatus === "Pending" && (
              <div
                className={`${styles.vietqrBanner} ${styles.vietqrBannerPending}`}
                role="status"
              >
                <LoadingState
                  variant="inline"
                  size="sm"
                  text="Đang chờ xác nhận từ ngân hàng..."
                />
              </div>
            )}

            {effectiveQrStatus === "PartialPaid" && (
              <div
                className={`${styles.vietqrBanner} ${styles.vietqrBannerPartial}`}
                role="status"
              >
                <span>
                  Đã nhận{" "}
                  {formatAmount(Number(qrStatus?.paidAmount ?? 0))} đ /{" "}
                  {formatAmount(Number(qrStatus?.expectedAmount ?? qrAmount))}{" "}
                  đ. Còn thiếu{" "}
                  {formatAmount(Number(qrStatus?.remainingAmount ?? 0))} đ — vui
                  lòng chuyển bổ sung đúng nội dung{" "}
                  <strong>{qrOrder.orderCode}</strong>.
                </span>
              </div>
            )}

            {effectiveQrStatus === "Paid" && (
              <div
                className={`${styles.vietqrBanner} ${styles.vietqrBannerPaid}`}
                role="status"
              >
                <span>
                  Đã thanh toán thành công
                  {qrStatus?.referenceCode
                    ? ` · Mã GD ngân hàng: ${qrStatus.referenceCode}`
                    : ""}
                  . Biên nhận đã được ghi nhận vào hệ thống.
                </span>
              </div>
            )}

            {effectiveQrStatus === "Expired" && (
              <div
                className={`${styles.vietqrBanner} ${styles.vietqrBannerExpired}`}
                role="alert"
              >
                <span>
                  Mã QR đã hết hạn. Vui lòng tạo mã QR mới để tiếp tục thanh
                  toán.
                </span>
              </div>
            )}
          </div>
        </div>
      </MembershipFeeDialog>
    );
  }

  return (
    <MembershipFeeDialog
      open
      title="Thêm hội phí"
      variant="add"
      mobileSheet={isMobile}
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
            text={
              paymentMethod === "VIETQR" ? "Tạo mã QR thanh toán" : "Thêm"
            }
            className={paymentMethod === "VIETQR" ? styles.wideButton : ""}
            onClick={handleSubmit}
            loading={isSubmitting}
            disabled={isLoadingYears}
          />
        </>
      }
    >
      {cancelModal}
      <div className={styles.formGrid}>
        <div className={styles.column}>
          <div className={styles.field}>
            <MemberSelect
              memberType={6}
              label="Tên Khách hàng"
              required
              value={loginCode}
              selected={customer}
              readOnly={isSubmitting}
              placeholder="Chọn tên Khách hàng"
              className={styles.customerSelect}
              onChange={(member) => {
                setCustomer(member);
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
            <legend className={styles.label}>
              Hội phí{" "}
              <span className={styles.required} aria-hidden="true">
                *
              </span>
            </legend>

            {isLoadingYears && (
              <LoadingState
                variant="inline"
                size="sm"
                text="Đang tải danh sách năm chưa đóng..."
              />
            )}

            {!isLoadingYears && debtYears.length > 0 && (
              <>
                <Checkbox
                  label="Tất toán nợ"
                  checked={allDebtSelected}
                  onChange={(event) =>
                    handleToggleAllDebt(event.target.checked)
                  }
                />
                <div className={styles.debtYears}>
                  {debtYears.map((fee) => (
                    <Checkbox
                      key={fee.year}
                      label={`Năm ${fee.year} ${formatAmount(getFeeAmount(fee))}đ${fee.includesJoiningFee ? " (Gồm 1.000.000đ lệ phí gia nhập)" : ""}`}
                      checked={selectedYears.includes(fee.year)}
                      onChange={(event) =>
                        handleYearChange(fee.year, event.target.checked)
                      }
                    />
                  ))}
                </div>
              </>
            )}

            {!isLoadingYears && advanceYears.length > 0 && (
              <>
                <Checkbox
                  label="Đóng trước"
                  checked={advanceChecked}
                  onChange={(event) => {
                    setAdvanceChecked(event.target.checked);
                    clearError("fees");
                  }}
                />
                <div className={styles.advance}>
                  <span>Chọn số năm:</span>
                  <input
                    type="number"
                    min={1}
                    max={advanceYears.length}
                    value={advanceYearCount}
                    placeholder="0"
                    aria-label="Số năm đóng trước"
                    className={styles.yearInput}
                    onChange={(event) => {
                      const raw = event.target.value.trim();
                      if (raw === "") {
                        setAdvanceYearCount("");
                        clearError("fees");
                        return;
                      }
                      const parsed = Math.floor(Number(raw));
                      if (!Number.isFinite(parsed) || parsed < 0) return;
                      if (parsed === 0) {
                        setAdvanceYearCount("");
                        return;
                      }
                      const clamped = Math.min(parsed, advanceYears.length);
                      setAdvanceYearCount(String(clamped));
                      if (!advanceChecked) setAdvanceChecked(true);
                      clearError("fees");
                    }}
                  />
                  <span>năm</span>
                  <div className={styles.advanceAmount}>
                    <span>=</span>
                    <output
                      className={styles.moneyValue}
                      aria-label="Số tiền đóng trước"
                    >
                      {formatAmount(advancePreviewAmount)}đ
                    </output>
                  </div>
                </div>
              </>
            )}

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
          {paymentMethod === "CASH" ? (
            <>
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
            </>
          ) : (
            <div className={styles.vietqrHintBox}>
              Ngày thanh toán, nội dung đối soát (<code>HCAPAY...</code>) và tài
              khoản nhận sẽ được hệ thống tự động ghi nhận ngay khi ngân hàng
              xác nhận chuyển khoản.
            </div>
          )}

          <div className={styles.paymentMethodGroup}>
            <Radio
              name="paymentMethod"
              label="Hình thức thanh toán"
              options={PAYMENT_METHOD_OPTIONS}
              value={paymentMethod}
              readOnly={isSubmitting}
              onChange={(next) => {
                setPaymentMethod(next as PaymentMethod);
                clearError("date");
              }}
            />
          </div>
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
