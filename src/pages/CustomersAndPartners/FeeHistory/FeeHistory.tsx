import React, { useMemo } from "react";
import { useParams } from "react-router-dom";
import styles from "./FeeHistory.module.css";
import Filter from "../../../components/Filter/Filter";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../../../components/ResponsiveToolbar/ResponsiveToolbar";
import Search from "../../../components/Search/Search";
import Status from "../../../components/Status/Status";
import Button from "../../../components/Button/Button";
import LoadingState from "../../../components/LoadingState/LoadingState";
import Table, { type TableColumn } from "../../../components/Table/Table";
import { normalizeText } from "../../../utils/search";
import { useTableParams } from "../../../hooks/useTableParams";
import { useSafeBack } from "../../../hooks/useSafeBack";
import {
  useFeeHistory,
  type FeeHistoryVariant,
  type FeeRecord,
  type FeeStatus,
} from "../../../hooks/useFeeHistory";

export type { FeeRecord, FeeStatus };

type FeeRow = FeeRecord & { amountLabel: string | null };

type FeeHistoryProps = {
  variant: FeeHistoryVariant;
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

const renderFeeNote = (record: FeeRow) => {
  if (record.attachments?.length) {
    return (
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
    );
  }

  if (record.attachmentUrl) {
    return (
      <a
        className={styles.note}
        href={record.attachmentUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        {record.note || "Tài liệu đính kèm"}
      </a>
    );
  }

  return record.note ? <span>{record.note}</span> : null;
};

const columns: TableColumn<FeeRow>[] = [
  {
    key: "year",
    title: "Năm",
    dataIndex: "year",
    width: columnWidth(100),
    align: "center",
  },
  {
    key: "paidDate",
    title: "Ngày đóng hội phí",
    dataIndex: "paidDate",
    width: columnWidth(180),
    align: "center",
  },
  {
    key: "amount",
    title: "Số tiền (VNĐ)",
    dataIndex: "amountLabel",
    align: "right",
  },
  {
    key: "content",
    title: "Nội dung",
    dataIndex: "content",
    hideOnTablet: true,
  },
  {
    key: "recipient",
    title: "Người nhận",
    dataIndex: "recipient",
    hideOnTablet: true,
  },
  {
    key: "status",
    title: "Tình trạng",
    width: columnWidth(200),
    render: (_value, record) => (
      <Status text={record.status.label} status={record.status.type} />
    ),
  },
  {
    key: "note",
    title: "Ghi chú",
    dataIndex: "note",
    width: columnWidth(200),
    hideOnTablet: true,
    render: (_value, record) => renderFeeNote(record),
  },
];

/* Trang lịch sử đóng hội phí dùng chung cho hội viên, khách hàng và đối tác. */
const FeeHistory: React.FC<FeeHistoryProps> = ({ variant }) => {
  const { id } = useParams<{ id: string }>();

  const { search, searchInput, setSearchInput, filters, setFilter } =
    useTableParams({
      defaultFilters: {
        year: "",
      },
    });

  const { memberRequest, feeRecords, retry } = useFeeHistory(id, variant);

  const listPath = useMemo(() => {
    switch (variant) {
      case "committee":
        return "/customers";
      case "enterprise":
        return "/customers/enterprise";
      case "individual":
        return "/customers/individual";
      case "partner":
        return "/customers/partners";
    }
  }, [variant]);

  const goBack = useSafeBack(listPath);

  const notFoundText = useMemo(() => {
    switch (variant) {
      case "committee":
        return "Không tìm thấy hội viên.";
      case "partner":
        return "Không tìm thấy đối tác.";
      default:
        return `Không tìm thấy khách hàng với mã "${id}".`;
    }
  }, [variant, id]);

  const yearOptions = useMemo(() => {
    const yearsFromRecords = Array.from(
      new Set(feeRecords.map((record) => record.year)),
    ).sort((left, right) => Number(right) - Number(left));

    return [
      { label: "Tất cả", value: "" },
      ...yearsFromRecords.map((year) => ({ label: year, value: year })),
    ];
  }, [feeRecords]);

  const activeYear = yearOptions.some((option) => option.value === filters.year)
    ? filters.year
    : "";

  const filteredRecords = useMemo<FeeRow[]>(() => {
    const query = normalizeText(search);

    return feeRecords
      .filter((record) => {
        const yearMatches = !activeYear || record.year === activeYear;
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
  }, [feeRecords, search, activeYear]);

  // Tổng hội phí đã đóng: tính trên toàn bộ các năm, chỉ tính khoản hoàn thành.
  const totalPaid = useMemo(
    () =>
      feeRecords
        .filter((record) => record.status.type === "success")
        .reduce((sum, record) => sum + (record.amount ?? 0), 0),
    [feeRecords],
  );

  const memberLoading =
    memberRequest.id !== id || memberRequest.status === "loading";
  const memberFailed =
    memberRequest.id === id && memberRequest.status === "error";
  const memberNotFound =
    memberRequest.id === id && memberRequest.status === "notFound";

  if (memberLoading || memberFailed || memberNotFound) {
    return (
      <div className={styles.page}>
        <section
          className={
            memberLoading ? styles.card : `${styles.card} not-found-card`
          }
          aria-busy={memberLoading}
        >
          <h1 className="h1">Lịch sử đóng hội phí</h1>
          {memberLoading ? (
            <LoadingState text="Đang tải thông tin hội viên..." />
          ) : (
            <>
              <p
                className="not-found-message"
                role={memberFailed ? "alert" : "status"}
              >
                {memberFailed
                  ? "Không thể tải thông tin hội viên. Vui lòng thử lại."
                  : notFoundText}
              </p>
              <div className="not-found-actions">
                <Button
                  text={memberFailed ? "Thử lại" : "Quay lại danh sách"}
                  primary={false}
                  onClick={() => (memberFailed ? retry() : goBack(listPath))}
                />
              </div>
            </>
          )}
        </section>
      </div>
    );
  }

  const activeFilters: ActiveFilterChip[] = activeYear
    ? [
        {
          key: "year",
          label: "Năm",
          valueLabel: activeYear,
          onRemove: () => setFilter("year", ""),
        },
      ]
    : [];

  return (
    <div className={styles.page}>
      <section className={`${styles.card} mobile-form-surface`}>
        <h1 className="h1">Lịch sử đóng hội phí</h1>
        {memberRequest.member && (
          <section className={styles.member} aria-label="Thông tin hội viên">
            <div className={styles.memberRow}>
              <span>Tên thành viên</span>
              <strong title={memberRequest.member.name}>
                {memberRequest.member.name || "-"}
              </strong>
            </div>
            <div className={styles.memberRow}>
              <span>Email</span>
              <strong title={memberRequest.member.email}>
                {memberRequest.member.email || "-"}
              </strong>
            </div>
            <div className={`${styles.memberRow} ${styles.memberRowStatus}`}>
              <span>Tình trạng hoạt động</span>
              <div className={styles.memberStatusValue}>
                <Status
                  text={memberRequest.member.activityStatus.label}
                  status={memberRequest.member.activityStatus.type}
                />
              </div>
            </div>
            <div className={styles.memberRow}>
              <span>Tổng hội phí đã đóng</span>
              <strong>{formatAmount(totalPaid)} VNĐ</strong>
            </div>
          </section>
        )}

        <ResponsiveToolbar
          tabletLayout="single"
          className={styles.filterRow}
          activeFilters={activeFilters}
          onClearFilters={() => setFilter("year", "")}
          filters={
            <Filter
              className={styles.year}
              label="Năm"
              options={yearOptions}
              value={activeYear}
              onChange={(val) => setFilter("year", val)}
            />
          }
          search={
            <Search
              className={styles.search}
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Từ khóa"
            />
          }
        />

        <Table
          className={styles.table}
          columns={columns}
          data={filteredRecords}
          rowKey="id"
          renderExpandedRow={(record) => {
            const noteNode = renderFeeNote(record);
            return (
              <div className={styles.detailGrid}>
                <div className={`${styles.detailItem} ${styles.detailFull}`}>
                  <span className={styles.detailLabel}>Nội dung</span>
                  <span className={styles.detailValue}>
                    {record.content || "--"}
                  </span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Người nhận</span>
                  <span className={styles.detailValue}>
                    {record.recipient || "--"}
                  </span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>
                    Ghi chú / Tệp đính kèm
                  </span>
                  <span className={styles.detailValue}>
                    {noteNode ?? "--"}
                  </span>
                </div>
              </div>
            );
          }}
        />

        <div className={`${styles.actions} mobile-sticky-pill`}>
          <Button
            text="Đóng"
            primary={false}
            onClick={() => goBack(listPath)}
          />
        </div>
      </section>
    </div>
  );
};

export default FeeHistory;
