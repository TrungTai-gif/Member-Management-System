import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import DateRangePicker from "../../components/DateRangePicker/DateRangePicker";
import type { DateRangeValue } from "../../components/DateRangePicker/DateRangePicker";
import Filter, { FilterOption } from "../../components/Filter/Filter";
import Pagination from "../../components/Pagination/Pagination";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../../components/ResponsiveToolbar/ResponsiveToolbar";
import Search from "../../components/Search/Search";
import Status from "../../components/Status/Status";
import Table from "../../components/Table/Table";
import type { TableColumn } from "../../components/Table/Table";
import AddMembershipFeeModal from "../../features/MembershipFee/AddMembershipFeeModal";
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
import { getPayments, createPayment } from "../../services/apiPayment";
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

type ListRow =
  | { kind: "fee"; fee: PaymentSummary }
  | { kind: "total"; amount: number };

// Lấy trạng thái hội phí theo số tiền còn phải thu.
const getPaymentStatus = (amount: number): "pending" | "completed" =>
  amount > 0 ? "pending" : "completed";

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
    filters,
    setFilter,
    setMultipleFilters,
  } = useTableParams({
    defaultFilters: {
      status: "",
      startDate: "",
      endDate: "",
    },
  });

  const dateRange: DateRangeValue = {
    startDate: filters.startDate,
    endDate: filters.endDate,
  };

  const [paymentRecords, setPaymentRecords] = useState<PaymentSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedLoginCode, setSelectedLoginCode] = useState<string | null>(
    null,
  );

  // Lấy toàn bộ danh sách hội phí.
  const fetchPayments = useCallback(async (signal?: AbortSignal) => {
    try {
      setIsLoading(true);
      setLoadError(false);

      const paymentData = await getPayments(signal);

      if (signal?.aborted) return;

      setPaymentRecords(paymentData);
    } catch (error) {
      if (
        signal?.aborted ||
        (error instanceof Error && error.name === "AbortError")
      ) {
        return;
      }

      setPaymentRecords([]);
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
  }, []);

  // Tải lại danh sách khi component được khởi tạo.
  useEffect(() => {
    const controller = new AbortController();

    fetchPayments(controller.signal);

    return () => controller.abort();
  }, [fetchPayments]);

  // Lọc và tìm kiếm hội phí trên toàn bộ dữ liệu.
  const filteredRecords = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase();

    return paymentRecords.filter((record) => {
      const status = getPaymentStatus(record.haveToPay);

      const matchesStatus = !filters.status || status === filters.status;

      const matchesSearch =
        !keyword ||
        [
          record.loginCode,
          record.fullName,
          record.email,
          record.phoneNumber,
        ].some((value) => value?.toLocaleLowerCase().includes(keyword));

      return matchesStatus && matchesSearch;
    });
  }, [paymentRecords, filters.status, search]);

  // Tính tổng số tiền còn phải thu.
  const total = useMemo(
    () => filteredRecords.reduce((sum, record) => sum + record.haveToPay, 0),
    [filteredRecords],
  );

  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredRecords.length / pageSize)),
  );

  const tableRows: ListRow[] =
    filteredRecords.length > 0
      ? [
          ...filteredRecords
            .slice(
              (currentPage - 1) * pageSize,
              currentPage * pageSize,
            )
            .map((fee): ListRow => ({ kind: "fee", fee })),
          { kind: "total", amount: total },
        ]
      : [];

  // Gửi nhiều khoản thanh toán và tải lại danh sách.
  const handleAddMembershipFee = async (payments: PaymentRequest[]) => {
    const results = await Promise.allSettled(
      payments.map((payment) => createPayment(payment)),
    );

    const succeededYears: number[] = [];
    let firstFailure: unknown = null;

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        succeededYears.push(payments[index].year);
      } else if (firstFailure === null) {
        firstFailure = result.reason;
      }
    });

    if (succeededYears.length > 0) {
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
        "Tên thành viên",
        "Số điện thoại",
        "Số tiền phải thu",
        "Trạng thái",
      ],
      ...filteredRecords.map((record, index) => [
        String(index + 1),
        record.loginCode,
        record.fullName,
        record.phoneNumber,
        String(record.haveToPay),
        membershipFeeStatusLabels[getPaymentStatus(record.haveToPay)],
      ]),
      ["", "", "Tổng cộng", "", String(total), ""],
    ]);
  }, [filteredRecords, total]);

  // Cập nhật các hành động theo quyền của người dùng.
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
      width: "5%",
      align: "center",
      render: (_, row, index) =>
        row.kind === "fee"
          ? (currentPage - 1) * pageSize + index + 1
          : "",
    },
    {
      key: "name",
      title: "Tên Khách hàng",
      width: "23.5%",
      render: (_, row) => (row.kind === "fee" ? row.fee.fullName : "Tổng cộng"),
    },
    {
      key: "phone",
      title: "Số điện thoại",
      width: "15%",
      render: (_, row) => (row.kind === "fee" ? row.fee.phoneNumber : ""),
    },
    {
      key: "amount",
      title: "Số tiền phải thu",
      width: "20%",
      align: "right",
      render: (_, row) =>
        formatMembershipFeeAmount(
          row.kind === "fee" ? row.fee.haveToPay : row.amount,
        ),
    },
    {
      key: "status",
      title: "Trạng thái",
      width: "20%",
      render: (_, row) =>
        row.kind === "fee" ? (
          <Status
            text={
              membershipFeeStatusLabels[getPaymentStatus(row.fee.haveToPay)]
            }
            status={row.fee.haveToPay > 0 ? "error" : "success"}
            className={styles.feeStatus}
          />
        ) : (
          ""
        ),
    },
    {
      key: "action",
      title: "Hành động",
      width: "16.5%",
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

  const formatShortDate = (iso: string) => {
    const parts = iso.split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
  };
  const activeFilters: ActiveFilterChip[] = [];
  if (filters.startDate || filters.endDate) {
    const label =
      filters.startDate && filters.endDate
        ? `${formatShortDate(filters.startDate)} – ${formatShortDate(filters.endDate)}`
        : filters.startDate
          ? `Từ ${formatShortDate(filters.startDate)}`
          : `Đến ${formatShortDate(filters.endDate)}`;
    activeFilters.push({
      key: "dateRange",
      label: "Thời gian",
      valueLabel: label,
      onRemove: () => setMultipleFilters({ startDate: "", endDate: "" }),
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

  return (
    <section
      className={`content ${styles.page}`}
      aria-labelledby="membership-fee-title"
    >
      <h1 id="membership-fee-title" className="h1">
        Quản lý hội phí
      </h1>

      <ResponsiveToolbar
        tabletLayout="date-and-filter"
        className={styles.toolbar}
        activeFilters={activeFilters}
        onClearFilters={() =>
          setMultipleFilters({ status: "", startDate: "", endDate: "" })
        }
        filters={
          <>
            <DateRangePicker
              label="Thời gian"
              value={dateRange}
              onChange={(val) => {
                setMultipleFilters({
                  startDate: val.startDate,
                  endDate: val.endDate,
                });
              }}
            />

            <Filter
              label="Trạng thái"
              options={statusOptions}
              value={filters.status}
              className={styles.statusFilter}
              onChange={(val) => setFilter("status", val)}
            />
          </>
        }
        search={
          <Search
            value={searchInput}
            placeholder="Từ khóa"
            className={styles.search}
            onChange={setSearchInput}
          />
        }
      />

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
        total={filteredRecords.length}
        currentPage={currentPage}
        onChange={setPage}
        pageSize={pageSize}
        className={styles.pagination}
      />

      <AddMembershipFeeModal
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSubmit={handleAddMembershipFee}
      />

      <MembershipFeeDetailModal
        open={selectedLoginCode !== null}
        loginCode={selectedLoginCode}
        memberName={
          paymentRecords.find((item) => item.loginCode === selectedLoginCode)
            ?.fullName
        }
        onClose={() => setSelectedLoginCode(null)}
      />
    </section>
  );
};

export default MembershipFee;