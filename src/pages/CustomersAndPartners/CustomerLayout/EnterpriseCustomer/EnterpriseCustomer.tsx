import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import Pagination from "../../../../components/Pagination/Pagination";
import Filter from "../../../../components/Filter/Filter";
import Status from "../../../../components/Status/Status";
import Table from "../../../../components/Table/Table";
import styles from "../CustomerList.module.css";
import type { TableColumn } from "../../../../components/Table/Table";
import ListToolbar from "../../../../features/Customers/ListToolBar/ListToolBar";
import ActionMenu from "../../../../components/ActionMenu/ActionMenu";
import ConfirmModal from "../../../../components/ConfirmModal/ConfirmModal";
import CsvImportResultModal from "../../../../features/Customers/CsvImportResultModal";
import type { ActionMenuOption } from "../../../../components/ActionMenu/ActionMenu";
import {
  MainContext,
  PageAction,
} from "../../../../layouts/MainScreen/MainScreen";
import { toast } from "../../../../utils/toast";
import type { ActiveFilterChip } from "../../../../components/ResponsiveToolbar/ResponsiveToolbar";
import useTableParams from "../../../../hooks/useTableParams";
import { addressOptions } from "../../../../constants/options";
import {
  buildFilterMeta,
  FilterMeta,
} from "../../../../utils/optionsCustomer";
import { date, exportTableCsv } from "../../../../utils/downloadCsvCustomer";
import { isAbortError } from "../../../../services/apiHelper";
import { getErrorMessage } from "../../../../utils/errorMessage";
import {
  deleteEnterpriseCustomer,
  getCountEnterprise,
  getListEnterprise,
  importEnterpriseCsv,
  type MemberCsvImportResult,
} from "../../../../services/apiEnterpriseCustomer";
import { EnterpriseFormValues } from "../../../../types/typesCustomer";
import { usePermission } from "../../../../hooks/usePermission";
import { useCategoryOptions } from "../../../../hooks/useCategoryOptions";
import { useMemberDeleteConfirm } from "../../../../hooks/useMemberDeleteConfirm";
import { usePageSize } from "../../../../context/PageSizeContext";

type EnterpriseRow = {
  loginCode: string;
  nameVi: string;
  field: string;
  markets: string;
  targetCustomers: string;
  isActive: boolean;
};

type EnterpriseCategoryMeta = {
  field: FilterMeta;
  market: FilterMeta;
  target: FilterMeta;
};

const addressFilterOptions = buildFilterMeta(addressOptions).filterOptions;

// Đổi trạng thái hoạt động (true/false) thành chữ hiển thị.
const statusText = (isActive: boolean) =>
  isActive ? "Đang hoạt động" : "Ngưng hoạt động";

// Chuyển đổi dữ liệu khách hàng doanh nghiệp sang định dạng hiển thị trên bảng qua getLabel.
const handleToEnterpriseRow = (
  enterprises: EnterpriseFormValues[],
  { field, market, target }: EnterpriseCategoryMeta,
): EnterpriseRow[] => {
  // Ánh xạ dữ liệu doanh nghiệp sang dòng hiển thị với hàm tra cứu getLabel O(1).
  return enterprises.map((item) => ({
    loginCode: item.loginCode,
    nameVi: item.nameVi,
    field: field.getLabel(item.field),
    markets: market.getLabel(item.markets),
    targetCustomers: target.getLabel(item.targetCustomers),
    isActive: Boolean(item.isActive),
  }));
};

