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
import type { ActionMenuOption } from "../../../../components/ActionMenu/ActionMenu";
import { date, exportTableCsv } from "../../../../utils/downloadCsvCustomer";
import { isAbortError } from "../../../../services/apiHelper";
import {
  getCountCommittee,
  getListCommittee,
} from "../../../../services/apiCommittee";
import { CommitteeMemberFormState } from "../../../../types/typesCommittee";
import {
  MainContext,
  PageAction,
} from "../../../../layouts/MainScreen/MainScreen";
import { toast } from "../../../../utils/toast";
import type { ActiveFilterChip } from "../../../../components/ResponsiveToolbar/ResponsiveToolbar";
import useTableParams from "../../../../hooks/useTableParams";
import { usePermission } from "../../../../hooks/usePermission";
import { usePageSize } from "../../../../context/PageSizeContext";

type CommitteeRow = {
  loginCode: string;
  name: string;
  email: string;
  organisation: string;
  position: string;
  isActive: boolean;
};

const statusFilterOptions: FilterOption[] = [
  { label: "Tất cả", value: "" },
  { label: "Đang hoạt động", value: "active" },
  { label: "Ngưng hoạt động", value: "inactive" },
];

// Đổi trạng thái hoạt động (true/false) thành chữ hiển thị.
const statusText = (isActive: boolean) =>
  isActive ? "Đang hoạt động" : "Ngưng hoạt động";

// Ánh xạ danh sách form sang dữ liệu hiển thị trên bảng.
const handleToCommitteeRow = (
  committees: CommitteeMemberFormState[],
): CommitteeRow[] => {
  return committees.map((item) => ({
    loginCode: item.loginCode,
    name: item.fullName,
    email: item.email,
    organisation: item.organisationName,
    position: item.position,
    isActive: item.activityStatus === "active",
  }));
};

