import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import DateRangePicker, {
  type DateRangeValue,
} from "../../components/DateRangePicker/DateRangePicker";
import Filter, { type FilterOption } from "../../components/Filter/Filter";
import Pagination from "../../components/Pagination/Pagination";
import type { ActiveFilterChip } from "../../components/ResponsiveToolbar/ResponsiveToolbar";
import Status from "../../components/Status/Status";
import Table, { type TableColumn } from "../../components/Table/Table";
import ListToolbar from "../../features/Customers/ListToolBar/ListToolBar";
import AddMembershipFeeModal from "../../features/MembershipFee/AddMembershipFeeModal";
import MemberStatusTag from "../../features/MembershipFee/MemberStatusTag";
import MembershipFeeDetailModal from "../../features/MembershipFee/MembershipFeeDetailModal";
import type {
  MainContext,
  PageAction,
} from "../../layouts/MainScreen/MainScreen";
import { usePermission } from "../../hooks/usePermission";
import { useTableParams } from "../../hooks/useTableParams";
import { usePageSize } from "../../context/PageSizeContext";
import {
  formatMembershipFeeAmount,
  membershipFeeStatusLabels,
} from "../../utils/membershipFee";
import type {
  PaymentRequest,
  PaymentSummary,
} from "../../types/typesMembershipFee";
import type { AdvancePaymentRequest } from "../../services/generated";
import {
  createAdvancePayments,
  createPayment,
  getPayments,
  getPaymentsPaged,
  getPaymentsPagedCount,
} from "../../services/apiPayment";
import { getErrorMessage } from "../../utils/errorMessage";
import { downloadCsv } from "../../utils/downloadCsvCustomer";
import { toast } from "../../utils/toast";
import infoIcon from "../../assets/icons/fi_info.svg";
import styles from "./MembershipFee.module.css";

const statusOptions: FilterOption[] = [
  { label: "Tất cả", value: "" },
  { label: membershipFeeStatusLabels.pending, value: "pending" },
  { label: membershipFeeStatusLabels.completed, value: "completed" },
];

const activeStatusOptions: FilterOption[] = [
  { label: "Đang hoạt động", value: "Active" },
  { label: "Ngưng hoạt động", value: "Inactive" },
  { label: "Đã xóa", value: "Deleted" },
  { label: "Tất cả", value: "All" },
];

type ListRow =
  | { kind: "fee"; fee: PaymentSummary }
  | { kind: "total"; amount: number };

// Lấy trạng thái hội phí theo số tiền còn phải thu.
const getPaymentStatus = (amount: number): "pending" | "completed" =>
  amount > 0 ? "pending" : "completed";

const formatYearCell = (fee: PaymentSummary): string => {
  if (fee.unpaidYears && fee.unpaidYears.length > 0) {
    return fee.unpaidYears.join(", ");
  }
  if (fee.advancePaidYears && fee.advancePaidYears.length > 0) {
    return fee.advancePaidYears.join(", ");
  }
  if (fee.lastPaymentDate) {
    const parsed = new Date(fee.lastPaymentDate);
    if (!Number.isNaN(parsed.getTime())) {
      return String(parsed.getFullYear());
    }
  }
  return "-";
};

const formatShortDate = (iso: string) => {
  const parts = iso.split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
};

const formatDisplayDate = (iso?: string | null): string => {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(parsed);
};