// Trang danh sách khách hàng doanh nghiệp: tìm kiếm, lọc, phân trang, nhập/xuất CSV và menu hành động.
const EnterpriseCustomer = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const [enterprises, setEnterprises] = useState<EnterpriseFormValues[]>([]);
  const {
    deleteCode,
    deleteWarning,
    openDeleteConfirm,
    closeDeleteConfirm,
  } = useMemberDeleteConfirm();
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<MemberCsvImportResult | null>(
    null,
  );
  const { hasPermission } = usePermission();
  const pageSize = usePageSize();

  // Tạo danh sách mục menu hành động cho khách hàng doanh nghiệp.
  const getMenuItems = (loginCode: string): ActionMenuOption[] => {
    const items: ActionMenuOption[] = [
      {
        key: "detail",
        label: "Chi tiết",
        path: `/customers/enterprise/${loginCode}`,
      },
    ];
    if (hasPermission("4.3")) {
      items.push({
        key: "edit",
        label: "Chỉnh sửa",
        path: `/customers/enterprise/${loginCode}/edit`,
      });
    }
    items.push(
      {
        key: "sponsor-history",
        label: "Lịch sử tài trợ",
        path: `/customers/enterprise/${loginCode}/sponsor-history`,
      },
      {
        key: "fee-history",
        label: "Lịch sử đóng hội phí",
        path: `/customers/enterprise/${loginCode}/fee-history`,
      },
    );
    if (hasPermission("4.2")) {
      items.push({
        key: "delete",
        label: "Xóa",
        danger: true,
      });
    }
    return items;
  };

  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    flushSearch,
    filters,
    setFilter,
    setMultipleFilters,
  } = useTableParams({
    defaultFilters: {
      field: "",
      market: "",
      target: "",
      address: "",
    },
  });

  const { fields, markets, targetCustomers } = useCategoryOptions({
    fields: true,
    markets: true,
    targetCustomers: true,
  });

  const categoryMeta = useMemo<EnterpriseCategoryMeta>(
    () => ({
      field: buildFilterMeta(fields),
      market: buildFilterMeta(markets),
      target: buildFilterMeta(targetCustomers),
    }),
    [fields, markets, targetCustomers],
  );

  const rows = useMemo<EnterpriseRow[]>(() => {
    return handleToEnterpriseRow(enterprises, categoryMeta);
  }, [enterprises, categoryMeta]);

  // Tải danh sách trang hiện tại của khách hàng doanh nghiệp từ API.
  const fetchList = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(false);
      try {
        const list = await getListEnterprise({
          pageNumber: page,
          pageSize,
          field: filters.field,
          market: filters.market,
          targetCustomer: filters.target,
          address: filters.address,
          searchText: search,
          signal,
        });
        if (signal?.aborted) return;
        setEnterprises(list);
      } catch (err) {
        if (signal?.aborted || isAbortError(err)) return;
        setEnterprises([]);
        setError(true);
        console.error("Lỗi lấy danh sách doanh nghiệp:", err);
        toast.error("Không thể tải danh sách doanh nghiệp. Vui lòng thử lại!");
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [
      page,
      pageSize,
      filters.field,
      filters.market,
      filters.target,
      filters.address,
      search,
    ],
  );

  // Tải tổng số lượng khách hàng doanh nghiệp theo bộ lọc từ API.
  const fetchCount = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const count = await getCountEnterprise({
          field: filters.field,
          market: filters.market,
          targetCustomer: filters.target,
          address: filters.address,
          searchText: search,
          signal,
        });
        if (signal?.aborted) return;
        setTotal(count);
      } catch (err) {
        if (signal?.aborted || isAbortError(err)) return;
        console.error("Lỗi lấy số lượng doanh nghiệp:", err);
      }
    },
    [filters.field, filters.market, filters.target, filters.address, search],
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchList(controller.signal);
    return () => {
      controller.abort();
    };
  }, [fetchList]);

  useEffect(() => {
    const controller = new AbortController();
    fetchCount(controller.signal);
    return () => {
      controller.abort();
    };
  }, [fetchCount]);

  const prevPageSizeRef = useRef(pageSize);
  useEffect(() => {
    if (prevPageSizeRef.current === pageSize) return;
    prevPageSizeRef.current = pageSize;
    if (total > 0) {
      const lastPage = Math.max(1, Math.ceil(total / pageSize));
      if (page > lastPage) {
        setPage(lastPage);
      }
    }
  }, [pageSize, total, page, setPage]);

  // Xóa khách hàng doanh nghiệp theo mã.
  const handleConfirmDelete = async () => {
    if (!deleteCode || deleting) return;
    setDeleting(true);
    try {
      await deleteEnterpriseCustomer(deleteCode);
      const isLastItemOnPage = enterprises.length === 1 && page > 1;
      if (isLastItemOnPage) {
        setPage(page - 1);
        await fetchCount();
      } else {
        await Promise.all([fetchList(), fetchCount()]);
      }
    } catch (err) {
      console.error("Lỗi xóa khách hàng doanh nghiệp:", err);
    } finally {
      setDeleting(false);
      closeDeleteConfirm();
    }
  };

  const exportingRef = useRef(false);
  // Xuất toàn bộ dữ liệu khách hàng doanh nghiệp theo bộ lọc ra file CSV.
  const handleExportCsv = useCallback(async () => {
    if (exportingRef.current) return;
    exportingRef.current = true;
    setExporting(true);
    try {
      await exportTableCsv<EnterpriseFormValues>({
        filename: `danh-sach-doanh-nghiep-${date}.csv`,
        headers: [
          "STT",
          "Mã Khách hàng",
          "Tên khách hàng",
          "Lĩnh vực",
          "Thị trường",
          "Khách hàng mục tiêu",
          "Tình trạng hoạt động",
        ],
        fetchData: async () => {
          const totalCount = await getCountEnterprise({
            field: filters.field,
            market: filters.market,
            targetCustomer: filters.target,
            address: filters.address,
            searchText: search,
          });
          if (!totalCount) return [];
          return getListEnterprise({
            pageNumber: 1,
            pageSize: totalCount,
            field: filters.field,
            market: filters.market,
            targetCustomer: filters.target,
            address: filters.address,
            searchText: search,
          });
        },
        mapRow: (item, index) => {
          const row = handleToEnterpriseRow([item], categoryMeta)[0];
          return [
            String(index + 1),
            row?.loginCode || "",
            row?.nameVi || "",
            row?.field || "",
            row?.markets || "",
            row?.targetCustomers || "",
            statusText(row?.isActive),
          ];
        },
      });
    } finally {
      exportingRef.current = false;
      setExporting(false);
    }
  }, [filters, search, categoryMeta]);

  const handleExportCsvRef = useRef(handleExportCsv);
  useEffect(() => {
    handleExportCsvRef.current = handleExportCsv;
  }, [handleExportCsv]);

  // Nhập dữ liệu khách hàng doanh nghiệp từ file CSV (mặc định gửi VietQR & kích hoạt khi đóng phí).
  const importCsv = useCallback(
    async (file: File) => {
      if (importing) return;
      setImporting(true);
      try {
        const result = await importEnterpriseCsv(file, true, true);
        setImportResult(result);
        const waiting = Number(result.waitingPaymentCount ?? 0);
        const completed = Number(result.completedCount ?? 0);
        if (waiting > 0) {
          toast.success(
            `Đã gửi yêu cầu đóng phí qua VietQR cho ${waiting} hồ sơ doanh nghiệp.`,
          );
        } else if (completed > 0) {
          toast.success(`Đã nhập thành công ${completed} doanh nghiệp.`);
        } else {
          toast.info(
            `Đã xử lý ${result.totalRows ?? 0} dòng (bỏ qua ${result.skippedCount ?? 0}).`,
          );
        }
        if (completed > 0 || waiting > 0) {
          await Promise.all([fetchList(), fetchCount()]);
        }
      } catch (err) {
        toast.error(
          getErrorMessage(err, "Nhập file CSV doanh nghiệp thất bại."),
        );
      } finally {
        setImporting(false);
      }
    },
    [importing, fetchList, fetchCount],
  );

  const importCsvRef = useRef(importCsv);
  useEffect(() => {
    importCsvRef.current = importCsv;
  }, [importCsv]);

  useEffect(() => {
    const actions: PageAction[] = [];
    // Quyền 4.4: Thêm mới và Nhập file CSV (Import)
    if (hasPermission("4.4")) {
      actions.push(
        {
          type: "add",
          onClick: () => navigate("/customers/enterprise/new"),
        },
        {
          type: "upload",
          loading: importing,
          onFileSelect: (file) => importCsvRef.current(file),
        },
      );
    }
    // Quyền 4.1: Xem danh sách và Xuất file CSV (Export)
    if (hasPermission("4.1")) {
      actions.push({
        type: "export",
        loading: exporting,
        onClick: () => handleExportCsvRef.current(),
      });
    }
    setActions(actions);
    return () => setActions([]);
  }, [setActions, navigate, hasPermission, exporting, importing]);

  const columns: TableColumn<EnterpriseRow>[] = [
    {
      key: "index",
      title: "STT",
      width: "6%",
      align: "center",
      render: (_value, _record, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: "code",
      title: "Mã Khách hàng",
      dataIndex: "loginCode",
      width: "13%",
      align: "center",
    },
    {
      key: "nameVi",
      title: "Tên khách hàng",
      dataIndex: "nameVi",
      width: "14%",
    },
    {
      key: "field",
      title: "Lĩnh vực",
      dataIndex: "field",
      width: "9%",
    },
    {
      key: "markets",
      title: "Thị trường",
      dataIndex: "markets",
      width: "11%",
    },
    {
      key: "targetCustomers",
      title: "Khách hàng mục tiêu",
      dataIndex: "targetCustomers",
      width: "18%",
    },
    {
      key: "status",
      title: "Tình trạng hoạt động",
      width: "18%",
      render: (_value, record) => (
        <Status
          status={record.isActive ? "success" : "error"}
          text={statusText(record.isActive)}
        />
      ),
    },
    {
      key: "actions",
      title: "Hành động",
      width: "11%",
      align: "center",
      render: (_value, record) => (
        <ActionMenu
          variant="secondary"
          items={getMenuItems(record.loginCode)}
          onSelect={(key) => {
            if (key === "delete") {
              void openDeleteConfirm(record.loginCode);
            }
          }}
        />
      ),
    },
  ];

  const activeFilters = useMemo<ActiveFilterChip[]>(() => {
    const chips: ActiveFilterChip[] = [];
    if (filters.field) {
      chips.push({
        key: "field",
        label: "Lĩnh vực",
        valueLabel: categoryMeta.field.getLabel(filters.field) || filters.field,
        onRemove: () => setFilter("field", ""),
      });
    }
    if (filters.market) {
      chips.push({
        key: "market",
        label: "Thị trường",
        valueLabel: categoryMeta.market.getLabel(filters.market) || filters.market,
        onRemove: () => setFilter("market", ""),
      });
    }
    if (filters.target) {
      chips.push({
        key: "target",
        label: "Khách hàng mục tiêu",
        valueLabel: categoryMeta.target.getLabel(filters.target) || filters.target,
        onRemove: () => setFilter("target", ""),
      });
    }
    if (filters.address) {
      chips.push({
        key: "address",
        label: "Địa chỉ",
        valueLabel:
          addressFilterOptions.find((opt) => opt.value === filters.address)
            ?.label ?? filters.address,
        onRemove: () => setFilter("address", ""),
      });
    }
    return chips;
  }, [
    filters.field,
    filters.market,
    filters.target,
    filters.address,
    categoryMeta,
    setFilter,
  ]);

  return (
    <>
      <div className={`frame ${styles.list} ${styles.enterpriseList}`}>
        <ListToolbar
          keyword={searchInput}
          onKeywordChange={setSearchInput}
          onKeyDown={(e) => e.key === "Enter" && flushSearch()}
          activeFilters={activeFilters}
          onClearFilters={() =>
            setMultipleFilters({ field: "", market: "", target: "", address: "" })
          }
        >
          <Filter
            label="Lĩnh vực"
            options={categoryMeta.field.filterOptions}
            value={filters.field}
            onChange={(val) => setFilter("field", val)}
          />
          <Filter
            label="Thị trường"
            options={categoryMeta.market.filterOptions}
            value={filters.market}
            onChange={(val) => setFilter("market", val)}
          />
          <Filter
            label="Khách hàng mục tiêu"
            options={categoryMeta.target.filterOptions}
            value={filters.target}
            onChange={(val) => setFilter("target", val)}
          />
          <Filter
            label="Địa chỉ"
            options={addressFilterOptions}
            value={filters.address}
            onChange={(val) => setFilter("address", val)}
          />
        </ListToolbar>
        <Table<EnterpriseRow>
          columns={columns}
          data={loading ? [] : rows}
          rowKey="loginCode"
          loading={loading}
          error={error}
          className={styles.enterpriseTable}
        />
      </div>

      <div>
        <Pagination
          total={total}
          currentPage={page}
          pageSize={pageSize}
          onChange={setPage}
        />
      </div>

      <ConfirmModal
        open={Boolean(deleteCode)}
        loading={deleting}
        type="danger"
        message={`Bạn có chắc chắn muốn xóa khách hàng "${deleteCode}" không?`}
        warningMessage={deleteWarning}
        onCancel={() => {
          if (!deleting) closeDeleteConfirm();
        }}
        onConfirm={handleConfirmDelete}
      />

      <CsvImportResultModal
        result={importResult}
        title="Kết quả nhập CSV Doanh nghiệp"
        onClose={() => setImportResult(null)}
      />
    </>
  );
};

export default EnterpriseCustomer;
