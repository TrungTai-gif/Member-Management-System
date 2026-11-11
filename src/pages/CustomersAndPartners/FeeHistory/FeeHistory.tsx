import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./FeeHistory.module.css";
import Filter from "../../../components/Filter/Filter";
import Search from "../../../components/Search/Search";
import Status from "../../../components/Status/Status";
import Button from "../../../components/Button/Button";
import Table, { type TableColumn } from "../../../components/Table/Table";
import sponsorTotalIcon from "../../../assets/icons/sponsor-total.svg";
import { normalizeText } from "../../../utils/search";
import { useTableParams } from "../../../hooks/useTableParams";
import {
  getFeeHistoryForMember,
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

import { getCommittee } from "../../../services/apiCommittee";

type FeeRow = FeeRecord & { amountLabel: string | null };

type MemberSummary = {
  name: string;
  email: string;
  activityStatus: { label: string; type: "success" | "error" };
};

type MemberRequest = {
  id?: string;
  status: "loading" | "ready" | "notFound" | "error";
  member?: MemberSummary;
};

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
  feeRecords: MembershipFeeRecord[] = getMembershipFeeSnapshot(),
  apiMember?: MemberSummary
): FeeData => {
  switch (variant) {
    case "committee": {
      const member = apiMember;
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

  const {
    search,
    searchInput,
    setSearchInput,
    filters,
    setFilter,
  } = useTableParams({
    defaultFilters: {
      year: "",
    },
  });

  const [memberRequest, setMemberRequest] = useState<MemberRequest>({ status: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!isCommittee) return;
    let active = true;
    setMemberRequest({ id, status: "loading" });

    const loadMember = async () => {
      if (!id) {
        setMemberRequest({ id, status: "notFound" });
        return;
      }
      try {
        const member = await getCommittee(id);
        if (!active) return;
        if (!member.loginCode) {
          setMemberRequest({ id, status: "notFound" });
          return;
        }
        setMemberRequest({
          id,
          status: "ready",
          member: {
            name: member.fullName,
            email: member.email,
            activityStatus: {
              label: member.activityStatus === "active" ? "Đang hoạt động" : "Ngưng hoạt động",
              type: member.activityStatus === "active" ? "success" : "error",
            },
          },
        });
      } catch {
        if (active) setMemberRequest({ id, status: "error" });
      }
    };

    void loadMember();
    return () => { active = false; };
  }, [id, isCommittee, retry]);

  const apiMember = memberRequest.id === id ? memberRequest.member : undefined;


  const feeSnapshot = useSyncExternalStore(
    subscribeMembershipFees,
    getMembershipFeeSnapshot
  );
  const data = useMemo(
    () => resolveFeeData(variant, id, feeSnapshot, apiMember),
    [variant, id, feeSnapshot, apiMember]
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
  const activeYear = yearOptions.some((option) => option.value === filters.year)
    ? filters.year
    : "";

  const filteredRecords = useMemo<FeeRow[]>(() => {
    const query = isCommittee ? normalizeText(search) : "";

    return data.records
      .filter((record) => {
        const yearMatches = !activeYear || record.year === activeYear;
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
  }, [data.records, search, activeYear, isCommittee]);

  // Tổng hội phí đã đóng: tính trên toàn bộ các năm, chỉ tính khoản hoàn thành.
  const totalPaid = useMemo(
    () =>
      data.records
        .filter((record) => record.status.type === "success")
        .reduce((sum, record) => sum + (record.amount ?? 0), 0),
    [data.records]
  );

  const memberLoading = isCommittee &&
    (memberRequest.id !== id || memberRequest.status === "loading");
  const memberFailed = isCommittee && memberRequest.id === id && memberRequest.status === "error";

  if (memberLoading || memberFailed || !data.found) {
    return (
      <div className={styles.page}>
        <section className={styles.card} aria-busy={memberLoading}>
          <h1 className="h1">Lịch sử đóng hội phí</h1>
          <p className={styles.empty} role={memberFailed ? "alert" : "status"}>
            {memberLoading ? "Đang tải thông tin hội viên…" : memberFailed
              ? "Không thể tải thông tin hội viên. Vui lòng thử lại."
              : data.notFoundText}
          </p>
          {!memberLoading && (
            <div className={styles.actions}>
              <Button
                text={memberFailed ? "Thử lại" : "Quay lại danh sách"}
                onClick={() => memberFailed ? setRetry((value) => value + 1) : navigate(data.listPath ?? "/customers")}
              />
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <section className={styles.card}>
        <h1 className="h1">Lịch sử đóng hội phí</h1>
        {data.member ? (
          <section className={styles.member} aria-label="Thông tin hội viên">
            <div className={styles.memberRow}>
              <span>Tên thành viên</span>
              <strong title={data.member.name}>{data.member.name || "-"}</strong>
            </div>
            <div className={styles.memberRow}>
              <span>Email</span>
              <strong title={data.member.email}>{data.member.email || "-"}</strong>
            </div>
            <div className={`${styles.memberRow} ${styles.memberRowStatus}`}>
              <span>Tình trạng hoạt động</span>
              <div className={styles.memberStatusValue}>
                <Status text={data.member.activityStatus.label} status={data.member.activityStatus.type} />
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
            options={yearOptions}
            value={activeYear}
            onChange={(val) => setFilter("year", val)}
          />

          {isCommittee && (
            <Search
              className={styles.search}
              value={searchInput}
              onChange={setSearchInput}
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
      </section>
    </div>
  );
};

export default FeeHistory;
