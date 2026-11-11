import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useOutletContext } from "react-router-dom";
import DateRangePicker from "../../components/DateRangePicker/DateRangePicker";
import type { DateRangeValue } from "../../components/DateRangePicker/DateRangePicker";
import Filter, { FilterOption } from "../../components/Filter/Filter";
import Pagination from "../../components/Pagination/Pagination";
import Search from "../../components/Search/Search";
import Status from "../../components/Status/Status";
import AddMembershipFeeModal from "../../features/MembershipFee/AddMembershipFeeModal";
import MembershipFeeDetailModal from "../../features/MembershipFee/MembershipFeeDetailModal";
import Table from "../../components/Table/Table";
import type { TableColumn } from "../../components/Table/Table";
import type { MainContext, PageAction } from "../../layouts/MainScreen/MainScreen";
import { usePermission } from "../../hooks/usePermission";
import {
  formatMembershipFeeAmount,
  membershipFeeStatusLabels,
  addMembershipFeePayment,
  getMembershipFeeCustomers,
  getMembershipFeeSnapshot,
  subscribeMembershipFees,
} from "../../data/membership-fee.mock";
import type {
  MembershipFeePayment,
  MembershipFeeRecord,
} from "../../types/typesMembershipFee";
import { downloadCsv } from "../../utils/downloadCsvCustomer";
import { searchItems } from "../../utils/search";
import { useTableParams } from "../../hooks/useTableParams";
import infoIcon from "../../assets/icons/fi_info.svg";
import styles from "./MembershipFee.module.css";

const MEMBERSHIP_FEE_PAGE_SIZE = 6;
const statusOptions: FilterOption[] = [
  { label: "Tất cả", value: "" },
  { label: membershipFeeStatusLabels.pending, value: "pending" },
  { label: membershipFeeStatusLabels.completed, value: "completed" },
];

type ListRow =
  | { kind: "fee"; fee: MembershipFeeRecord }
  | { kind: "total"; amount: number };

