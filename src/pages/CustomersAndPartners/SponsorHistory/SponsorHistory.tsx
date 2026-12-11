import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import Button from "../../../components/Button/Button";
import DateRangePicker from "../../../components/DateRangePicker/DateRangePicker";
import LoadingState from "../../../components/LoadingState/LoadingState";
import Pagination from "../../../components/Pagination/Pagination";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../../../components/ResponsiveToolbar/ResponsiveToolbar";
import Search from "../../../components/Search/Search";
import Status from "../../../components/Status/Status";
import Table, { type TableColumn } from "../../../components/Table/Table";
import { SponsorAttachmentLinks } from "../../../features/Sponsor/SponsorModal";
import {
  fetchMemberSummary,
  type MemberSummary,
} from "../../../hooks/useFeeHistory";
import { useTableParams } from "../../../hooks/useTableParams";
import { useSafeBack } from "../../../hooks/useSafeBack";
import { usePageSize } from "../../../context/PageSizeContext";
import { isAbortError } from "../../../services/apiHelper";
import { getErrorMessage } from "../../../utils/errorMessage";
import {
  downloadSponsor,
  getCountSponsor,
  getListSponsor,
} from "../../../services/apiSponsor";
import type {
  SponsorHistoryRecord,
  SponsorHistoryType,
  SponsorRecord,
} from "../../../types/typesDonation";
import { formatDate } from "../../../utils/date";
import { formatDateForInput } from "../../../utils/formatCustomer";
import { searchItems } from "../../../utils/search";
import { toast } from "../../../utils/toast";
import styles from "./SponsorHistory.module.css";

const FULL_RANGE_FROM = "0001-01-01T00:00:00Z";
const FULL_RANGE_TO = "9999-12-31T23:59:59.9999999Z";
const DEFAULT_RECIPIENT = "Ban Thư ký HCA";
const DEFAULT_FILTERS = {
  startDate: "",
  endDate: "",
};

type RequestStatus = "loading" | "ready" | "notFound" | "error";

type RequestState = {
  id?: string;
  status: RequestStatus;
  errorMessage?: string;
};

type SponsorHistoryProps = {
  type: SponsorHistoryType;
};

const listPathByType: Record<SponsorHistoryType, string> = {
  committee: "/customers",
  enterprise: "/customers/enterprise",
  individual: "/customers/individual",
  partner: "/customers/partners",
};

