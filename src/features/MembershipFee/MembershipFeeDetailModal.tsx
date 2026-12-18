import { useEffect, useMemo, useState } from "react";
import Button from "../../components/Button/Button";
import LoadingState from "../../components/LoadingState/LoadingState";
import MobileFormHero from "../../components/MobileForm/MobileFormHero";
import Status from "../../components/Status/Status";
import Table from "../../components/Table/Table";
import type { TableColumn } from "../../components/Table/Table";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermission } from "../../hooks/usePermission";
import { getPaymentStatus, sendSingleFeeReminder } from "../../services/apiPayment";
import { getErrorMessage } from "../../utils/errorMessage";
import type { PaymentYearStatus } from "../../types/typesMembershipFee";
import { toast } from "../../utils/toast";
import MembershipFeeDialog from "./MembershipFeeDialog";
import styles from "./MembershipFeeModal.module.css";

type MembershipFeeDetailModalProps = {
  open: boolean;
  loginCode: string | null;
  memberName?: string;
  isMemberActive?: boolean;
  isMemberDeleted?: boolean;
  onClose: () => void;
};

const formatAmount = (amount?: number | null) =>
  `${Number(amount ?? 0).toLocaleString("vi-VN")}đ`;

const getYearStatusBadge = (
  fee: PaymentYearStatus,
): { text: string; status: "success" | "warning" | "error" } => {
  if (fee.isPaid && fee.isAdvance) {
    return { text: "Đã đóng trước", status: "success" };
  }
  if (fee.isPaid) {
    return { text: "Đã hoàn thành", status: "success" };
  }
  if (fee.isAdvance) {
    return { text: "Chưa tới hạn", status: "warning" };
  }
  return { text: "Chưa hoàn thành", status: "error" };
};

const getYearAmounts = (fee: PaymentYearStatus) => {
  const total = Number(fee.amountOfMoney ?? 0);
  const paid = fee.paidAmount ?? (fee.isPaid ? total : 0);
  const remaining = fee.remainingAmount ?? (fee.isPaid ? 0 : total);
  return { total, paid, remaining };
};

// Các cột thông tin hội phí theo năm.
const columns: TableColumn<PaymentYearStatus>[] = [
  {
    key: "year",
    title: "Năm",
    dataIndex: "year",
    width: "22%",
  },
  {
    key: "amount",
    title: "Hội phí (VNĐ)",
    align: "right",
    width: "43%",
    render: (_, fee) => {
      const { total, paid, remaining } = getYearAmounts(fee);
      const isPartial = paid > 0 && remaining > 0;
      if (!isPartial && !fee.includesJoiningFee) {
        return formatAmount(total);
      }
      return (
        <div className={styles.desktopAmountCell}>
          <span className={styles.desktopAmountTotal}>
            {formatAmount(total)}
          </span>
          {fee.includesJoiningFee && (
            <span className={styles.desktopAmountNote}>Gồm phí gia nhập</span>
          )}
          {isPartial && (
            <span className={styles.desktopAmountBreakdown}>
              Đã đóng: {formatAmount(paid)} • Còn thiếu:{" "}
              <strong className={styles.feeAmountRemaining}>
                {formatAmount(remaining)}
              </strong>
            </span>
          )}
        </div>
      );
    },
  },
  {
    key: "status",
    title: "Trạng thái",
    align: "right",
    render: (_, fee) => {
      const badge = getYearStatusBadge(fee);
      return (
        <Status
          text={badge.text}
          status={badge.status}
          className={styles.feeStatus}
        />
      );
    },
  },
];

