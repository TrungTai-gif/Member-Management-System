import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import Button from "../../../components/Button/Button";
import DateRangePicker from "../../../components/DateRangePicker/DateRangePicker";
import LoadingState from "../../../components/LoadingState/LoadingState";
import Pagination from "../../../components/Pagination/Pagination";
import Search from "../../../components/Search/Search";
import Table, { type TableColumn } from "../../../components/Table/Table";
import history from "../../../assets/icons/history.svg";
import { SponsorAttachmentLinks } from "../../../features/Sponsor/SponsorModal";
import { useTableParams } from "../../../hooks/useTableParams";
import { useSafeBack } from "../../../hooks/useSafeBack";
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

const PAGE_SIZE = 6;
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
    recipient: DEFAULT_RECIPIENT,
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
      setRequestState({ id, status: "notFound" });
      return () => {
        active = false;
        controller.abort();
      };
    }

    setSponsorHistory([]);
    setRequestState({ id, status: "loading" });

    const loadHistory = async () => {
      try {
        const { count } = await getCountSponsor({
          memberCode: id,
          from: FULL_RANGE_FROM,
          to: FULL_RANGE_TO,
          searchText: "__@_@__",
          signal: controller.signal,
        });
        if (!active || controller.signal.aborted) return;

        if (!count || count <= 0) {
          setSponsorHistory([]);
          setRequestState({ id, status: "ready" });
          return;
        }

        const allRecords: SponsorRecord[] = [];
        const fetchPageSize = Math.max(count, PAGE_SIZE);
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

  const totalPages = Math.max(1, Math.ceil(filteredData.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  useEffect(() => {
    if (requestState.status === "ready" && page > totalPages) {
      setPage(totalPages);
    }
  }, [requestState.status, page, totalPages, setPage]);

  const pagedData = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredData.slice(start, start + PAGE_SIZE);
  }, [filteredData, currentPage]);

  // Cấu hình các cột của bảng.
  const columns: TableColumn<SponsorHistoryRecord>[] = useMemo(
    () => [
      {
        key: "index",
        title: "STT",
        width: "3.85%",
        align: "center",
        render: (_value, _record, index) =>
          (currentPage - 1) * PAGE_SIZE + index + 1,
      },
      {
        key: "date",
        title: "Ngày đóng góp",
        dataIndex: "date",
        width: "10.34%",
        align: "center",
        render: (value) => (value ? formatSponsorDate(String(value)) : ""),
      },
      {
        key: "content",
        title: "Nội dung",
        dataIndex: "content",
        width: "10.88%",
      },
      {
        key: "product",
        title: "Sản phẩm đóng góp",
        dataIndex: "product",
        width: "11.87%",
      },
      {
        key: "unit",
        title: "Đơn vị",
        dataIndex: "unit",
        width: "8.22%",
        align: "center",
      },
      {
        key: "quantity",
        title: "Số lượng",
        dataIndex: "quantity",
        width: "8.82%",
        align: "right",
      },
      {
        key: "amount",
        title: "Thành tiền (VNĐ)",
        dataIndex: "amount",
        width: "12.67%",
        align: "right",
        render: (value) => formatCurrency(Number(value ?? 0)),
      },
      {
        key: "recipient",
        title: "Người nhận",
        dataIndex: "recipient",
        width: "15.72%",
      },
      {
        key: "attachment",
        title: "Ghi chú",
        dataIndex: "attachment",
        width: "17.63%",
        render: (value, record) => {
          if (record.attachments?.length) {
            return (
              <SponsorAttachmentLinks
                files={record.attachments}
                className={styles.attachmentLink}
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
                    className={styles.attachmentLink}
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

          if (record.attachmentUrl && value) {
            return (
              <a
                className={styles.attachmentLink}
                href={record.attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {String(value)}
              </a>
            );
          }

          return value ? <span>{String(value)}</span> : "";
        },
      },
    ],
    [currentPage],
  );

  const isLoading =
    requestState.id !== id || requestState.status === "loading";
  const isError = requestState.id === id && requestState.status === "error";
  const isNotFound =
    requestState.id === id && requestState.status === "notFound";

  if (isLoading || isError || isNotFound) {
    return (
      <main className={`${styles.container} common content`}>
        <h1 className={`common h1 ${styles.title}`}>Lịch sử tài trợ</h1>
        {isLoading ? (
          <LoadingState text="Đang tải lịch sử tài trợ..." />
        ) : (
          <>
            <p
              className={styles.statusMessage}
              role={isError ? "alert" : "status"}
            >
              {isError
                ? requestState.errorMessage ||
                  "Không thể tải lịch sử tài trợ. Vui lòng thử lại."
                : "Không tìm thấy thông tin đối tượng."}
            </p>
            <div className={styles.statusActions}>
              <Button
                text={isError ? "Thử lại" : "Quay lại danh sách"}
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

  return (
    <main className={`${styles.container} common content`}>
      <h1 className={`common h1 ${styles.title}`}>Lịch sử tài trợ</h1>

      {/* Tổng đóng góp */}
      <section className={styles.summaryCard} aria-label="Tổng đóng góp">
        <img
          src={history}
          alt=""
          aria-hidden="true"
          className={styles.summaryIcon}
        />

        <div className={styles.summaryContent}>
          <span className={styles.summaryLabel}>Tổng đóng góp</span>

          <strong className={styles.summaryAmount}>
            {formatCurrency(totalAmount)} VNĐ
          </strong>
        </div>
      </section>

      {/* Bộ lọc ngày và tìm kiếm */}
      <section className={styles.toolbar}>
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

        <Search
          value={searchInput}
          onChange={setSearchInput}
          placeholder="Từ khóa"
          className={styles.search}
        />
      </section>

      {/* Bảng lịch sử tài trợ */}
      <div className={styles.tableContainer}>
        <Table
          columns={columns}
          data={pagedData}
          rowKey="id"
          className={styles.donationTable}
        />
      </div>

      <Pagination
        className={styles.pagination}
        total={filteredData.length}
        currentPage={currentPage}
        pageSize={PAGE_SIZE}
        onChange={setPage}
      />
    </main>
  );
};

export default SponsorHistory;
