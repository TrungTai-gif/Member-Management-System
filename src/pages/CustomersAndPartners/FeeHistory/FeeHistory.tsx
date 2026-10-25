import React, { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./FeeHistory.module.css";
import Filter from "../../../components/Filter/Filter";
import Search from "../../../components/Search/Search";
import Status from "../../../components/Status/Status";
import Button from "../../../components/Button/Button";
import Table, { type TableColumn } from "../../../components/Table/Table";
import sponsorTotalIcon from "../../../assets/icons/sponsor-total.svg";
import { normalizeText } from "../../../utils/search";
import {
  getFeeHistoryForMember,
  getMemberSummaryForMember,
  YEAR_OPTIONS,
  type FeeRecord,
} from "../../../data/committee-fee.mock";
import {
  customerExists,
  getFeeRecords as getCustomerFeeRecords,
  type CustomerType,
} from "../../../data/customer-history.mock";
import {
  partnerExists,
  getFeeRecords as getPartnerFeeRecords,
} from "../../../data/partner-history.mock";

type FeeRow = FeeRecord & { amountLabel: string | null };

type MemberSummary = NonNullable<ReturnType<typeof getMemberSummaryForMember>>;

type FeeHistoryProps = {
  variant: "committee" | "enterprise" | "individual" | "partner";
};

type FeeData = {
  found: boolean;
  records: FeeRecord[];
  member?: MemberSummary; // chỉ có ở committee
  listPath?: string; // trang quay về khi không tìm thấy
  notFoundText: string;
};

const searchFields: Array<keyof FeeRecord> = [
  "year",
  "paidDate",
  "amount",
  "content",
  "recipient",
  "note",
];

/* Định dạng số tiền theo tiếng Việt. */
const formatAmount = (value: number) => value.toLocaleString("vi-VN");

/* Co giãn các cột cố định theo hệ số thiết kế. */
const columnWidth = (value: number) => `calc(${value}px * var(--s))`;

const columns: TableColumn<FeeRow>[] = [
  {
    key: "year",
    title: "Năm",
    dataIndex: "year",
    width: columnWidth(139),
    align: "center",
  },
  {
    key: "paidDate",
    title: "Ngày đóng hội phí",
    dataIndex: "paidDate",
    width: columnWidth(206),
    align: "center",
  },
  {
    key: "amount",
    title: "Số tiền phải đóng (VNĐ)",
    dataIndex: "amountLabel",
    align: "right",
  },
  { key: "content", title: "Nội dung", dataIndex: "content" },
  { key: "recipient", title: "Người nhận", dataIndex: "recipient" },
  {
    key: "status",
    title: "Tình trạng",
    width: columnWidth(220),
    render: (_value, record) => (
      <Status text={record.status.label} status={record.status.type} />
    ),
  },
  {
    key: "note",
    title: "Ghi chú",
    dataIndex: "note",
    width: columnWidth(224),
    render: (_value, record) =>
      record.note ? (
        <a
          className={styles.note}
          href={record.attachmentUrl ?? `/attachments/${record.id}.pdf`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {record.note}
        </a>
      ) : null,
  },
];

/* Lấy dữ liệu theo từng loại trang, trả về một cấu trúc chung. */
const resolveFeeData = (
  variant: FeeHistoryProps["variant"],
  id?: string,
): FeeData => {
  switch (variant) {
    case "committee": {
      const member = getMemberSummaryForMember(id);
      return {
        found: Boolean(member),
        member: member ?? undefined,
        records: getFeeHistoryForMember(id),
        listPath: "/customers",
        notFoundText: "Không tìm thấy hội viên.",
      };
    }
    case "enterprise":
    case "individual": {
      const found = customerExists(variant, id);
      return {
        found,
        records: found && id ? getCustomerFeeRecords(id) : [],
        listPath: `/customers/${variant}`,
        notFoundText: `Không tìm thấy khách hàng với mã "${id}".`,
      };
    }
    case "partner": {
      const found = partnerExists(id);
      return {
        found,
        records: found && id ? getPartnerFeeRecords(id) : [],
        listPath: "/customers/partners",
        notFoundText: `Không tìm thấy đối tác với mã "${id}".`,
      };
    }
  }
};

/* Trang lịch sử đóng hội phí dùng chung cho hội viên, khách hàng và đối tác. */
const FeeHistory: React.FC<FeeHistoryProps> = ({ variant }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isCommittee = variant === "committee";

  const [selectedYear, setSelectedYear] = useState("all");
  const [keyword, setKeyword] = useState("");

  const data = useMemo(() => resolveFeeData(variant, id), [variant, id]);

  // Filter hiển thị trực tiếp chuỗi nên dùng label, state vẫn giữ value.
  const yearLabels = useMemo(() => YEAR_OPTIONS.map((o) => o.label), []);
  const selectedYearLabel =
    YEAR_OPTIONS.find((o) => o.value === selectedYear)?.label ?? yearLabels[0];

  const handleYearChange = (label: string) => {
    const option = YEAR_OPTIONS.find((o) => o.label === label);
    setSelectedYear(option?.value ?? "all");
  };

  const filteredRecords = useMemo<FeeRow[]>(() => {
    const query = isCommittee ? normalizeText(keyword) : "";

    return data.records
      .filter((record) => {
        const yearMatches =
          selectedYear === "all" || record.year === selectedYear;
        const keywordMatches =
          !query ||
          searchFields.some((field) =>
            normalizeText(String(record[field] ?? "")).includes(query),
          );

        return yearMatches && keywordMatches;
      })
      .map((record) => ({
        ...record,
        amountLabel:
          record.amount === null ? null : formatAmount(record.amount),
      }));
  }, [data.records, keyword, selectedYear, isCommittee]);

  // Tổng hội phí đã đóng: tính trên toàn bộ các năm, chỉ tính khoản hoàn thành.
  const totalPaid = useMemo(
    () =>
      data.member?.totalPaid ??
      data.records
        .filter((r) => r.status.type === "success")
        .reduce((sum, r) => sum + (r.amount ?? 0), 0),
    [data.member, data.records],
  );

  if (!data.found) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <h1 className="h1">Lịch sử đóng hội phí</h1>
          <p className={styles.empty}>{data.notFoundText}</p>
          {data.listPath && (
            <div className={styles.actions}>
              <Button
                text="Hủy"
                primary={false}
                hover
                onClick={() => navigate(data.listPath!)}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1 className="h1">Lịch sử đóng hội phí</h1>

        {data.member ? (
          <section className={styles.member} aria-label="Thông tin hội viên">
            <div className={styles.memberRow}>
              <span>Tên thành viên</span>
              <strong>{data.member.name}</strong>
            </div>
            <div className={styles.memberRow}>
              <span>Email</span>
              <strong>{data.member.email}</strong>
            </div>
            <div className={`${styles.memberRow} ${styles.memberRowStatus}`}>
              <span>Tình trạng hoạt động</span>
              <div className={styles.memberStatusValue}>
                <Status
                  text={data.member.activityStatus.label}
                  status={data.member.activityStatus.type}
                />
              </div>
            </div>
            <div className={styles.memberRow}>
              <span>Tổng hội phí đã đóng</span>
              <strong>{formatAmount(totalPaid)} VNĐ</strong>
            </div>
          </section>
        ) : (
          <div className={styles.total}>
            <img className={styles.totalIcon} src={sponsorTotalIcon} alt="" />
            <div className={styles.totalText}>
              <p className={styles.totalLabel}>Tổng hội phí đã đóng</p>
              <p className={styles.totalValue}>{formatAmount(totalPaid)} VNĐ</p>
            </div>
          </div>
        )}

        <div className={styles.filterRow}>
          <Filter
            className={styles.year}
            label="Năm"
            filters={yearLabels}
            value={selectedYearLabel}
            onChange={handleYearChange}
          />

          {isCommittee && (
            <Search
              className={styles.search}
              value={keyword}
              onChange={setKeyword}
              placeholder="Từ khóa"
            />
          )}
        </div>

        <Table
          className={styles.table}
          columns={columns}
          data={filteredRecords}
          rowKey="id"
        />
      </div>
    </div>
  );
};

export default FeeHistory;
