import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useOutletContext } from "react-router-dom";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import DateRangePicker, {
  type DateRangeValue,
} from "../../components/DateRangePicker/DateRangePicker";
import Pagination from "../../components/Pagination/Pagination";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../../components/ResponsiveToolbar/ResponsiveToolbar";
import Search from "../../components/Search/Search";
import Table, { type TableColumn } from "../../components/Table/Table";
import SponsorModal from "../../features/Sponsor/SponsorModal";
import type {
  MainContext,
  PageAction,
} from "../../layouts/MainScreen/MainScreen";
import { usePermission } from "../../hooks/usePermission";
import { useTableParams } from "../../hooks/useTableParams";
import {
  addSponsor,
  deleteSponsor,
  getCountSponsor,
  getListSponsor,
} from "../../services/apiSponsor";
import { isAbortError } from "../../services/apiHelper";
import { getErrorMessage } from "../../utils/errorMessage";
import type {
  SponsorCustomer,
  SponsorDisplayRecord,
  SponsorRecord,
} from "../../types/typesDonation";
import { getProfile } from "../../services/apiAuth";
import { mapSponsorList } from "../../utils/mapper/mapperSponsor";
import { toDateKey } from "../../utils/date";
import { date, exportTableCsv } from "../../utils/downloadCsvCustomer";
import { toast } from "../../utils/toast";
import infoIcon from "../../assets/icons/fi_info.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";
import styles from "./Sponsor.module.css";
import { usePageSize } from "../../context/PageSizeContext";

const defaultFilters = { memberCode: "" };
type SponsorRow = SponsorDisplayRecord & { total?: boolean };