// Định dạng ngày từ YYYY-MM-DD sang DD/MM/YYYY bằng helper chung.
const formatSponsorDate = (dateKey: string): string => {
  if (!dateKey) return "";
  const parsed = new Date(`${dateKey}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? "" : formatDate(parsed);
};

// Định dạng số tiền theo định dạng tiền tệ Việt Nam.
const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat("vi-VN").format(amount);

// Trích xuất danh sách tên tệp hợp lệ từ bản ghi tài trợ API.
const extractFileNames = (record: SponsorRecord): string[] => {
  if (Array.isArray(record.fileNames) && record.fileNames.length > 0) {
    return record.fileNames.filter((name): name is string => Boolean(name));
  }
  const rawFiles: unknown[] = Array.isArray(record.files) ? record.files : [];
  return rawFiles
    .filter((file): file is string => typeof file === "string" && file.length > 0)
    .map((path) => path.split("/").pop() || path);
};

// Chuẩn hóa bản ghi tài trợ từ API sang dữ liệu hiển thị bảng.
const mapSponsorHistoryRecord = (
  record: SponsorRecord,
  entityId: string,
  entityType: SponsorHistoryType,
): SponsorHistoryRecord => {
  const rawQuantity = Number(record.quantity ?? 0);
  const rawUnitPrice = Number(record.unitPrice ?? 0);
  const quantity = Number.isFinite(rawQuantity) ? rawQuantity : 0;
  const unitPrice = Number.isFinite(rawUnitPrice) ? rawUnitPrice : 0;
  const fileNames = extractFileNames(record);

  return {
    id: String(record.id),
    entityId,
    entityType,
    date: record.sponsorDate ? formatDateForInput(record.sponsorDate) : "",
    content: record.sponsorContent || "",
    product: record.productName || "Hiện kim",
    unit: record.unitCalculation || "VNĐ",
    quantity,
    amount: quantity * unitPrice,
    recipient: record.receivedBy?.trim() || DEFAULT_RECIPIENT,
    fileNames,
    attachment: fileNames[0],
    unitPrice,
  };
};

// Tải tệp đính kèm tài trợ qua API downloadSponsor.
const handleDownloadAttachment = async (sponsorId: string, fileName: string) => {
  const numericId = Number(sponsorId);
  if (!Number.isFinite(numericId)) return;

  try {
    const blob = await downloadSponsor(numericId, fileName);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    try {
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
    } finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    }
  } catch (error) {
    toast.error(
      getErrorMessage(error, "Không thể tải tệp tài trợ. Vui lòng thử lại!"),
    );
  }
};

// Hiển thị lịch sử tài trợ cho các loại đối tượng.
const SponsorHistory = ({ type }: SponsorHistoryProps) => {
  const { id } = useParams<{ id: string }>();
  const goBack = useSafeBack(listPathByType[type]);
  const pageSize = usePageSize();

  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    filters,
    setMultipleFilters,
  } = useTableParams({
    defaultFilters: DEFAULT_FILTERS,
  });

  const [sponsorHistory, setSponsorHistory] = useState<SponsorHistoryRecord[]>(
    [],
  );
  const [memberSummary, setMemberSummary] = useState<MemberSummary | null>(
    null,
  );
  const [requestState, setRequestState] = useState<RequestState>({
    status: "loading",
  });
  const [retryCount, setRetryCount] = useState(0);

  const retry = useCallback(() => {
    setRetryCount((prev) => prev + 1);
  }, []);

  // Tải toàn bộ danh sách lịch sử tài trợ theo mã đối tượng (tránh cắt ở 6 dòng).
  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    if (!id) {
      setSponsorHistory([]);
      setMemberSummary(null);
      setRequestState({ id, status: "notFound" });
      return () => {
        active = false;
        controller.abort();
      };
    }

    setSponsorHistory([]);
    setMemberSummary(null);
    setRequestState({ id, status: "loading" });

    const loadHistory = async () => {
      try {
        const [{ count }, member] = await Promise.all([
          getCountSponsor({
            memberCode: id,
            from: FULL_RANGE_FROM,
            to: FULL_RANGE_TO,
            searchText: "__@_@__",
            signal: controller.signal,
          }),
          fetchMemberSummary(id, type, controller.signal).catch(
            () => undefined,
          ),
        ]);
        if (!active || controller.signal.aborted) return;

        if (member) {
          setMemberSummary({
            name: member.name,
            email: member.email,
            activityStatus: member.activityStatus,
          });
        }

        if (!count || count <= 0) {
          setSponsorHistory([]);
          setRequestState({ id, status: "ready" });
          return;
        }

        const allRecords: SponsorRecord[] = [];
        const fetchPageSize = Math.max(count, 6);
        let pageNumber = 1;

        while (allRecords.length < count) {
          const batch = await getListSponsor({
            memberCode: id,
            from: FULL_RANGE_FROM,
            to: FULL_RANGE_TO,
            pageNumber,
            pageSize: fetchPageSize,
            searchText: "__@_@__",
            signal: controller.signal,
          });
          if (!active || controller.signal.aborted) return;
          if (!Array.isArray(batch) || batch.length === 0) break;

          allRecords.push(...batch);
          if (batch.length < fetchPageSize) break;
          pageNumber += 1;
        }

        setSponsorHistory(
          allRecords.map((record) => mapSponsorHistoryRecord(record, id, type)),
        );
        setRequestState({ id, status: "ready" });
      } catch (error) {
        if (!active || controller.signal.aborted || isAbortError(error)) {
          return;
        }
        const isNetworkError =
          error instanceof TypeError ||
          (error instanceof Error &&
            /failed to fetch|networkerror|load failed/i.test(error.message));
        const message =
          !isNetworkError && error instanceof Error && error.message.trim()
            ? error.message
            : "Không thể tải lịch sử tài trợ. Vui lòng thử lại.";
        setSponsorHistory([]);
        setRequestState({
          id,
          status: "error",
          errorMessage: message,
        });
        toast.error(message);
      }
    };

    void loadHistory();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, type, retryCount]);

  // Tìm kiếm và lọc lịch sử theo từ khóa và khoảng ngày.
  const filteredData = useMemo(() => {
    const searchedData = searchItems(
      sponsorHistory,
      search,
      (record): (string | number | undefined)[] => [
        record.date,
        formatSponsorDate(record.date),
        record.content,
        record.product,
        record.unit,
        record.quantity,
        record.amount,
        formatCurrency(record.amount),
        record.recipient,
        ...(record.fileNames ?? []),
        record.attachment,
      ],
    );

    return searchedData.filter((record) => {
      const matchesStartDate =
        !filters.startDate || record.date >= filters.startDate;
      const matchesEndDate = !filters.endDate || record.date <= filters.endDate;
      return matchesStartDate && matchesEndDate;
    });
  }, [sponsorHistory, search, filters.startDate, filters.endDate]);

  // Tính tổng tiền trên toàn bộ dữ liệu sau lọc, không phụ thuộc trang đang xem.
  const totalAmount = useMemo(
    () => filteredData.reduce((total, record) => total + record.amount, 0),
    [filteredData],
  );

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  useEffect(() => {
    if (requestState.status === "ready" && page > totalPages) {
      setPage(totalPages);
    }
  }, [requestState.status, page, totalPages, setPage]);

  const pagedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  const renderSponsorAttachments = useCallback(
    (record: SponsorHistoryRecord, expanded = false) => {
      const linkClass = expanded
        ? styles.attachmentLinkExpanded
        : styles.attachmentLink;

      if (record.attachments?.length) {
        return (
          <SponsorAttachmentLinks
            files={record.attachments}
            className={linkClass}
          />
        );
      }

      if (record.fileNames?.length) {
        return (
          <span className={styles.attachmentList}>
            {record.fileNames.map((fileName, index) => (
              <button
                key={`${record.id}-${fileName}-${index}`}
                type="button"
                className={linkClass}
                title={fileName}
                onClick={() =>
                  void handleDownloadAttachment(record.id, fileName)
                }
              >
                {fileName}
              </button>
            ))}
          </span>
        );
      }

      if (record.attachmentUrl && record.attachment) {
        return (
          <a
            className={linkClass}
            href={record.attachmentUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {String(record.attachment)}
          </a>
        );
      }

      return record.attachment ? <span>{String(record.attachment)}</span> : null;
    },
    [],
  );

  // Cấu hình các cột của bảng.
  const columns: TableColumn<SponsorHistoryRecord>[] = useMemo(
    () => [
      {
        key: "index",
        title: "STT",
        width: "5%",
        align: "center",
        render: (_value, _record, index) =>
          (currentPage - 1) * pageSize + index + 1,
      },
      {
        key: "date",
        title: "Ngày đóng góp",
        dataIndex: "date",
        width: "11%",
        align: "center",
        render: (value) => (value ? formatSponsorDate(String(value)) : ""),
      },
      {
        key: "content",
        title: "Nội dung",
        dataIndex: "content",
        width: "12%",
        hideOnTablet: true,
      },
      {
        key: "product",
        title: "Sản phẩm đóng góp",
        dataIndex: "product",
        width: "13%",
      },
      {
        key: "unit",
        title: "Đơn vị",
        dataIndex: "unit",
        width: "8%",
        align: "center",
        hideOnTablet: true,
      },
      {
        key: "quantity",
        title: "Số lượng",
        dataIndex: "quantity",
        width: "8%",
        align: "right",
        hideOnTablet: true,
      },
      {
        key: "amount",
        title: "Thành tiền (VNĐ)",
        dataIndex: "amount",
        width: "13%",
        align: "right",
        render: (value) => formatCurrency(Number(value ?? 0)),
      },
      {
        key: "recipient",
        title: "Người nhận",
        dataIndex: "recipient",
        width: "14%",
        hideOnTablet: true,
      },
      {
        key: "attachment",
        title: "Ghi chú",
        dataIndex: "attachment",
        width: "16%",
        hideOnTablet: true,
        render: (_value, record) => renderSponsorAttachments(record) ?? "",
      },
    ],
    [currentPage, pageSize, renderSponsorAttachments],
  );

  const isLoading =
    requestState.id !== id || requestState.status === "loading";
  const isError = requestState.id === id && requestState.status === "error";
  const isNotFound =
    requestState.id === id && requestState.status === "notFound";

  if (isLoading || isError || isNotFound) {
    return (
      <main
        className={`${styles.container} common content mobile-form-surface${
          isLoading ? "" : " not-found-card"
        }`}
      >
        <h1 className={`common h1 ${styles.title}`}>Lịch sử tài trợ</h1>
        {isLoading ? (
          <LoadingState text="Đang tải lịch sử tài trợ..." />
        ) : (
          <>
            <p
              className="not-found-message"
              role={isError ? "alert" : "status"}
            >
              {isError
                ? requestState.errorMessage ||
                  "Không thể tải lịch sử tài trợ. Vui lòng thử lại."
                : "Không tìm thấy thông tin đối tượng."}
            </p>
            <div className="not-found-actions">
              <Button
                text={isError ? "Thử lại" : "Quay lại danh sách"}
                primary={false}
                onClick={() =>
                  isError ? retry() : goBack(listPathByType[type])
                }
              />
            </div>
          </>
        )}
      </main>
    );
  }

  const activeFilters: ActiveFilterChip[] = [];
  if (filters.startDate || filters.endDate) {
    const startLabel = formatSponsorDate(filters.startDate);
    const endLabel = formatSponsorDate(filters.endDate);
    activeFilters.push({
      key: "date",
      label: "Ngày đóng góp",
      valueLabel:
        startLabel && endLabel
          ? `${startLabel} - ${endLabel}`
          : startLabel
            ? `Từ ${startLabel}`
            : `Đến ${endLabel}`,
      onRemove: () => setMultipleFilters({ startDate: "", endDate: "" }),
    });
  }

  return (
    <main className={`${styles.container} common content mobile-form-surface`}>
      <h1 className={`common h1 ${styles.title}`}>Lịch sử tài trợ</h1>

      {/* Thông tin thành viên & Tổng đóng góp */}
      <section className={styles.memberCard} aria-label="Tổng đóng góp">
        <div className={styles.memberRow}>
          <span>Tên thành viên</span>
          <strong>{memberSummary?.name || id || "-"}</strong>
        </div>
        {memberSummary && (
          <>
            <div className={styles.memberRow}>
              <span>Email</span>
              <strong>{memberSummary.email || "-"}</strong>
            </div>
            <div className={`${styles.memberRow} ${styles.memberRowStatus}`}>
              <span>Tình trạng hoạt động</span>
              <div className={styles.memberStatusValue}>
                <Status
                  text={memberSummary.activityStatus.label}
                  status={memberSummary.activityStatus.type}
                />
              </div>
            </div>
          </>
        )}
        <div className={styles.memberRow}>
          <span>Tổng đóng góp</span>
          <strong>{formatCurrency(totalAmount)} VNĐ</strong>
        </div>
      </section>

      {/* Bộ lọc ngày và tìm kiếm */}
      <ResponsiveToolbar
        tabletLayout="single"
        className={styles.toolbar}
        activeFilters={activeFilters}
        onClearFilters={() =>
          setMultipleFilters({ startDate: "", endDate: "" })
        }
        filters={
          <DateRangePicker
            label="Ngày đóng góp"
            value={{ startDate: filters.startDate, endDate: filters.endDate }}
            onChange={(value) =>
              setMultipleFilters({
                startDate: value.startDate,
                endDate: value.endDate,
              })
            }
          />
        }
        search={
          <Search
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Từ khóa"
            className={styles.search}
          />
        }
      />

      {/* Bảng lịch sử tài trợ */}
      <div className={styles.tableContainer}>
        <Table
          columns={columns}
          data={pagedData}
          rowKey="id"
          className={styles.donationTable}
          renderExpandedRow={(record) => {
            const attachmentNode = renderSponsorAttachments(record, true);
            return (
              <div className={styles.detailGrid}>
                <div className={`${styles.detailItem} ${styles.detailFull}`}>
                  <span className={styles.detailLabel}>Nội dung</span>
                  <span className={styles.detailValue}>
                    {record.content || "--"}
                  </span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Sản phẩm đóng góp</span>
                  <span className={styles.detailValue}>
                    {record.product || "--"}
                  </span>
                </div>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Số lượng & Đơn vị</span>
                  <span className={styles.detailValue}>
                    {`${record.quantity} ${record.unit}`.trim()}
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
                    {attachmentNode ?? "--"}
                  </span>
                </div>
              </div>
            );
          }}
        />
      </div>

      <Pagination
        className={styles.pagination}
        total={filteredData.length}
        currentPage={currentPage}
        pageSize={pageSize}
        onChange={setPage}
      />

      <div className={`${styles.statusActions} mobile-sticky-pill`}>
        <Button
          text="Đóng"
          primary={false}
          onClick={() => goBack(listPathByType[type])}
        />
      </div>
    </main>
  );
};

export default SponsorHistory;
