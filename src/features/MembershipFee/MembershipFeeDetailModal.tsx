import { useEffect, useState } from "react";
import Button from "../../components/Button/Button";
import Status from "../../components/Status/Status";
import Table from "../../components/Table/Table";
import type { TableColumn } from "../../components/Table/Table";
import { getPaymentStatus } from "../../services/apiPayment";
import { getErrorMessage } from "../../utils/errorMessage";
import type { PaymentYearStatus } from "../../types/typesMembershipFee";
import { toast } from "../../utils/toast";
import MembershipFeeDialog from "./MembershipFeeDialog";
import styles from "./MembershipFeeModal.module.css";

type MembershipFeeDetailModalProps = {
  open: boolean;
  loginCode: string | null;
  onClose: () => void;
};

const formatAmount = (amount: number) => `${amount.toLocaleString("vi-VN")}đ`;

// Các cột thông tin hội phí theo năm.
const columns: TableColumn<PaymentYearStatus>[] = [
  {
    key: "year",
    title: "Năm",
    dataIndex: "year",
    width: "25%",
  },
  {
    key: "amount",
    title: "Hội phí (VNĐ)",
    align: "right",
    width: "30%",
    render: (_, fee) => formatAmount(fee.amountOfMoney),
  },
  {
    key: "status",
    title: "Trạng thái",
    align: "right",
    render: (_, fee) => (
      <Status
        text={fee.isPaid ? "Đã hoàn thành" : "Chưa hoàn thành"}
        status={fee.isPaid ? "success" : "warning"}
        className={styles.feeStatus}
      />
    ),
  },
];

// Modal hiển thị trạng thái đóng hội phí từng năm.
const MembershipFeeDetailModal = ({
  open,
  loginCode,
  onClose,
}: MembershipFeeDetailModalProps) => {
  const [fees, setFees] = useState<PaymentYearStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);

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

  return (
    <MembershipFeeDialog
      open={open && loginCode !== null}
      title="Chi tiết hội phí"
      variant="detail"
      onClose={onClose}
      footer={<Button text="Đóng" primary={false} onClick={onClose} />}
    >
      {isLoading ? (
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