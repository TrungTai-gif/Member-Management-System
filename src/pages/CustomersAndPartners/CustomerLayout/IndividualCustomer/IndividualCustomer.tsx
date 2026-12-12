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
import { boardTitleOptions } from "../../../../constants/options";
import {
  buildFilterMeta,
  FilterMeta,
} from "../../../../utils/optionsCustomer";
import { date, exportTableCsv } from "../../../../utils/downloadCsvCustomer";
import { isAbortError } from "../../../../services/apiHelper";
import { getErrorMessage } from "../../../../utils/errorMessage";
import {
  deleteIndividualCustomer,
  getCountIndividual,
  getListIndividual,
  importIndividualCsv,
  type MemberCsvImportResult,
} from "../../../../services/apiIndividualCustomer";
import { IndividualFormState } from "../../../../types/typesCustomer";
import {
  MainContext,
  PageAction,
} from "../../../../layouts/MainScreen/MainScreen";
import { toast } from "../../../../utils/toast";
import type { ActiveFilterChip } from "../../../../components/ResponsiveToolbar/ResponsiveToolbar";
import useTableParams from "../../../../hooks/useTableParams";
import { usePermission } from "../../../../hooks/usePermission";
import { useCategoryOptions } from "../../../../hooks/useCategoryOptions";
import { useMemberDeleteConfirm } from "../../../../hooks/useMemberDeleteConfirm";
import { usePageSize } from "../../../../context/PageSizeContext";

type IndividualRow = {
  loginCode: string;
  name: string;
  position: string;
  unit: string;
  field: string;
  boardTitle: string;
  isActive: boolean;
};

type IndividualCategoryMeta = {
  industry: FilterMeta;
  field: FilterMeta;
};

const boardTitleMeta = buildFilterMeta(boardTitleOptions);

// Đổi trạng thái hoạt động (true/false) thành chữ hiển thị.
const statusText = (isActive: boolean) =>
  isActive ? "Đang hoạt động" : "Ngưng hoạt động";

// Chuyển đổi dữ liệu khách hàng cá nhân sang định dạng hiển thị trên bảng qua getLabel.
const handleToIndividualRow = (
  individuals: IndividualFormState[],
  { field }: IndividualCategoryMeta,
): IndividualRow[] => {
  // Ánh xạ dữ liệu cá nhân sang dòng hiển thị trên bảng với hàm getLabel O(1).
  return individuals.map((item) => ({
    loginCode: item.loginCode,
    name: item.fullName,
    position: item.position,
    unit: item.unit,
    field: field.getLabel(item.field),
    boardTitle:
      item.isBoard === "yes" ? boardTitleMeta.getLabel(item.boardTitle) : "",
    isActive: Boolean(item.isActive),
  }));
};

