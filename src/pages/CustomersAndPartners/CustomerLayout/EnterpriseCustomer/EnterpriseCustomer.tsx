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
import type { ActionMenuOption } from "../../../../components/ActionMenu/ActionMenu";
import { MainContext, PageAction } from "../../../../layouts/MainScreen/MainScreen";
import { toast } from "../../../../utils/toast";
import useTableParams from "../../../../hooks/useTableParams";
import {
  addressOptions,
  fieldOptions,
  marketOptions,
  targetCustomerOptions,
} from "../../../../constants/options";
import { labelOf, withAllOption } from "../../../../utils/optionsCustomer";
import { date, exportTableCsv } from "../../../../utils/downloadCsvCustomer";
import {
  deleteEnterpriseCustomer,
  getCountEnterprise,
  getListEnterprise,
} from "../../../../services/apiEnterpriseCustomer";
import { EnterpriseFormValues } from "../../../../types/typesCustomer";
import { usePermission } from "../../../../hooks/usePermission";

const PAGE_SIZE = 6;

type EnterpriseRow = {
  loginCode: string;
  nameVi: string;
  field: string;
  markets: string;
  targetCustomers: string;
  isActive: boolean;
};

const fieldFilterOptions = withAllOption(fieldOptions);
const marketFilterOptions = withAllOption(marketOptions);
const targetFilterOptions = withAllOption(targetCustomerOptions);
const addressFilterOptions = withAllOption(addressOptions);

// Đổi trạng thái hoạt động (true/false) thành chữ hiển thị.
const statusText = (isActive: boolean) =>
  isActive ? "Đang hoạt động" : "Ngưng hoạt động";

// Chuyển đổi dữ liệu khách hàng doanh nghiệp sang định dạng hiển thị trên bảng.
const handleToEnterpriseRow = (
  enterprises: EnterpriseFormValues[]
): EnterpriseRow[] => {
  return enterprises.map((item) => ({
    loginCode: item.loginCode,
    nameVi: item.nameVi,
    field: labelOf(fieldOptions, item.field) || item.field || "",
    markets: (item.markets || [])
      .map((value) => labelOf(marketOptions, value) || value)
      .join(", "),
    targetCustomers: (item.targetCustomers || [])
      .map((value) => labelOf(targetCustomerOptions, value) || value)
      .join(", "),
    isActive: Boolean(item.isActive),
  }));
};

// Trang danh sách khách hàng doanh nghiệp: tìm kiếm, lọc, phân trang, nhập/xuất CSV và menu hành động.
const EnterpriseCustomer = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const [enterprises, setEnterprises] = useState<EnterpriseFormValues[]>([]);
  const [deleteCode, setDeleteCode] = useState<string | null>(null);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const { hasPermission } = usePermission();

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
      }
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
  } = useTableParams({
    defaultFilters: {
      field: "",
      market: "",
      target: "",
      address: "",
    },
  });

  const rows = useMemo<EnterpriseRow[]>(() => {
    return handleToEnterpriseRow(enterprises);
  }, [enterprises]);

  // Tải danh sách trang hiện tại của khách hàng doanh nghiệp từ API.
  const fetchList = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      try {
        const list = await getListEnterprise({
          pageNumber: page,
          pageSize: PAGE_SIZE,
          field: filters.field,
          market: filters.market,
          targetCustomer: filters.target,
          address: filters.address,
          searchText: search,
          signal,
        });
        setEnterprises(list);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        console.error("Lỗi lấy danh sách doanh nghiệp:", err);
        toast.error("Không thể tải danh sách doanh nghiệp. Vui lòng thử lại!");
      } finally {
        setLoading(false);
      }
    },
    [page, filters.field, filters.market, filters.target, filters.address, search]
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
        setTotal(count);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        console.error("Lỗi lấy số lượng doanh nghiệp:", err);
      }
    },
    [filters.field, filters.market, filters.target, filters.address, search]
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

  // Xóa khách hàng doanh nghiệp theo mã.
  const handleConfirmDelete = async () => {
    if (!deleteCode) return;
    try {
      await deleteEnterpriseCustomer(deleteCode);
      toast.success(`Đã xóa khách hàng doanh nghiệp ${deleteCode} thành công!`);
      const isLastItemOnPage = enterprises.length === 1 && page > 1;
      const targetPage = isLastItemOnPage ? page - 1 : page;
      if (isLastItemOnPage) {
        setPage(targetPage);
      }
      await Promise.all([fetchList(), fetchCount()]);
    } catch (err) {
      console.error("Lỗi xóa khách hàng doanh nghiệp:", err);
      toast.error(`Xóa khách hàng doanh nghiệp thất bại: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setDeleteCode(null);
    }
  };

  // Xuất toàn bộ dữ liệu khách hàng doanh nghiệp theo bộ lọc ra file CSV.
  const handleExportCsv = useCallback(async () => {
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
        const row = handleToEnterpriseRow([item])[0];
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
  }, [filters, search]);

  const handleExportCsvRef = useRef(handleExportCsv);
  useEffect(() => {
    handleExportCsvRef.current = handleExportCsv;
  }, [handleExportCsv]);

  // Nhập dữ liệu khách hàng từ file CSV.
  const importCsv = useCallback(
    async (_file: File) => {
      toast.info("Tính năng tạm thời tắt");
    },
    []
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
          onFileSelect: (file) => importCsvRef.current(file),
        }
      );
    }

    // Quyền 4.1: Xem danh sách và Xuất file CSV (Export)
    if (hasPermission("4.1")) {
      actions.push({
        type: "export",
        onClick: () => handleExportCsvRef.current(),
      });
    }

    setActions(actions);
    return () => setActions([]);
  }, [setActions, navigate, hasPermission]);

  const columns: TableColumn<EnterpriseRow>[] = [
    {
      key: "index",
      title: "STT",
      width: "6%",
      align: "center",
      render: (_value, _record, index) => (page - 1) * PAGE_SIZE + index + 1,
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
              setDeleteCode(record.loginCode);
            }
          }}
        />
      ),
    },
  ];

  return (
    <>
      <div className={`frame ${styles.list} ${styles.toolbar767}`}>
        <ListToolbar
          keyword={searchInput}
          onKeywordChange={setSearchInput}
          onKeyDown={(e) => e.key === "Enter" && flushSearch()}
        >
          <Filter
            label="Lĩnh vực"
            options={fieldFilterOptions}
            value={filters.field}
            onChange={(val) => setFilter("field", val)}
          />
          <Filter
            label="Thị trường"
            options={marketFilterOptions}
            value={filters.market}
            onChange={(val) => setFilter("market", val)}
          />
          <Filter
            label="Khách hàng mục tiêu"
            options={targetFilterOptions}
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
          data={rows}
          rowKey="loginCode"
          loading={loading}
          className={styles.enterpriseTable}
        />
      </div>

      <div>
        <Pagination
          total={total}
          currentPage={page}
          pageSize={PAGE_SIZE}
          onChange={setPage}
        />
      </div>

      <ConfirmModal
        open={Boolean(deleteCode)}
        type="danger"
        message={`Bạn có chắc chắn muốn xóa khách hàng "${deleteCode}" không?`}
        onCancel={() => setDeleteCode(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
};

export default EnterpriseCustomer;