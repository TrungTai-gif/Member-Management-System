import React, { useMemo, useState, useSyncExternalStore } from "react";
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
} from "../../../data/customer-history.mock";
import {
  partnerExists,
  getFeeRecords as getPartnerFeeRecords,
} from "../../../data/partner-history.mock";
import {
  getMembershipFeeSnapshot,
  subscribeMembershipFees,
} from "../../../data/membership-fee.mock";
import type { MembershipFeeRecord } from "../../../types/typesMembershipFee";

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

const downloadFeeAttachment = (file: File) => {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  try {
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
};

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
      record.attachments?.length ? (
        <>
          {record.attachments.map((file, index) => (
            <React.Fragment
              key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
            >
              {index > 0 && ", "}
              <button
                type="button"
                className={styles.note}
                onClick={() => downloadFeeAttachment(file)}
              >
                {file.name}
              </button>
            </React.Fragment>
          ))}
        </>
      ) : record.note ? (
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
  loginCode?: string,
  feeRecords: MembershipFeeRecord[] = getMembershipFeeSnapshot()
): FeeData => {
  switch (variant) {
    case "committee": {
      const member = getMemberSummaryForMember(loginCode, feeRecords);
      return {
        found: Boolean(member),
        member: member ?? undefined,
        records: getFeeHistoryForMember(loginCode, feeRecords),
        listPath: "/customers",
        notFoundText: "Không tìm thấy hội viên.",
      };
    }
    case "enterprise":
    case "individual": {
      const found = customerExists(variant, loginCode);
      return {
        found,
        records: found && loginCode ? getCustomerFeeRecords(loginCode) : [],
        listPath: `/customers/${variant}`,
        notFoundText: `Không tìm thấy khách hàng với mã "${loginCode}".`,
      };
    }
    case "partner": {
      const found = partnerExists(loginCode);
      return {
        found,
        records: found && loginCode ? getPartnerFeeRecords(loginCode) : [],
        listPath: "/customers/partners",
        notFoundText: `Không tìm thấy đối tác với mã "${loginCode}".`,
      };
    }
  }
};

/* Trang lịch sử đóng hội phí dùng chung cho hội viên, khách hàng và đối tác. */
const FeeHistory: React.FC<FeeHistoryProps> = ({ variant }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isCommittee = variant === "committee";

  const [selectedYear, setSelectedYear] = useState("all");
  const [keyword, setKeyword] = useState("");

  const feeSnapshot = useSyncExternalStore(
    subscribeMembershipFees,
    getMembershipFeeSnapshot
  );
  const data = useMemo(
    () => resolveFeeData(variant, id, feeSnapshot),
    [variant, id, feeSnapshot]
  );
  const yearOptions = useMemo(
    () =>
      isCommittee
        ? [
            YEAR_OPTIONS[0],
            ...Array.from(new Set(data.records.map((record) => record.year)))
              .sort((left, right) => Number(right) - Number(left))
              .map((year) => ({ label: year, value: year })),
          ]
        : YEAR_OPTIONS,
    [isCommittee, data.records]
  );
  const activeYear = yearOptions.some((option) => option.value === selectedYear)
    ? selectedYear
    : "all";

  // Filter hiển thị trực tiếp chuỗi nên dùng label, state vẫn giữ value.
  const yearLabels = useMemo(
    () => yearOptions.map((o) => o.label),
    [yearOptions]
  );
  const selectedYearLabel =
    yearOptions.find((o) => o.value === activeYear)?.label ?? yearLabels[0];

  const handleYearChange = (label: string) => {
    const option = yearOptions.find((o) => o.label === label);
    setSelectedYear(option?.value ?? "all");
  };

  const filteredRecords = useMemo<FeeRow[]>(() => {
    const query = isCommittee ? normalizeText(keyword) : "";

    return data.records
      .filter((record) => {
        const yearMatches = activeYear === "all" || record.year === activeYear;
        const keywordMatches =
          !query ||
          searchFields.some((field) =>
            normalizeText(String(record[field] ?? "")).includes(query)
          );

        return yearMatches && keywordMatches;
      })
      .map((record) => ({
        ...record,
        amountLabel:
          record.amount === null ? null : formatAmount(record.amount),
      }));
  }, [data.records, keyword, activeYear, isCommittee]);

  // Tổng hội phí đã đóng: tính trên toàn bộ các năm, chỉ tính khoản hoàn thành.
  const totalPaid = useMemo(
    () =>
      data.records
        .filter((record) => record.status.type === "success")
        .reduce((sum, record) => sum + (record.amount ?? 0), 0),
    [data.records]
  );

  if (!data.found) {
    return (
      <div className={styles.notFound}>
        <div className={styles.notFoundCard}>
          <p className={styles.notFoundText}>{data.notFoundText}</p>
          {data.listPath && (
            <Button
              className={styles.backButton}
              text="Quay lại danh sách"
              onClick={() => navigate(data.listPath!)}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {data.member ? (
          <section className={styles.memberCard}>
            <div className={styles.memberInfo}>
              <div className={styles.memberMain}>
                <span className={styles.code}>{data.member.code}</span>
                <span className={styles.name}>{data.member.name}</span>
                <span className={styles.role}>{data.member.role}</span>
              </div>
              <div className={styles.memberStatus}>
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
