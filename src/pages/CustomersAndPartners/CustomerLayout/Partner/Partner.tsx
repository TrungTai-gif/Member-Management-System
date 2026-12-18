import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import Pagination from "../../../../components/Pagination/Pagination";
import Filter, { FilterOption } from "../../../../components/Filter/Filter";
import Status from "../../../../components/Status/Status";
import Table from "../../../../components/Table/Table";
import styles from "../CustomerList.module.css";
import type { TableColumn } from "../../../../components/Table/Table";
import ListToolbar from "../../../../features/Customers/ListToolBar/ListToolBar";
import ActionMenu from "../../../../components/ActionMenu/ActionMenu";
import ConfirmModal from "../../../../components/ConfirmModal/ConfirmModal";
import type { ActionMenuOption } from "../../../../components/ActionMenu/ActionMenu";
import {
  MainContext,
  PageAction,
} from "../../../../layouts/MainScreen/MainScreen";
import { date, exportTableCsv } from "../../../../utils/downloadCsvCustomer";
import { toast } from "../../../../utils/toast";
import type { ActiveFilterChip } from "../../../../components/ResponsiveToolbar/ResponsiveToolbar";
import useTableParams from "../../../../hooks/useTableParams";
import { usePermission } from "../../../../hooks/usePermission";
import { isAbortError } from "../../../../services/apiHelper";
import {
  deletePartnerApi,
  getCountPartner,
  getListPartner,
} from "../../../../services/apiPartner";
import { Partner as PartnerType, PartnerType as PartnerKind } from "../../../../types/typesPartner";
import { useMemberDeleteConfirm } from "../../../../hooks/useMemberDeleteConfirm";
import { usePageSize } from "../../../../context/PageSizeContext";

type PartnerRow = {
  loginCode: string;
  cardCode: string;
  name: string;
  partnerType: string;
  partnerTypeCode: PartnerKind;
  category: string;
  isActive: boolean;
};

const partnerTypeOptions: FilterOption[] = [
  { label: "Tất cả", value: "" },
  { label: "Đối tác cá nhân", value: "individual" },
  { label: "Đối tác doanh nghiệp", value: "company" },
];

const partnerCategoryOptions: FilterOption[] = [
  { label: "Tất cả", value: "" },
  { label: "Việt Nam", value: "vn" },
  { label: "Quốc tế", value: "intl" },
];

// Đổi trạng thái hoạt động (true/false) thành chữ hiển thị.
const statusText = (isActive: boolean) => {
  // Đổi trạng thái hoạt động (true/false) thành chữ hiển thị.
  return isActive ? "Đang hoạt động" : "Ngưng hoạt động";
};

// Ánh xạ danh sách đối tác sang dữ liệu hiển thị trên bảng.
const handleToPartnerRow = (partners: PartnerType[]): PartnerRow[] => {
  // Ánh xạ danh sách đối tác sang dữ liệu hiển thị trên bảng.
  return partners.map((item) => ({
    loginCode: item.loginCode,
    cardCode: item.cardCode || "",
    name: item.name,
    partnerType:
      item.partnerType === "individual"
        ? "Đối tác cá nhân"
        : "Đối tác doanh nghiệp",
    partnerTypeCode: item.partnerType,
    category: item.category === "intl" ? "Quốc tế" : "Việt Nam",
    isActive: Boolean(item.isActive),
  }));
};