// Hiển thị danh sách tài trợ và các thao tác theo quyền người dùng.
const Sponsor = () => {
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();
  const pageSize = usePageSize();
  const canRead = hasPermission("9.1");
  const canAdd = canRead && hasPermission("9.3");
  const canDelete = canRead && hasPermission("9.2");
  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    flushSearch,
    filters,
  } = useTableParams({ defaultFilters });
  const memberCode = filters.memberCode.trim() || "All";
  // Mặc định từ ngày đầu đến ngày cuối tháng hiện tại.
  const [dateRange, setDateRange] = useState<DateRangeValue>(() => {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return { startDate: toDateKey(start), endDate: toDateKey(end) };
  });
  // Dùng toàn bộ miền DateTime khi người dùng chưa giới hạn ngày.
  const from = dateRange.startDate
    ? `${dateRange.startDate}T00:00:00Z`
    : "0001-01-01T00:00:00Z";
  const to = dateRange.endDate
    ? `${dateRange.endDate}T23:59:59.999Z`
    : "9999-12-31T23:59:59.9999999Z";
  const [records, setRecords] = useState<SponsorRecord[]>([]);
  const [customers, setCustomers] = useState<SponsorCustomer[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [totalAmount, setTotalAmount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [countReloadKey, setCountReloadKey] = useState(0);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedInfoId, setSelectedInfoId] = useState<number | null>(null);
  const [selectedDeleteId, setSelectedDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);
  const [exporting, setExporting] = useState(false);
  const exportingRef = useRef(false);
  const pageActive = useRef(false);
  const sponsors = mapSponsorList(records, customers);
  const selectedRecord = sponsors.find(
    (record) => record.id === selectedInfoId,
  );
  const lookupCode = selectedRecord?.memberCode || (isAddOpen && memberCode !== "All" ? memberCode : "");
  const hasCustomer = customers.some((customer) => customer.code === lookupCode);
  const cacheCustomer = useCallback((customer: SponsorCustomer) => {
    setCustomers(previous => [...previous.filter(item => item.code !== customer.code), customer]);
  }, []);

  // Chỉ cập nhật trang sau thao tác ghi khi người dùng vẫn ở màn hình này.
  useEffect(() => {
    pageActive.current = true;
    return () => {
      pageActive.current = false;
    };
  }, []);

  // Đóng các thao tác đang mở nếu quyền tương ứng không còn hiệu lực.
  useEffect(() => {
    if (!canAdd) setIsAddOpen(false);
    if (!canRead) setSelectedInfoId(null);
    if (!canDelete) setSelectedDeleteId(null);
  }, [canRead, canAdd, canDelete]);

  // Chi tiết tra đúng hồ sơ cần email; form thêm tự tải lựa chọn theo trang.
  useEffect(() => {
    if (!canRead) {
      setCustomers([]);
      return;
    }
    if (!lookupCode || hasCustomer) return;
    const controller = new AbortController();
    const fetchCustomers = async () => {
      try {
        const profile = await getProfile(lookupCode, controller.signal);
        if (!controller.signal.aborted) {
          cacheCustomer({ code: lookupCode, name: profile.fullName ?? "", email: profile.email ?? "" });
        }
      } catch (requestError) {
        if (
          !controller.signal.aborted &&
          !isAbortError(requestError) &&
          !(
            requestError instanceof Error &&
            requestError.message === "Không thể lấy thông tin profile"
          )
        ) {
          toast.error(
            getErrorMessage(
              requestError,
              "Không thể tải danh sách người tài trợ. Vui lòng thử lại!",
            ),
          );
        }
      }
    };
    void fetchCustomers();
    return () => controller.abort();
  }, [canRead, lookupCode, hasCustomer, cacheCustomer]);

  // Tải danh sách và bỏ kết quả khi người dùng đã đổi trang hoặc phạm vi.
  const fetchList = useCallback(
    async (signal: AbortSignal) => {
      setRecords([]);
      setError("");
      if (!canRead) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const params = { memberCode, from, to, searchText: search, signal };
        const response = await getListSponsor({
          ...params,
          pageNumber: page,
          pageSize,
        });
        if (!signal.aborted) {
          setRecords(response);
        }
      } catch (requestError) {
        if (!signal.aborted && !isAbortError(requestError)) {
          const message = getErrorMessage(
            requestError,
            "Không thể tải danh sách tài trợ. Vui lòng thử lại!",
          );
          setError(message);
          toast.error(message);
        }
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    },
    [memberCode, from, to, search, page, pageSize, canRead],
  );

  // Tải số bản ghi và tổng tiền theo bộ lọc, không gọi lại khi chỉ đổi trang.
  const fetchCount = useCallback(
    async (signal: AbortSignal) => {
      setTotal(null);
      setTotalAmount(null);
      if (!canRead) return;
      try {
        const response = await getCountSponsor({
          memberCode,
          from,
          to,
          searchText: search,
          signal,
        });
        if (!signal.aborted) {
          setTotal(response.count);
          setTotalAmount(response.sum ?? null);
        }
      } catch (requestError) {
        if (!signal.aborted && !isAbortError(requestError)) {
          setTotal(null);
          setTotalAmount(null);
        }
      }
    },
    [memberCode, from, to, search, canRead],
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchList(controller.signal);
    return () => controller.abort();
  }, [fetchList, reloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchCount(controller.signal);
    return () => controller.abort();
  }, [fetchCount, countReloadKey]);

  // Đưa trang hiện tại về giới hạn khi đã biết tổng số bản ghi.
  useEffect(() => {
    if (total === null) return;
    const lastPage = Math.max(1, Math.ceil(total / pageSize));
    if (page > lastPage) setPage(lastPage);
  }, [page, pageSize, total, setPage]);

  // Xuất toàn bộ tài trợ theo bộ lọc hiện tại, không phụ thuộc trang đang xem.
  const handleExport = useCallback(async () => {
    if (!canRead || exportingRef.current) return;
    exportingRef.current = true;
    if (pageActive.current) setExporting(true);
    try {
      await exportTableCsv<SponsorRecord>({
      filename: `danh-sach-tai-tro-${date}.csv`,
      headers: [
        "STT",
        "Tên Khách hàng",
        "Sản phẩm tài trợ",
        "Đơn vị",
        "Số lượng",
        "Thành tiền (VNĐ)",
        "Người nhận",
        "Ngày tài trợ",
      ],
      fetchData: async () => {
        const params = { memberCode, from, to, searchText: search };
        const { count } = await getCountSponsor(params);
        if (!count) return [];
        return getListSponsor({
          ...params,
          pageNumber: 1,
          pageSize: count,
        });
      },
      mapRow: (item, index) => {
        const record = mapSponsorList([item], customers)[0];
        return [
          String(index + 1),
          record.customerName ?? "",
          record.product ?? "",
          record.unit ?? "",
          record.quantity === undefined ? "" : String(record.quantity),
          record.quantity !== undefined && record.unitPrice !== undefined
            ? String(record.quantity * record.unitPrice)
            : "",
          record.receivedBy ?? "",
          record.date ?? "",
        ];
      },
      });
    } finally {
      exportingRef.current = false;
      if (pageActive.current) setExporting(false);
    }
  }, [canRead, memberCode, from, to, search, customers]);

  useEffect(() => {
    const actions: PageAction[] = [];
    if (canAdd)
      actions.push({
        type: "add",
        text: "Thêm mới",
        onClick: () => setIsAddOpen(true),
      });
    if (canRead)
      actions.push({
        type: "export",
        text: "Xuất file (.csv)",
        loading: exporting,
        onClick: handleExport,
      });
    setActions(actions);
    return () => setActions([]);
  }, [setActions, handleExport, canAdd, canRead, exporting]);

  // Chỉ đóng form và tải lại danh sách sau khi POST thành công.
  const handleAdd = async (input: FormData) => {
    if (!canAdd) throw new Error("Bạn không có quyền thêm tài trợ.");
    const response = await addSponsor(input);
    if (!response || typeof response !== "object") {
      throw new Error(
        "Chưa xác nhận được kết quả thêm tài trợ. Vui lòng kiểm tra danh sách trước khi gửi lại.",
      );
    }
    if ("msg" in response) {
      throw new Error(
        response.msg === "Member code does not exist"
          ? "Mã thành viên không tồn tại."
          : response.msg || "Không thể thêm tài trợ.",
      );
    }
    if (!response.id) throw new Error("Thông tin tài trợ trả về không hợp lệ.");
    if (!pageActive.current) return;
    setIsAddOpen(false);
    setPage(1);
    if (page === 1) setReloadKey((previous) => previous + 1);
    setCountReloadKey((previous) => previous + 1);
    toast.success("Đã thêm tài trợ thành công.");
  };

  // Chặn gửi DELETE lặp và thông báo kết quả xóa.
  const handleDelete = async () => {
    if (selectedDeleteId === null || deletingRef.current || !canDelete) return;
    deletingRef.current = true;
    setDeleting(true);
    try {
      const deleted = await deleteSponsor(selectedDeleteId);
      if (!deleted) throw new Error("Không thể xóa tài trợ. Vui lòng thử lại.");
      if (!pageActive.current) return;
      setSelectedDeleteId(null);
      setSelectedInfoId(null);
      if (records.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        setReloadKey((previous) => previous + 1);
      }
      setCountReloadKey((previous) => previous + 1);
      toast.success("Đã xóa tài trợ thành công.");
    } catch (requestError) {
      if (pageActive.current) {
        toast.error(
          getErrorMessage(
            requestError,
            "Không thể xóa tài trợ. Vui lòng thử lại!",
          ),
        );
      }
    } finally {
      deletingRef.current = false;
      if (pageActive.current) setDeleting(false);
    }
  };

  const rows: SponsorRow[] = sponsors.length
    ? [...sponsors, { id: -1, total: true }]
    : [];
  const columns: TableColumn<SponsorRow>[] = [
    {
      key: "index",
      title: "STT",
      width: "5%",
      align: "center",
      render: (_value, record, index) =>
        record.total ? "" : (page - 1) * pageSize + index + 1,
    },
    {
      key: "customer",
      title: "Tên Khách hàng",
      width: "15%",
      render: (_value, record) => (record.total ? "" : record.customerName),
    },
    {
      key: "product",
      title: "Sản phẩm tài trợ",
      width: "17%",
      render: (_value, record) =>
        record.total ? "Tổng cộng (VNĐ)" : record.product,
    },
    {
      key: "unit",
      title: "Đơn vị",
      width: "7%",
      render: (_value, record) => (record.total ? "" : record.unit),
    },
    {
      key: "quantity",
      title: "Số lượng",
      width: "9%",
      align: "center",
      render: (_value, record) => (record.total ? "" : record.quantity),
    },
    {
      key: "amount",
      title: "Thành tiền (VNĐ)",
      width: "15%",
      align: "right",
      render: (_value, record) =>
        record.total
          ? totalAmount?.toLocaleString("vi-VN")
          : record.unitPrice !== undefined && record.quantity !== undefined
            ? (record.unitPrice * record.quantity).toLocaleString("vi-VN")
            : undefined,
    },
    {
      key: "receivedBy",
      title: "Người nhận",
      dataIndex: "receivedBy",
      width: "11%",
      hideOnTablet: true,
      render: (_value, record) =>
        record.total ? "" : record.receivedBy || "--",
    },
    {
      key: "date",
      title: "Ngày tài trợ",
      width: "10%",
      align: "center",
      render: (_value, record) => (record.total ? "" : record.date),
    },
    {
      key: "actions",
      title: "Hành động",
      width: "11%",
      align: "center",
      render: (_value, record) =>
        record.total ? (
          ""
        ) : (
          <div className={styles.rowActions}>
            {canRead && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label={"Chi tiết tài trợ " + record.id}
                onClick={() => setSelectedInfoId(record.id)}
              >
                <img src={infoIcon} alt="" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                className={styles.iconButton}
                disabled={deleting}
                aria-label={"Xóa tài trợ " + record.id}
                onClick={() => setSelectedDeleteId(record.id)}
              >
                <img src={deleteIcon} alt="" />
              </button>
            )}
          </div>
        ),
    },
  ];

  const emptyText = !canRead
    ? "Bạn không có quyền xem tài trợ."
    : undefined;

  const formatShortDate = (iso: string) => {
    const parts = iso.split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
  };
  const activeFilters: ActiveFilterChip[] = [];
  if (dateRange.startDate || dateRange.endDate) {
    const label =
      dateRange.startDate && dateRange.endDate
        ? `${formatShortDate(dateRange.startDate)} – ${formatShortDate(dateRange.endDate)}`
        : dateRange.startDate
          ? `Từ ${formatShortDate(dateRange.startDate)}`
          : `Đến ${formatShortDate(dateRange.endDate)}`;
    activeFilters.push({
      key: "dateRange",
      label: "Ngày tài trợ",
      valueLabel: label,
      onRemove: () => {
        setDateRange({ startDate: "", endDate: "" });
        setPage(1);
      },
    });
  }

  return (
    <section
      className={"content " + styles.page}
      aria-labelledby="sponsor-title"
    >
      <h1 id="sponsor-title" className="h1">
        Danh sách tài trợ
      </h1>
      <ResponsiveToolbar
        tabletLayout="single"
        className={styles.toolbar}
        activeFilters={activeFilters}
        onClearFilters={() => {
          setDateRange({ startDate: "", endDate: "" });
          setPage(1);
        }}
        filters={
          <DateRangePicker
            label="Ngày tài trợ"
            value={dateRange}
            onChange={(value) => {
              setDateRange(value);
              setPage(1);
            }}
          />
        }
        search={
          <Search
            value={searchInput}
            placeholder="Từ khóa"
            className={styles.search}
            onChange={setSearchInput}
            onKeyDown={(event) => {
              if (event.key === "Enter") flushSearch();
            }}
          />
        }
      />
      <Table
        columns={columns}
        data={loading ? [] : rows}
        rowKey="id"
        className={styles.table}
        hasTotalRow={rows.length > 0}
        loading={loading}
        error={Boolean(error)}
        emptyText={emptyText}
      />
      {total !== null && (
        <Pagination
          total={total}
          currentPage={page}
          pageSize={pageSize}
          onChange={setPage}
          className={styles.pagination}
        />
      )}
      <SponsorModal
        open={(canAdd && isAddOpen) || (canRead && Boolean(selectedRecord))}
        record={selectedRecord}
        memberCode={memberCode === "All" ? "" : memberCode}
        customers={customers}
        onCustomerSelect={cacheCustomer}
        onClose={() => {
          setIsAddOpen(false);
          setSelectedInfoId(null);
        }}
        onSubmit={handleAdd}
      />
      {createPortal(
        <ConfirmModal
          open={canDelete && selectedDeleteId !== null}
          loading={deleting}
          message="Bạn chắc chắn muốn xóa tài trợ này?"
          onCancel={() => {
            if (!deletingRef.current) setSelectedDeleteId(null);
          }}
          onConfirm={handleDelete}
        />,
        document.body,
      )}
    </section>
  );
};

export default Sponsor;
