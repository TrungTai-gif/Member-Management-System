import Button from "../../components/Button/Button";
import Status from "../../components/Status/Status";
import Table from "../../components/Table/Table";
import type { TableColumn } from "../../components/Table/Table";
import { formatMembershipFeeAmount, getMembershipFeeYears, membershipFeeStatusLabels } from "../../data/membership-fee.mock";
import type { MembershipFeeRecord, MembershipFeeYear } from "../../types/typesMembershipFee";
import MembershipFeeDialog from "./MembershipFeeDialog";
import styles from "./MembershipFeeModal.module.css";

type MembershipFeeDetailModalProps = {
  open: boolean;
  customerId: string | null;
  records: MembershipFeeRecord[];
  onClose: () => void;
};

const columns: TableColumn<MembershipFeeYear>[] = [
  { key: "year", title: "Năm", dataIndex: "year", width: "25%" },
  { key: "amount", title: "Hội phí (VNĐ)", align: "right", width: "30%", render: (_, fee) => formatMembershipFeeAmount(fee.amount) },
  { key: "status", title: "Trạng thái", align: "right", render: (_, fee) => (
    <Status text={membershipFeeStatusLabels[fee.status]} status={fee.status === "pending" ? "warning" : "success"} className={styles.feeStatus} />
  ) },
];

const MembershipFeeDetailModal = ({ open, customerId, records, onClose }: MembershipFeeDetailModalProps) => (
  <MembershipFeeDialog
    open={open && customerId !== null}
    title="Chi tiết hội phí"
    variant="detail"
    onClose={onClose}
    footer={<Button text="Đóng" primary={false} onClick={onClose} />}
  >
    <Table columns={columns} data={customerId ? getMembershipFeeYears(records, customerId) : []} rowKey="year" className={styles.detailTable} />
  </MembershipFeeDialog>
);

export default MembershipFeeDetailModal;