// Trang danh sách thành viên Ban Chấp Hành: tìm kiếm, lọc, phân trang, xuất CSV và menu hành động.
const Member = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const [committees, setCommittees] = useState<CommitteeMemberFormState[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [exporting, setExporting] = useState(false);
  const exportingRef = useRef(false);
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
    },
  });

  const rows = useMemo<CommitteeRow[]>(() => {
    return handleToCommitteeRow(committees);
  }, [committees]);

  // Tạo danh sách mục menu hành động cho thành viên Ban Chấp Hành.
  const getMenuItems = (loginCode: string): ActionMenuOption[] => {
    const items: ActionMenuOption[] = [
      {
        key: "detail",
        label: "Chi tiết",
        path: `/customers/committee-members/${loginCode}`,
      },
    ];
    // Chỉ hiện nút Chỉnh sửa nếu có quyền 3.3
    if (hasPermission("3.3")) {
      items.push({
        key: "edit",
        label: "Chỉnh sửa",
        path: `/customers/committee-members/${loginCode}/edit`,
      });
    }
    items.push(
      {
        key: "sponsor-history",
        label: "Lịch sử tài trợ",
        path: `/customers/committee-members/${loginCode}/sponsor-history`,
      },
      {
        key: "fee-history",
        label: "Lịch sử đóng hội phí",
        path: `/customers/committee-members/${loginCode}/fee-history`,
      },
    );
    return items;
  };

  // Tải danh sách trang hiện tại của Ban Chấp Hành từ API.
  const fetchList = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(false);
      try {
        const list = await getListCommittee({
          pageNumber: page,
          pageSize,
          status: filters.status,
          searchText: search,
          signal,
        });
        if (signal?.aborted) return;
        setCommittees(list);
      } catch (err) {
        if (signal?.aborted || isAbortError(err)) return;
        setCommittees([]);
        setError(true);
        console.error("Lỗi lấy danh sách ban chấp hành:", err);
        toast.error("Không thể tải danh sách ban chấp hành. Vui lòng thử lại!");
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [page, pageSize, filters.status, search],
  );

  // Tải tổng số lượng Ban Chấp Hành theo bộ lọc từ API.
  const fetchCount = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const count = await getCountCommittee({
          status: filters.status,
          searchText: search,
          signal,
        });
        if (signal?.aborted) return;
        setTotal(count);
      } catch (err) {
        if (signal?.aborted || isAbortError(err)) return;
        console.error("Lỗi lấy số lượng ban chấp hành:", err);
      }
    },
    [filters.status, search],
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

  // Xuất file CSV danh sách Ban Chấp Hành.
  const handleExportCsv = useCallback(async () => {
    if (exportingRef.current) return;
    exportingRef.current = true;
    setExporting(true);
    try {
      await exportTableCsv<CommitteeMemberFormState>({
      filename: `danh-sach-bch-${date}.csv`,
      headers: [
        "STT",
        "Mã",
        "Họ và tên",
        "Email",
        "Tên đơn vị",
        "Chức vụ",
        "Tình trạng hoạt động",
      ],
      fetchData: async () => {
        const totalCount = await getCountCommittee({
          status: filters.status,
          searchText: search,
        });
        if (!totalCount) return [];
        return getListCommittee({
          pageNumber: 1,
          pageSize: totalCount,
          status: filters.status,
          searchText: search,
        });
      },
      mapRow: (item, index) => {
        const row = handleToCommitteeRow([item])[0];
        return [
          String(index + 1),
          row?.loginCode || "",
          row?.name || "",
          row?.email || "",
          row?.organisation || "",
          row?.position || "",
          statusText(row?.isActive),
        ];
      },
      });
    } finally {
      exportingRef.current = false;
      setExporting(false);
    }
  }, [filters.status, search]);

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

    // Quyền 3.4: Thêm mới và Nhập file CSV (Import)
    if (hasPermission("3.4")) {
      actions.push(
        {
          type: "add",
          onClick: () => navigate("/customers/committee-members/create"),
        },
        {
          type: "upload",
          onFileSelect: (file) => importCsvRef.current(file),
        },
      );
    }

    // Quyền 3.1: Xem danh sách và Xuất file CSV (Export)
    if (hasPermission("3.1")) {
      actions.push({
        type: "export",
        loading: exporting,
        onClick: () => handleExportCsvRef.current(),
      });
    }

    setActions(actions);
    return () => setActions([]);
  }, [setActions, navigate, hasPermission, exporting]);

  const columns: TableColumn<CommitteeRow>[] = [
    {
      key: "index",
      title: "STT",
      width: "6%",
      align: "center",
      render: (_value, _record, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: "code",
      title: "Mã",
      dataIndex: "loginCode",
      width: "8%",
      align: "center",
    },
    {
      key: "name",
      title: "Họ và tên",
      dataIndex: "name",
      width: "14%",
    },
    {
      key: "email",
      title: "Email",
      dataIndex: "email",
      width: "17%",
    },
    {
      key: "organisation",
      title: "Tên đơn vị",
      dataIndex: "organisation",
      width: "14%",
    },
    {
      key: "position",
      title: "Chức vụ",
      dataIndex: "position",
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
          items={getMenuItems(record.loginCode)}
        />
      ),
    },
  ];

  const activeFilters = useMemo<ActiveFilterChip[]>(() => {
    const chips: ActiveFilterChip[] = [];
    if (filters.status) {
      const label =
        statusFilterOptions.find((opt) => opt.value === filters.status)
          ?.label ?? filters.status;
      chips.push({
        key: "status",
        label: "Tình trạng hoạt động",
        valueLabel: label,
        onRemove: () => setFilter("status", ""),
      });
    }
    return chips;
  }, [filters.status, setFilter]);

  return (
    <>
      <div className={`frame ${styles.list}`}>
        <ListToolbar
          keyword={searchInput}
          onKeywordChange={setSearchInput}
          onKeyDown={(e) => e.key === "Enter" && flushSearch()}
          activeFilters={activeFilters}
          onClearFilters={() => setFilter("status", "")}
        >
          <Filter
            label="Tình trạng hoạt động"
            options={statusFilterOptions}
            value={filters.status}
            onChange={(val) => setFilter("status", val)}
          />
        </ListToolbar>
        <Table<CommitteeRow>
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
    </>
  );
};

export default Member;