// Trang danh sách đối tác: tìm kiếm, lọc, phân trang, xuất CSV và menu hành động.
const Partner = () => {
  // Trang danh sách đối tác: tìm kiếm, lọc, phân trang, xuất CSV và menu hành động.
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const [partners, setPartners] = useState<PartnerType[]>([]);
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
  const { hasPermission } = usePermission();
  const pageSize = usePageSize();

  // Tạo danh sách mục menu hành động cho đối tác.
  const getMenuItems = (
    loginCode: string,
    partnerType: PartnerKind,
  ): ActionMenuOption[] => {
    const items: ActionMenuOption[] = [
      {
        key: "detail",
        label: "Chi tiết",
        path: `/customers/partners/${loginCode}/detail`,
        state: { partnerType },
      },
    ];
    if (hasPermission("6.3")) {
      items.push({
        key: "edit",
        label: "Chỉnh sửa",
        path: `/customers/partners/${loginCode}/edit`,
        state: { partnerType },
      });
    }
    items.push({
      key: "sponsor-history",
      label: "Lịch sử tài trợ",
      path: `/customers/partners/${loginCode}/sponsor-history`,
    });
    if (hasPermission("6.2")) {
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
      type: "",
      category: "",
    },
  });

  const rows = useMemo<PartnerRow[]>(() => {
    return handleToPartnerRow(partners);
  }, [partners]);

  // Tải danh sách trang hiện tại của đối tác từ API.
  const fetchList = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(false);
      try {
        const list = await getListPartner({
          pageNumber: page,
          pageSize,
          isEnterprise: filters.type,
          isInternational: filters.category,
          searchText: search,
          signal,
        });
        if (signal?.aborted) return;
        setPartners(list);
      } catch (err) {
        if (signal?.aborted || isAbortError(err)) return;
        setPartners([]);
        setError(true);
        console.error("Lỗi lấy danh sách đối tác:", err);
        toast.error("Không thể tải danh sách đối tác. Vui lòng thử lại!");
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [page, pageSize, filters.type, filters.category, search],
  );

  // Tải tổng số lượng đối tác theo bộ lọc từ API.
  const fetchCount = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const count = await getCountPartner({
          isEnterprise: filters.type,
          isInternational: filters.category,
          searchText: search,
          signal,
        });
        if (signal?.aborted) return;
        setTotal(count);
      } catch (err) {
        if (signal?.aborted || isAbortError(err)) return;
        console.error("Lỗi lấy số lượng đối tác:", err);
      }
    },
    [filters.type, filters.category, search],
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

  // Xóa đối tác theo mã đối tác.
  const handleConfirmDelete = async () => {
    // Xóa đối tác theo mã đối tác và tải lại danh sách (tự lùi trang nếu xóa dòng cuối).
    if (!deleteCode || deleting) return;
    const targetPartner = partners.find((p) => p.loginCode === deleteCode);
    setDeleting(true);
    try {
      const deleted = await deletePartnerApi(deleteCode, targetPartner?.partnerType);
      if (deleted) {
        const isLastItemOnPage = partners.length === 1 && page > 1;
        if (isLastItemOnPage) {
          setPage(page - 1);
          await fetchCount();
        } else {
          await Promise.all([fetchList(), fetchCount()]);
        }
      }
    } catch (err) {
      console.error("Lỗi xóa đối tác:", err);
    } finally {
      setDeleting(false);
      closeDeleteConfirm();
    }
  };

  const exportingRef = useRef(false);
  // Xuất file CSV danh sách đối tác.
  const handleExportCsv = useCallback(async () => {
    if (exportingRef.current) return;
    exportingRef.current = true;
    setExporting(true);
    try {
      await exportTableCsv<PartnerType>({
      filename: `danh-sach-doi-tac-${date}.csv`,
      headers: [
        "STT",
        "Mã Đối tác",
        "Tên đối tác",
        "Loại đối tác",
        "Phân loại",
        "Tình trạng hoạt động",
      ],
      fetchData: async () => {
        const totalCount = await getCountPartner({
          isEnterprise: filters.type,
          isInternational: filters.category,
          searchText: search,
        });
        if (!totalCount) return [];
        return getListPartner({
          pageNumber: 1,
          pageSize: totalCount,
          isEnterprise: filters.type,
          isInternational: filters.category,
          searchText: search,
        });
      },
      mapRow: (item, index) => {
        const row = handleToPartnerRow([item])[0];
        return [
          String(index + 1),
          row?.loginCode || "",
          row?.name || "",
          row?.partnerType || "",
          row?.category || "",
          statusText(row?.isActive),
        ];
      },
      });
    } finally {
      exportingRef.current = false;
      setExporting(false);
    }
  }, [filters.type, filters.category, search]);

  const handleExportCsvRef = useRef(handleExportCsv);
  useEffect(() => {
    handleExportCsvRef.current = handleExportCsv;
  }, [handleExportCsv]);

  // Nhập dữ liệu từ file CSV.
  const importCsv = useCallback(async (_file: File) => {
    toast.info("Tính năng tạm thời tắt");
  }, []);

  const importCsvRef = useRef(importCsv);
  useEffect(() => {
    importCsvRef.current = importCsv;
  }, [importCsv]);

  useEffect(() => {
    const actions: PageAction[] = [];

    // Quyền 6.4: Thêm mới và Nhập file CSV (Import)
    if (hasPermission("6.4")) {
      actions.push(
        {
          type: "add",
          onClick: () => navigate("/customers/partners/create"),
        },
        {
          type: "upload",
          onFileSelect: (file) => importCsvRef.current(file),
        },
      );
    }

    // Quyền 6.1: Xem danh sách và Xuất file CSV (Export)
    if (hasPermission("6.1")) {
      actions.push({
        type: "export",
        loading: exporting,
        onClick: () => handleExportCsvRef.current(),
      });
    }

    setActions(actions);
    return () => setActions([]);
  }, [setActions, navigate, hasPermission, exporting]);

  const columns: TableColumn<PartnerRow>[] = [
    {
      key: "index",
      title: "STT",
      width: "6%",
      align: "center",
      render: (_value, _record, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: "code",
      title: "Mã Đối tác",
      dataIndex: "loginCode",
      width: "12%",
      align: "center",
    },
    {
      key: "name",
      title: "Tên đối tác",
      dataIndex: "name",
      width: "25%",
    },
    {
      key: "partnerType",
      title: "Loại đối tác",
      dataIndex: "partnerType",
      width: "18%",
    },
    {
      key: "category",
      title: "Phân loại",
      dataIndex: "category",
      width: "10%",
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
          items={getMenuItems(record.loginCode, record.partnerTypeCode)}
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
    if (filters.type) {
      chips.push({
        key: "type",
        label: "Loại đối tác",
        valueLabel:
          partnerTypeOptions.find((opt) => opt.value === filters.type)?.label ??
          filters.type,
        onRemove: () => setFilter("type", ""),
      });
    }
    if (filters.category) {
      chips.push({
        key: "category",
        label: "Phân loại",
        valueLabel:
          partnerCategoryOptions.find((opt) => opt.value === filters.category)
            ?.label ?? filters.category,
        onRemove: () => setFilter("category", ""),
      });
    }
    return chips;
  }, [filters.type, filters.category, setFilter]);

  return (
    <>
      <div className={`frame ${styles.list}`}>
        <ListToolbar
          keyword={searchInput}
          onKeywordChange={setSearchInput}
          onKeyDown={(e) => e.key === "Enter" && flushSearch()}
          activeFilters={activeFilters}
          onClearFilters={() => setMultipleFilters({ type: "", category: "" })}
        >
          <Filter
            label="Loại đối tác"
            options={partnerTypeOptions}
            value={filters.type}
            onChange={(val) => setFilter("type", val)}
          />
          <Filter
            label="Phân loại"
            options={partnerCategoryOptions}
            value={filters.category}
            onChange={(val) => setFilter("category", val)}
          />
        </ListToolbar>
        <Table<PartnerRow>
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
        message={`Bạn có chắc chắn muốn xóa đối tác "${deleteCode}" không?`}
        warningMessage={deleteWarning}
        onCancel={() => {
          if (!deleting) closeDeleteConfirm();
        }}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
};

export default Partner;