// Modal hiển thị trạng thái đóng hội phí từng năm.
const MembershipFeeDetailModal = ({
  open,
  loginCode,
  memberName,
  isMemberActive = true,
  isMemberDeleted = false,
  onClose,
}: MembershipFeeDetailModalProps) => {
  const isMobile = useIsMobile();
  const { hasPermission } = usePermission();
  const canRemindFee = hasPermission("8.2");
  const [fees, setFees] = useState<PaymentYearStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingReminder, setIsSendingReminder] = useState(false);

  const summary = useMemo(() => {
    let paid = 0;
    let unpaid = 0;
    fees.forEach((fee) => {
      const { paid: paidVal, remaining: remainingVal } = getYearAmounts(fee);
      paid += paidVal;
      if (!fee.isAdvance && remainingVal > 0) {
        unpaid += remainingVal;
      }
    });
    return { paid, unpaid };
  }, [fees]);

  // Lấy trạng thái đóng hội phí theo mã thành viên.
  useEffect(() => {
    if (!open || !loginCode) {
      setFees([]);
      return;
    }

    const controller = new AbortController();

    const fetchFeeDetails = async () => {
      try {
        setIsLoading(true);

        const data = await getPaymentStatus(loginCode, controller.signal);

        if (!controller.signal.aborted) {
          setFees(data);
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
            "Không thể tải chi tiết hội phí. Vui lòng thử lại!",
          ),
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    fetchFeeDetails();

    return () => controller.abort();
  }, [open, loginCode]);

  const handleSendReminder = async () => {
    if (!loginCode || isSendingReminder) return;
    setIsSendingReminder(true);
    try {
      const result = await sendSingleFeeReminder(loginCode);
      if (result.sent === false) {
        toast.error(
          result.message || "Không thể gửi email nhắc hội phí.",
        );
        return;
      }
      toast.success(
        result.message ||
          `Đã gửi email nhắc hội phí cho ${memberName || loginCode}.`,
      );
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Gửi email nhắc hội phí thất bại. Vui lòng thử lại!",
        ),
      );
    } finally {
      setIsSendingReminder(false);
    }
  };

  return (
    <MembershipFeeDialog
      open={open && loginCode !== null}
      title="Chi tiết hội phí"
      variant="detail"
      mobileSheet={isMobile}
      onClose={() => {
        if (!isSendingReminder) onClose();
      }}
      footer={
        <>
          <Button
            text="Đóng"
            primary={false}
            disabled={isSendingReminder}
            onClick={onClose}
          />
          {canRemindFee &&
            !isLoading &&
            summary.unpaid > 0 &&
            isMemberActive &&
            !isMemberDeleted && (
            <Button
              text="Nhắc hội phí"
              loading={isSendingReminder}
              className={styles.wideButton}
              onClick={() => void handleSendReminder()}
            />
          )}
        </>
      }
    >
      {isMobile ? (
        <div className={styles.mobileDetail}>
          <MobileFormHero
            name={memberName || loginCode || "Hội viên"}
            code={loginCode ?? undefined}
          />

          {!isLoading && fees.length > 0 && (
            <div className={styles.feeChipsRow}>
              <Status
                status="success"
                text={`Đã đóng: ${formatAmount(summary.paid)}`}
              />
              {summary.unpaid > 0 && (
                <Status
                  status="warning"
                  text={`Còn thiếu: ${formatAmount(summary.unpaid)}`}
                />
              )}
            </div>
          )}

          <h3 className={styles.feeSectionTitle}>
            Chi tiết đóng hội phí theo năm
          </h3>

          {isLoading ? (
            <LoadingState text="Đang tải chi tiết hội phí..." />
          ) : fees.length === 0 ? (
            <p className={styles.feeEmpty}>Chưa có dữ liệu hội phí.</p>
          ) : (
            <div className={styles.feeYearList}>
              {fees.map((fee) => {
                const badge = getYearStatusBadge(fee);
                const { total, paid, remaining } = getYearAmounts(fee);
                const isPartial = paid > 0 && remaining > 0;
                const amountLabel = isPartial
                  ? fee.includesJoiningFee
                    ? "Phải đóng (gồm phí gia nhập)"
                    : "Phải đóng"
                  : fee.includesJoiningFee
                    ? "Hội phí (gồm phí gia nhập)"
                    : "Hội phí (VNĐ)";
                return (
                  <article
                    key={fee.year}
                    aria-label={`Năm ${fee.year}`}
                    className={styles.feeYearCard}
                  >
                    <div className={styles.feeYearTop}>
                      <strong className={styles.feeYearLabel}>
                        Năm {fee.year}
                      </strong>
                      <Status
                        text={badge.text}
                        status={badge.status}
                        className={styles.feeStatus}
                      />
                    </div>
                    <div className={styles.feeYearBreakdown}>
                      <div className={styles.feeYearBottom}>
                        <span className={styles.feeAmountLabel}>
                          {amountLabel}
                        </span>
                        <strong className={styles.feeAmountValue}>
                          {formatAmount(total)}
                        </strong>
                      </div>
                      {isPartial && (
                        <>
                          <div className={styles.feeYearBottom}>
                            <span className={styles.feeAmountLabel}>
                              Đã đóng
                            </span>
                            <strong
                              className={`${styles.feeAmountValue} ${styles.feeAmountPaid}`}
                            >
                              {formatAmount(paid)}
                            </strong>
                          </div>
                          <div className={styles.feeYearBottom}>
                            <span className={styles.feeAmountLabel}>
                              Còn thiếu
                            </span>
                            <strong
                              className={`${styles.feeAmountValue} ${styles.feeAmountRemaining}`}
                            >
                              {formatAmount(remaining)}
                            </strong>
                          </div>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : isLoading ? (
        <Table
          columns={columns}
          data={[]}
          rowKey="year"
          loading
          className={styles.detailTable}
        />
      ) : (
        <Table
          columns={columns}
          data={fees}
          rowKey="year"
          className={styles.detailTable}
        />
      )}
    </MembershipFeeDialog>
  );
};

export default MembershipFeeDetailModal;