// Màn hình quản lý thu hội phí thành viên.
const MembershipFee = () => {
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();
  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    filters,
    setFilter,
  } = useTableParams({
    defaultFilters: {
      status: "",
      startDate: "",
      endDate: "",
    },
  });

  const dateRange: DateRangeValue = useMemo(
    () => ({
      startDate: filters.startDate,
      endDate: filters.endDate,
    }),
    [filters.startDate, filters.endDate],
  );

  const snapshot = useSyncExternalStore(
    subscribeMembershipFees,
    getMembershipFeeSnapshot,
  );
  const records = useMemo(() => {
    const names = new Map(
      getMembershipFeeCustomers().map((customer) => [
        customer.id,
        customer.name,
      ]),
    );
    return snapshot.map((record) => ({
      ...record,
      customerName: names.get(record.customerId) ?? record.customerName,
    }));
  }, [snapshot]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null,
  );
  const [notice, setNotice] = useState("");

  const filteredRecords = useMemo(() => {
    const searched = searchItems(records, search, (record) => [
      record.customerName,
      record.year,
      record.amount,
      formatMembershipFeeAmount(record.amount),
      membershipFeeStatusLabels[record.status],
    ]);
    return searched.filter(
      (record) =>
        (!filters.status || record.status === filters.status) &&
        (!dateRange.startDate || record.recordedDate >= dateRange.startDate) &&
        (!dateRange.endDate || record.recordedDate <= dateRange.endDate),
    );
  }, [records, search, filters.status, dateRange]);

  const handleAddMembershipFee = (payment: MembershipFeePayment) => {
    addMembershipFeePayment(payment);
    setIsAddOpen(false);
    setNotice("Đã thêm hội phí thành công.");
  };

  const total = useMemo(
    () => filteredRecords.reduce((sum, record) => sum + record.amount, 0),
    [filteredRecords],
  );
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredRecords.length / MEMBERSHIP_FEE_PAGE_SIZE)),
  );
  const tableRows: ListRow[] =
    filteredRecords.length > 0
      ? [
          ...filteredRecords
            .slice(
              (currentPage - 1) * MEMBERSHIP_FEE_PAGE_SIZE,
              currentPage * MEMBERSHIP_FEE_PAGE_SIZE,
            )
            .map((fee): ListRow => ({ kind: "fee", fee })),
          { kind: "total", amount: total },
        ]
      : [];

  const handleExport = useCallback(() => {
    downloadCsv("quan-ly-hoi-phi.csv", [
      ["STT", "Tên Khách hàng", "Năm", "Số tiền phải thu", "Trạng thái"],
      ...filteredRecords.map((record, index) => [
        String(index + 1),
        record.customerName,
        String(record.year),
        String(record.amount),
        membershipFeeStatusLabels[record.status],
      ]),
      ["", "Tổng cộng", "", String(total), ""],
    ]);
  }, [filteredRecords, total]);

  useEffect(() => {
    const actions: PageAction[] = [];
    if (hasPermission("8.2")) {
      actions.push({ type: "add", text: "Thêm mới", onClick: () => setIsAddOpen(true) });
    }
    if (hasPermission("8.1")) {
      actions.push({ type: "export", text: "Xuất file (.csv)", onClick: handleExport });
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
          ? (currentPage - 1) * MEMBERSHIP_FEE_PAGE_SIZE + index + 1
          : "",
    },
    {
      key: "name",
      title: "Tên Khách hàng",
      width: "23.5%",
      render: (_, row) =>
        row.kind === "fee" ? row.fee.customerName : "Tổng cộng",
    },
    {
      key: "year",
      title: "Năm",
      width: "8.5%",
      align: "center",
      render: (_, row) => (row.kind === "fee" ? row.fee.year : ""),
    },
    {
      key: "amount",
      title: "Số tiền phải thu",
      width: "20%",
      align: "right",
      render: (_, row) =>
        formatMembershipFeeAmount(
          row.kind === "fee" ? row.fee.amount : row.amount,
        ),
    },
    {
      key: "status",
      title: "Trạng thái",
      width: "23%",
      render: (_, row) =>
        row.kind === "fee" ? (
          <Status
            text={membershipFeeStatusLabels[row.fee.status]}
            status={row.fee.status === "pending" ? "error" : "success"}
            className={styles.feeStatus}
          />
        ) : (
          ""
        ),
    },
    {
      key: "action",
      title: "Hành động",
      width: "20%",
      align: "center",
      render: (_, row) =>
        row.kind === "fee" && hasPermission("8.1") ? (
          <button
            type="button"
            className={styles.infoButton}
            aria-label={`Chi tiết hội phí của ${row.fee.customerName}`}
            onClick={() => setSelectedCustomerId(row.fee.customerId)}
          >
            <img className={styles.infoIcon} src={infoIcon} alt="" />
          </button>
        ) : (
          ""
        ),
    },
  ];

  return (
    <section
      className={`content ${styles.page}`}
      aria-labelledby="membership-fee-title"
    >
      <h1 id="membership-fee-title" className="h1">
        Quản lý hội phí
      </h1>
      <div className={styles.toolbar}>
        <div className={styles.filters}>
          <DateRangePicker
            label="Thời gian"
            value={dateRange}
            onChange={(val) => {
              setFilter("startDate", val.startDate);
              setFilter("endDate", val.endDate);
            }}
          />
          <Filter
            label="Trạng thái"
            options={statusOptions}
            value={filters.status}
            className={styles.statusFilter}
            onChange={(val) => setFilter("status", val)}
          />
        </div>
        <Search
          value={searchInput}
          placeholder="Từ khóa"
          className={styles.search}
          onChange={setSearchInput}
        />
      </div>
      {notice && (
        <p role="status" className={styles.notice}>
          {notice}
        </p>
      )}
      <Table
        columns={columns}
        data={tableRows}
        rowKey={(row) => (row.kind === "fee" ? row.fee.id : "total")}
        className={styles.table}
        hasTotalRow
      />
      <Pagination
        total={filteredRecords.length}
        currentPage={currentPage}
        onChange={setPage}
        pageSize={MEMBERSHIP_FEE_PAGE_SIZE}
        className={styles.pagination}
      />
      <AddMembershipFeeModal
        open={isAddOpen}
        records={records}
        onClose={() => setIsAddOpen(false)}
        onSubmit={handleAddMembershipFee}
      />
      <MembershipFeeDetailModal
        open={selectedCustomerId !== null}
        customerId={selectedCustomerId}
        records={records}
        onClose={() => setSelectedCustomerId(null)}
      />
    </section>
  );
};

export default MembershipFee;