// Trang danh sách khách hàng cá nhân: tìm kiếm, lọc, phân trang, nhập/xuất CSV và menu hành động.
const IndividualCustomer = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const [individuals, setIndividuals] = useState<IndividualFormState[]>([]);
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

  // Tạo danh sách mục menu hành động cho khách hàng cá nhân.
  const getMenuItems = (loginCode: string): ActionMenuOption[] => {
    const items: ActionMenuOption[] = [
      {
        key: "detail",
        label: "Chi tiết",
        path: `/customers/individual/${loginCode}`,
      },
    ];
    if (hasPermission("5.3")) {
      items.push({
        key: "edit",
        label: "Chỉnh sửa",
        path: `/customers/individual/${loginCode}/edit`,
      });
    }
    items.push(
      {
        key: "sponsor-history",
        label: "Lịch sử tài trợ",
        path: `/customers/individual/${loginCode}/sponsor-history`,
      },
      {
        key: "fee-history",
        label: "Lịch sử đóng hội phí",
        path: `/customers/individual/${loginCode}/fee-history`,
      },
    );
    if (hasPermission("5.2")) {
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
      industry: "",
      field: "",
      boardTitle: "",
    },
  });

  const { industries, fields } = useCategoryOptions({
    industries: true,
    fields: true,
  });

  const categoryMeta = useMemo<IndividualCategoryMeta>(
    () => ({
      industry: buildFilterMeta(industries),
      field: buildFilterMeta(fields),
    }),
    [industries, fields],
  );

  const rows = useMemo<IndividualRow[]>(() => {
    return handleToIndividualRow(individuals, categoryMeta);
  }, [individuals, categoryMeta]);

  // Tải danh sách trang hiện tại của khách hàng cá nhân từ API.
  const fetchList = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(false);
      try {
        const list = await getListIndividual({
          pageNumber: page,
          pageSize,
          industry: filters.industry,
          field: filters.field,
          boardTitle: filters.boardTitle,
          searchText: search,
          signal,
        });
        if (signal?.aborted) return;
        setIndividuals(list);
      } catch (err) {
        if (signal?.aborted || isAbortError(err)) return;
        setIndividuals([]);
        setError(true);
        console.error("Lỗi lấy danh sách cá nhân:", err);
        toast.error("Không thể tải danh sách cá nhân. Vui lòng thử lại!");
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [page, pageSize, filters.industry, filters.field, filters.boardTitle, search],
  );

  // Tải tổng số lượng khách hàng cá nhân theo bộ lọc từ API.
  const fetchCount = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const count = await getCountIndividual({
          industry: filters.industry,
          field: filters.field,
          boardTitle: filters.boardTitle,
          searchText: search,
          signal,
        });
        if (signal?.aborted) return;
        setTotal(count);
      } catch (err) {
        if (signal?.aborted || isAbortError(err)) return;
        console.error("Lỗi lấy số lượng cá nhân:", err);
      }
    },
    [filters.industry, filters.field, filters.boardTitle, search],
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

  // Xóa khách hàng cá nhân theo mã.
  const handleConfirmDelete = async () => {
    if (!deleteCode || deleting) return;
    setDeleting(true);
    try {
      await deleteIndividualCustomer(deleteCode);
      const isLastItemOnPage = individuals.length === 1 && page > 1;
      if (isLastItemOnPage) {
        setPage(page - 1);
        await fetchCount();
      } else {
        await Promise.all([fetchList(), fetchCount()]);
      }
    } catch (err) {
      console.error("Lỗi xóa khách hàng cá nhân:", err);
    } finally {
      setDeleting(false);
      closeDeleteConfirm();
    }
  };

  const exportingRef = useRef(false);
  // Xuất toàn bộ dữ liệu khách hàng cá nhân theo bộ lọc ra file CSV.
  const handleExportCsv = useCallback(async () => {
    if (exportingRef.current) return;
    exportingRef.current = true;
    setExporting(true);
    try {
      await exportTableCsv<IndividualFormState>({
      filename: `danh-sach-ca-nhan-${date}.csv`,
      headers: [
        "STT",
        "Mã Khách hàng",
        "Họ và tên",
        "Chức vụ",
        "Đơn vị",
        "Lĩnh vực",
        "Chức danh BCH",
        "Tình trạng hoạt động",
      ],
      fetchData: async () => {
        const totalCount = await getCountIndividual({
          industry: filters.industry,
          field: filters.field,
          boardTitle: filters.boardTitle,
          searchText: search,
        });
        if (!totalCount) return [];
        return getListIndividual({
          pageNumber: 1,
          pageSize: totalCount,
          industry: filters.industry,
          field: filters.field,
          boardTitle: filters.boardTitle,
          searchText: search,
        });
      },
      mapRow: (item, index) => {
        const row = handleToIndividualRow([item], categoryMeta)[0];
        return [
          String(index + 1),
          row?.loginCode || "",
          row?.name || "",
          row?.position || "",
          row?.unit || "",
          row?.field || "",
          row?.boardTitle || "",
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

  // Nhập dữ liệu hội viên cá nhân từ file CSV (mặc định gửi VietQR & kích hoạt khi đóng phí).
  const importCsv = useCallback(
    async (file: File) => {
      if (importing) return;
      setImporting(true);
      try {
        const result = await importIndividualCsv(file, true, true);
        setImportResult(result);
        const waiting = Number(result.waitingPaymentCount ?? 0);
        const completed = Number(result.completedCount ?? 0);
        if (waiting > 0) {
          toast.success(
            `Đã gửi yêu cầu đóng phí qua VietQR cho ${waiting} hồ sơ cá nhân.`,
          );
        } else if (completed > 0) {
          toast.success(`Đã nhập thành công ${completed} hội viên cá nhân.`);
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
          getErrorMessage(err, "Nhập file CSV hội viên cá nhân thất bại."),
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

    // Quyền 5.4: Thêm mới và Nhập file CSV (Import)
    if (hasPermission("5.4")) {
      actions.push(
        {
          type: "add",
          onClick: () => navigate("/customers/individual/new"),
        },
        {
          type: "upload",
          loading: importing,
          onFileSelect: (file) => importCsvRef.current(file),
        },
      );
    }

    // Quyền 5.1: Xem danh sách và Xuất file CSV (Export)
    if (hasPermission("5.1")) {
      actions.push({
        type: "export",
        loading: exporting,
        onClick: () => handleExportCsvRef.current(),
      });
    }

    setActions(actions);
    return () => setActions([]);
  }, [setActions, navigate, hasPermission, exporting, importing]);

  const columns: TableColumn<IndividualRow>[] = [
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
      width: "14%",
      align: "center",
    },
    {
      key: "name",
      title: "Họ và tên",
      dataIndex: "name",
      width: "11%",
    },
    {
      key: "position",
      title: "Chức vụ",
      dataIndex: "position",
      width: "9%",
    },
    {
      key: "unit",
      title: "Đơn vị",
      dataIndex: "unit",
      width: "8%",
    },
    {
      key: "field",
      title: "Lĩnh vực",
      dataIndex: "field",
      width: "9%",
    },
    {
      key: "boardTitle",
      title: "Chức danh BCH",
      dataIndex: "boardTitle",
      width: "14%",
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
    if (filters.industry) {
      chips.push({
        key: "industry",
        label: "Ngành nghề",
        valueLabel: categoryMeta.industry.getLabel(filters.industry) || filters.industry,
        onRemove: () => setFilter("industry", ""),
      });
    }
    if (filters.field) {
      chips.push({
        key: "field",
        label: "Lĩnh vực",
        valueLabel: categoryMeta.field.getLabel(filters.field) || filters.field,
        onRemove: () => setFilter("field", ""),
      });
    }
    if (filters.boardTitle) {
      chips.push({
        key: "boardTitle",
        label: "Chức danh BCH",
        valueLabel: boardTitleMeta.getLabel(filters.boardTitle) || filters.boardTitle,
        onRemove: () => setFilter("boardTitle", ""),
      });
    }
    return chips;
  }, [filters.industry, filters.field, filters.boardTitle, categoryMeta, setFilter]);

  return (
    <>
      <div className={`frame ${styles.list}`}>
        <ListToolbar
          keyword={searchInput}
          onKeywordChange={setSearchInput}
          onKeyDown={(e) => e.key === "Enter" && flushSearch()}
          activeFilters={activeFilters}
          onClearFilters={() =>
            setMultipleFilters({ industry: "", field: "", boardTitle: "" })
          }
        >
          <Filter
            label="Ngành nghề"
            options={categoryMeta.industry.filterOptions}
            value={filters.industry}
            onChange={(val) => setFilter("industry", val)}
          />
          <Filter
            label="Lĩnh vực"
            options={categoryMeta.field.filterOptions}
            value={filters.field}
            onChange={(val) => setFilter("field", val)}
          />
          <Filter
            label="Chức danh BCH"
            options={boardTitleMeta.filterOptions}
            value={filters.boardTitle}
            onChange={(val) => setFilter("boardTitle", val)}
          />
        </ListToolbar>
        <Table<IndividualRow>
          columns={columns}
          data={loading ? [] : rows}
          rowKey="loginCode"
          loading={loading}
          error={error}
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
        title="Kết quả nhập CSV Hội viên Cá nhân"
        onClose={() => setImportResult(null)}
      />
    </>
  );
};

export default IndividualCustomer;