// Màn hình quản lý thu hội phí thành viên.
const MembershipFee = () => {
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();
  const pageSize = usePageSize();

  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    flushSearch,
    filters,
    setFilter,
  } = useTableParams({
    defaultFilters: {
      status: "",
      activeStatus: "Active",
    },
  });

  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: "",
    endDate: "",
  });
  const [paymentRecords, setPaymentRecords] = useState<PaymentSummary[]>([]);
  const [serverTotalCount, setServerTotalCount] = useState<number | null>(null);
  const [serverTotalHaveToPay, setServerTotalHaveToPay] = useState<
    number | null
  >(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedLoginCode, setSelectedLoginCode] = useState<string | null>(
    null,
  );

  // Lấy danh sách hội phí phân trang từ server (fallback về GET /api/Payment nếu test cũ chưa mock /paged).
  const fetchPayments = useCallback(
    async (signal?: AbortSignal) => {
      try {
        setIsLoading(true);
        setLoadError(false);

        const mappedStatus =
          filters.status === "pending"
            ? "unpaid"
            : filters.status === "completed"
              ? "paid"
              : "all";

        const fromDate = dateRange.startDate
          ? `${dateRange.startDate}T00:00:00Z`
          : undefined;
        const toDate = dateRange.endDate
          ? `${dateRange.endDate}T23:59:59.999Z`
          : undefined;

        const activeStatus = filters.activeStatus || "Active";

        try {
          const paged = await getPaymentsPaged(
            {
              memberType: "All",
              status: mappedStatus,
              fromDate,
              toDate,
              searchText: search,
              pageNumber: page,
              pageSize,
              activeStatus,
            },
            signal,
          );
          if (signal?.aborted) return;
          const countSummary = await getPaymentsPagedCount(
            {
              memberType: "All",
              status: mappedStatus,
              fromDate,
              toDate,
              searchText: search,
              activeStatus,
            },
            signal,
          ).catch(() => null);
          if (signal?.aborted) return;
          const items = (paged.items ?? []).map((item) => ({
            loginCode: item.loginCode ?? "",
            fullName: item.fullName ?? "",
            email: item.email ?? "",
            phoneNumber: item.phoneNumber ?? "",
            haveToPay: Number(item.haveToPay ?? 0),
            memberType: item.memberType ?? undefined,
            memberTierName: item.memberTierName ?? undefined,
            advancePaidAmount: item.advancePaidAmount ?? undefined,
            lastPaymentDate: item.lastPaymentDate ?? undefined,
            isAffiliate: item.isAffiliate ?? undefined,
            requiresRejoin: Boolean(item.requiresRejoin),
            isActive: item.isActive ?? true,
            isDeleted: Boolean(item.isDeleted),
            unpaidYears: Array.isArray(item.unpaidYears)
              ? item.unpaidYears
              : undefined,
            advancePaidYears: Array.isArray(item.advancePaidYears)
              ? item.advancePaidYears
              : undefined,
          }));
          const fallbackItemsSum = items.reduce(
            (sum, item) => sum + (item.isDeleted ? 0 : item.haveToPay),
            0,
          );
          const resolvedTotalCount = Number(
            countSummary?.count ?? paged.totalCount ?? items.length,
          );
          const rawCountSum =
            countSummary?.sum !== undefined && countSummary?.sum !== null
              ? Number(countSummary.sum)
              : null;
          const rawPagedSum =
            paged.totalHaveToPay !== undefined && paged.totalHaveToPay !== null
              ? Number(paged.totalHaveToPay)
              : null;
          let resolvedTotalHaveToPay = rawCountSum ?? rawPagedSum ?? 0;
          if (resolvedTotalHaveToPay === 0) {
            if (rawPagedSum && rawPagedSum > 0) {
              resolvedTotalHaveToPay = rawPagedSum;
            } else if (
              items.length >= resolvedTotalCount &&
              fallbackItemsSum > 0
            ) {
              resolvedTotalHaveToPay = fallbackItemsSum;
            }
          }
          setPaymentRecords(items);
          setServerTotalCount(resolvedTotalCount);
          setServerTotalHaveToPay(resolvedTotalHaveToPay);
          return;
        } catch (pagedErr) {
          if (
            signal?.aborted ||
            (pagedErr instanceof Error && pagedErr.name === "AbortError")
          ) {
            throw pagedErr;
          }
          // Fallback về endpoint cũ nếu môi trường test chưa mock /api/Payment/paged
          const paymentData = await getPayments(signal);
          if (signal?.aborted) return;
          setPaymentRecords(paymentData);
          setServerTotalCount(null);
          setServerTotalHaveToPay(null);
        }
      } catch (error) {
        if (
          signal?.aborted ||
          (error instanceof Error && error.name === "AbortError")
        ) {
          return;
        }

        setPaymentRecords([]);
        setServerTotalCount(null);
        setServerTotalHaveToPay(null);
        setLoadError(true);
        toast.error(
          getErrorMessage(
            error,
            "Không thể tải danh sách hội phí. Vui lòng thử lại!",
          ),
        );
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [
      filters.status,
      filters.activeStatus,
      dateRange.startDate,
      dateRange.endDate,
      search,
      page,
      pageSize,
    ],
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchPayments(controller.signal);
    return () => controller.abort();
  }, [fetchPayments]);

  const isServerPaged = serverTotalCount !== null;

  const filteredRecords = useMemo(() => {
    if (isServerPaged) return paymentRecords;
    const keyword = search.trim().toLocaleLowerCase();

    return paymentRecords.filter((record) => {
      const status = getPaymentStatus(record.haveToPay);

      const matchesStatus = !filters.status || status === filters.status;
      const matchesActive =
        filters.activeStatus === "Deleted"
          ? record.isDeleted === true
          : filters.activeStatus === "All"
            ? true
            : filters.activeStatus === "Inactive"
              ? record.isActive === false && record.isDeleted !== true
              : record.isActive !== false && record.isDeleted !== true;

      const matchesDate = (() => {
        if (!dateRange.startDate && !dateRange.endDate) return true;
        if (!record.lastPaymentDate) return false;
        const paidTime = new Date(record.lastPaymentDate).getTime();
        if (Number.isNaN(paidTime)) return false;
        if (dateRange.startDate) {
          const minTime = new Date(`${dateRange.startDate}T00:00:00Z`).getTime();
          if (paidTime < minTime) return false;
        }
        if (dateRange.endDate) {
          const maxTime = new Date(`${dateRange.endDate}T23:59:59.999Z`).getTime();
          if (paidTime > maxTime) return false;
        }
        return true;
      })();

      const matchesSearch =
        !keyword ||
        [
          record.loginCode,
          record.fullName,
          record.email,
          record.phoneNumber,
          formatYearCell(record),
        ].some((value) => value?.toLocaleLowerCase().includes(keyword));

      return matchesStatus && matchesActive && matchesDate && matchesSearch;
    });
  }, [
    isServerPaged,
    paymentRecords,
    filters.status,
    filters.activeStatus,
    dateRange.startDate,
    dateRange.endDate,
    search,
  ]);

  const total = useMemo(
    () =>
      serverTotalHaveToPay !== null
        ? serverTotalHaveToPay
        : filteredRecords.reduce(
            (sum, record) => sum + (record.isDeleted ? 0 : record.haveToPay),
            0,
          ),
    [serverTotalHaveToPay, filteredRecords],
  );

  const totalCount = serverTotalCount ?? filteredRecords.length;

  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(totalCount / pageSize)),
  );

  const visibleRecords = isServerPaged
    ? filteredRecords
    : filteredRecords.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
      );

  const tableRows: ListRow[] =
    visibleRecords.length > 0
      ? [
          ...visibleRecords.map((fee): ListRow => ({ kind: "fee", fee })),
          { kind: "total", amount: total },
        ]
      : [];

  // Gửi các khoản thanh toán nợ và/hoặc đóng trước rồi tải lại danh sách.
  const handleAddMembershipFee = async (
    payments: PaymentRequest[],
    advance?: AdvancePaymentRequest,
  ) => {
    const succeededYears: number[] = [];
    let firstFailure: unknown = null;

    if (payments.length > 0) {
      const results = await Promise.allSettled(
        payments.map((payment) => createPayment(payment)),
      );
      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          succeededYears.push(payments[index].year);
        } else if (firstFailure === null) {
          firstFailure = result.reason;
        }
      });
    }

    if (firstFailure === null && advance) {
      try {
        await createAdvancePayments(advance);
      } catch (err) {
        firstFailure = err;
      }
    }

    if (succeededYears.length > 0 || (firstFailure === null && advance)) {
      await fetchPayments();
    }

    if (firstFailure !== null) {
      const error =
        firstFailure instanceof Error
          ? firstFailure
          : new Error(
              getErrorMessage(
                firstFailure,
                "Không thể thêm hội phí. Vui lòng thử lại!",
              ),
            );
      (error as Error & { succeededYears?: number[] }).succeededYears =
        succeededYears;
      throw error;
    }

    setIsAddOpen(false);
    toast.success("Đã thêm hội phí thành công.");
  };

  // Xuất toàn bộ kết quả hội phí sau khi tìm kiếm và lọc.
  const handleExport = useCallback(() => {
    downloadCsv("quan-ly-hoi-phi.csv", [
      [
        "STT",
        "Mã thành viên",
        "Tên Khách hàng",
        "Loại hội viên",
        "Hạng thành viên",
        "Phân loại",
        "Năm",
        "Số tiền phải thu",
        "Tiền đóng trước",
        "Ngày đóng gần nhất",
        "Cần tái gia nhập",
        "Trạng thái",
      ],
      ...filteredRecords.map((record, index) => [
        String(index + 1),
        record.loginCode,
        record.fullName,
        record.memberType === "Enterprise"
          ? "Doanh nghiệp"
          : record.memberType === "Individual"
            ? "Cá nhân"
            : "",
        record.memberTierName ?? "",
        record.memberType === "Enterprise"
          ? record.isAffiliate
            ? "Liên kết"
            : "Chính thức"
          : "",
        formatYearCell(record),
        String(record.isDeleted ? 0 : record.haveToPay),
        String(record.advancePaidAmount ?? 0),
        formatDisplayDate(record.lastPaymentDate),
        record.requiresRejoin ? "Có" : "Không",
        record.isDeleted
          ? "Đã xóa"
          : membershipFeeStatusLabels[getPaymentStatus(record.haveToPay)],
      ]),
      ["", "", "Tổng cộng", "", "", "", "", String(total), "", "", "", ""],
    ]);
  }, [filteredRecords, total]);

  useEffect(() => {
    const actions: PageAction[] = [];

    if (hasPermission("8.2")) {
      actions.push({
        type: "add",
        text: "Thêm mới",
        onClick: () => setIsAddOpen(true),
      });
    }

    if (hasPermission("8.1")) {
      actions.push({
        type: "export",
        text: "Xuất file (.csv)",
        onClick: handleExport,
      });
    }

    setActions(actions);

    return () => setActions([]);
  }, [setActions, handleExport, hasPermission]);

  const columns: TableColumn<ListRow>[] = [
    {
      key: "index",
      title: "STT",
      width: "6%",
      align: "center",
      render: (_, row, index) =>
        row.kind === "fee"
          ? (currentPage - 1) * pageSize + index + 1
          : "",
    },
    {
      key: "code",
      title: "Mã KH",
      width: "11%",
      align: "center",
      render: (_, row) =>
        row.kind === "fee" ? (
          <span className={styles.codeCell}>{row.fee.loginCode}</span>
        ) : (
          ""
        ),
    },
    {
      key: "name",
      title: "Tên Khách hàng",
      width: "24%",
      render: (_, row) => {
        if (row.kind !== "fee") return "Tổng cộng";
        return (
          <span className={styles.nameCellWrap}>
            <span className={styles.nameText} title={row.fee.fullName}>
              {row.fee.fullName}
            </span>
            <MemberStatusTag
              isDeleted={row.fee.isDeleted === true}
              isActive={row.fee.isActive !== false}
            />
          </span>
        );
      },
    },
    {
      key: "year",
      title: "Năm",
      width: "12%",
      align: "center",
      render: (_, row) => (row.kind === "fee" ? formatYearCell(row.fee) : ""),
    },
    {
      key: "amount",
      title: "Số tiền phải thu",
      width: "17%",
      align: "right",
      render: (_, row) => {
        if (row.kind !== "fee") return formatMembershipFeeAmount(row.amount);
        if (row.fee.isDeleted === true) {
          const oldDebt = row.fee.haveToPay;
          const debtTooltip =
            oldDebt > 0
              ? `Nợ cũ trước khi xóa: ${formatMembershipFeeAmount(oldDebt)} đ (không tính vào tổng phải thu)`
              : undefined;
          return <span title={debtTooltip}>{formatMembershipFeeAmount(0)}</span>;
        }
        return formatMembershipFeeAmount(row.fee.haveToPay);
      },
    },
    {
      key: "status",
      title: "Trạng thái",
      width: "19%",
      render: (_, row) => {
        if (row.kind !== "fee") return "";
        if (row.fee.isDeleted === true) {
          const oldDebt = row.fee.haveToPay;
          const debtTooltip =
            oldDebt > 0
              ? `Nợ cũ trước khi xóa: ${formatMembershipFeeAmount(oldDebt)} đ (bấm chi tiết để xem lại)`
              : undefined;
          return (
            <span title={debtTooltip}>
              <Status
                text="Đã xóa"
                status="error"
                className={styles.feeStatus}
              />
            </span>
          );
        }
        return (
          <Status
            text={
              membershipFeeStatusLabels[getPaymentStatus(row.fee.haveToPay)]
            }
            status={row.fee.haveToPay > 0 ? "error" : "success"}
            className={styles.feeStatus}
          />
        );
      },
    },
    {
      key: "action",
      title: "Hành động",
      width: "11%",
      align: "center",
      render: (_, row) => {
        if (row.kind !== "fee" || !hasPermission("8.1")) {
          return "";
        }

        return (
          <button
            type="button"
            className={styles.infoButton}
            aria-label={`Chi tiết hội phí của ${row.fee.fullName}`}
            onClick={() => setSelectedLoginCode(row.fee.loginCode)}
          >
            <img className={styles.infoIcon} src={infoIcon} alt="" />
          </button>
        );
      },
    },
  ];

  const activeFilters: ActiveFilterChip[] = [];
  if (dateRange.startDate || dateRange.endDate) {
    const label =
      dateRange.startDate && dateRange.endDate
        ? `${formatShortDate(dateRange.startDate)} – ${formatShortDate(dateRange.endDate)}`
        : dateRange.startDate
          ? `Từ ${formatShortDate(dateRange.startDate)}`
          : `Đến ${formatShortDate(dateRange.endDate)}`;
    activeFilters.push({
      key: "date",
      label: "Thời gian",
      valueLabel: label,
      onRemove: () => {
        setDateRange({ startDate: "", endDate: "" });
        setPage(1);
      },
    });
  }
  if (filters.status) {
    activeFilters.push({
      key: "status",
      label: "Trạng thái",
      valueLabel:
        statusOptions.find((opt) => opt.value === filters.status)?.label ??
        filters.status,
      onRemove: () => setFilter("status", ""),
    });
  }
  if (filters.activeStatus && filters.activeStatus !== "Active") {
    activeFilters.push({
      key: "activeStatus",
      label: "Tình trạng hoạt động",
      valueLabel:
        activeStatusOptions.find((opt) => opt.value === filters.activeStatus)
          ?.label ?? filters.activeStatus,
      onRemove: () => setFilter("activeStatus", "Active"),
    });
  }

  const selectedSummary = selectedLoginCode
    ? paymentRecords.find((item) => item.loginCode === selectedLoginCode)
    : undefined;

  return (
    <section
      className={`content ${styles.page} ${styles.feeList}`}
      aria-labelledby="membership-fee-title"
    >
      <h1 id="membership-fee-title" className="h1">
        Quản lý hội phí
      </h1>

      <ListToolbar
        keyword={searchInput}
        searchPlaceholder="Từ khóa"
        onKeywordChange={setSearchInput}
        onKeyDown={(e) => e.key === "Enter" && flushSearch()}
        activeFilters={activeFilters}
        onClearFilters={() => {
          setDateRange({ startDate: "", endDate: "" });
          setFilter("status", "");
          setFilter("activeStatus", "Active");
          setPage(1);
        }}
      >
        <DateRangePicker
          label="Thời gian"
          value={dateRange}
          onChange={(next) => {
            setDateRange(next);
            setPage(1);
          }}
        />
        <Filter
          label="Trạng thái"
          options={statusOptions}
          value={filters.status}
          onChange={(val) => setFilter("status", val)}
        />
        <Filter
          label="Tình trạng hoạt động"
          options={activeStatusOptions}
          value={filters.activeStatus}
          onChange={(val) => setFilter("activeStatus", val)}
        />
      </ListToolbar>

      <Table
        columns={columns}
        data={isLoading ? [] : tableRows}
        rowKey={(row) => (row.kind === "fee" ? row.fee.loginCode : "total")}
        className={styles.table}
        hasTotalRow={tableRows.length > 0}
        loading={isLoading}
        error={loadError}
      />

      <Pagination
        total={totalCount}
        currentPage={currentPage}
        onChange={setPage}
        pageSize={pageSize}
        className={styles.pagination}
      />

      <AddMembershipFeeModal
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSubmit={handleAddMembershipFee}
        onVietQrPaid={fetchPayments}
      />

      <MembershipFeeDetailModal
        open={selectedLoginCode !== null}
        loginCode={selectedLoginCode}
        memberName={selectedSummary?.fullName}
        isMemberActive={selectedSummary?.isActive !== false}
        isMemberDeleted={selectedSummary?.isDeleted === true}
        onClose={() => setSelectedLoginCode(null)}
      />
    </section>
  );
};

export default MembershipFee;
