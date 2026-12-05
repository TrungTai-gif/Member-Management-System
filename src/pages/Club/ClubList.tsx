import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import Table, { type TableColumn } from "../../components/Table/Table";
import Search from "../../components/Search/Search";
import Filter, { type FilterOption } from "../../components/Filter/Filter";
import ResponsiveToolbar, {
  type ActiveFilterChip,
  type TabletToolbarLayout,
} from "../../components/ResponsiveToolbar/ResponsiveToolbar";
import Pagination from "../../components/Pagination/Pagination";
import ActionMenu, {
  type ActionMenuOption,
} from "../../components/ActionMenu/ActionMenu";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";

import type {
  MainContext,
  PageAction,
} from "../../layouts/MainScreen/MainScreen";
import { searchItems } from "../../utils/search";

import { downloadCsv } from "../../utils/downloadCsvCustomer";

import { useTableParams } from "../../hooks/useTableParams";
import { usePageSize } from "../../context/PageSizeContext";
import { toast } from "../../utils/toast";
import { getErrorMessage } from "../../utils/errorMessage";
import styles from "./Club.module.css";

export type FilterSpec<T> = {
  key: string;
  label: string;
  options: FilterOption[];
  matches: (record: T, value: string) => boolean;
};
type ListProps<T> = {
  title: string;
  records: T[];
  columns: TableColumn<T>[];
  getFields: (record: T) => Array<string | number | undefined>;
  filters: FilterSpec<T>[];
  menu: (record: T) => ActionMenuOption[];
  addPath: string;
  deleteMessage: string;
  onDelete: (record: T) => boolean | void | Promise<boolean | void>;
  csvHeaders: string[];
  csvRow: (record: T) => string[];
  rowKey?: keyof T;
  addText?: string;
  canUpload?: boolean;
  onUpload?: (file: File) => void;
  csvName?: string;
  loading?: boolean;
  error?: string;
  canCreate?: boolean;
  canExport?: boolean;

  children?: ReactNode;
  tableClass?: string;
};

// Khung danh sách dùng chung tìm kiếm, CSV, phân trang và xác nhận xóa trong Club.
const ClubList = <T extends object>({
  title,
  records,
  columns,
  getFields,
  filters,
  menu,
  addPath,
  deleteMessage,
  onDelete,
  csvHeaders,
  csvRow,
  rowKey = "id" as keyof T,
  addText = "Thêm mới",
  canUpload = true,
  onUpload,
  csvName = "danh-sach-club.csv",
  loading = false,
  error = "",
  canCreate = true,
  canExport = true,

  children,
  tableClass = "",
}: ListProps<T>) => {
  const { setActions } = useOutletContext<MainContext>();
  const navigate = useNavigate();
  const pageSize = usePageSize();

  const defaultFilters = useMemo(() => {
    const init: Record<string, string> = {};
    for (const f of filters) {
      init[f.key] = "";
    }
    return init;
  }, [filters]);

  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    flushSearch,
    filters: filterValues,
    setFilter,
    setMultipleFilters,
  } = useTableParams({
    defaultFilters,
  });

  const [pendingDelete, setPendingDelete] = useState<T | null>(null);
  const [deleting, setDeleting] = useState(false);
  const processing = useRef(false);
  const filtered = useMemo(
    () =>
      searchItems(records, search, getFields).filter((record) =>
        filters.every(
          (filter) =>
            !filterValues[filter.key] ||
            filter.matches(record, filterValues[filter.key]),
        ),
      ),
    [records, search, getFields, filters, filterValues],
  );
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filtered.length / pageSize)),
  );
  useEffect(() => {
    if (!loading && page !== currentPage) setPage(currentPage);
  }, [loading, page, currentPage, setPage]);
  const current = useRef({ filtered, csvHeaders, csvRow, onUpload });
  // Toolbar đọc dữ liệu mới nhất mà không đăng ký lại theo mọi lần render của context.
  useEffect(() => {
    current.current = { filtered, csvHeaders, csvRow, onUpload };
  }, [filtered, csvHeaders, csvRow, onUpload]);
  const uploadEnabled = canCreate && canUpload && Boolean(onUpload);
  useEffect(() => {
    const actions: PageAction[] = [];
    if (canCreate) {
      actions.push(
        { type: "add", text: addText, onClick: () => navigate(addPath) },
      );
    }
    if (uploadEnabled) {
      actions.push({ type: "upload", onFileSelect: (file) => current.current.onUpload?.(file) });
    }
    if (canExport) {
      actions.push({
        type: "export",
        onClick: () => {
          const data = current.current;
          downloadCsv(csvName, [
            ["STT", ...data.csvHeaders],
            ...data.filtered.map((record, index) => [
              String(index + 1),
              ...data.csvRow(record),
            ]),
          ]);
        },
      });
    }
    setActions(actions);
    return () => setActions([]);
  }, [addPath, addText, csvName, navigate, setActions, canCreate, canExport, uploadEnabled]);
  const tableColumns: TableColumn<T>[] = [
    {
      key: "stt",
      title: "STT",
      width: "calc(75px * var(--s))",
      align: "center",
      render: (_value, _record, index) =>
        (currentPage - 1) * pageSize + index + 1,
    },
    ...columns,
    {
      key: "actions",
      title: "Hành động",
      width: "calc(170px * var(--s))",
      align: "center",
      render: (_value, record) => menu(record).length > 0 ? (
        <ActionMenu
          variant="secondary"
          items={menu(record)}
          onSelect={(key) => {
            if (key === "delete") setPendingDelete(record);
          }}
        />
      ) : null,
    },
  ];
  const tabletLayout: TabletToolbarLayout =
    filters.length <= 1
      ? "single"
      : filters.length === 2
        ? "grid-2"
        : filters.length === 3
          ? "grid-3"
          : "grid-4";

  const activeFilters: ActiveFilterChip[] = filters.reduce<ActiveFilterChip[]>(
    (acc, filter) => {
      const val = filterValues[filter.key] ?? "";
      if (val) {
        const optionLabel =
          filter.options.find((opt) => opt.value === val)?.label || val;
        acc.push({
          key: filter.key,
          label: filter.label,
          valueLabel: optionLabel,
          onRemove: () => setFilter(filter.key, ""),
        });
      }
      return acc;
    },
    [],
  );

  return (
    <section className={`content ${styles["list-card"]}`}>
      <header className={styles["list-heading"]}>
        <h1 className="h1">{title}</h1>
        {children}

      </header>
      <div className={styles["list-body"]}>
        <ResponsiveToolbar
          tabletLayout={tabletLayout}
          hasFilters={filters.length > 0}
          className={styles["list-toolbar"]}
          activeFilters={activeFilters}
          onClearFilters={() => setMultipleFilters(defaultFilters)}
          filters={
            filters.length > 0 ? (
              <>
                {filters.map((filter) => (
                  <Filter
                    key={filter.key}
                    label={filter.label}
                    options={filter.options}
                    value={filterValues[filter.key] ?? ""}
                    onChange={(value) => setFilter(filter.key, value)}
                  />
                ))}
              </>
            ) : undefined
          }
          search={
            <Search
              value={searchInput}
              onChange={setSearchInput}
              onKeyDown={(event) => {
                if (event.key === "Enter") flushSearch();
              }}
            />
          }
        />
        <div className={styles["table-scroll"]}>
          <Table
            columns={tableColumns}
            loading={loading}
            emptyText={error ? "Không thể tải dữ liệu." : "Không có dữ liệu phù hợp"}
            data={loading ? [] : filtered.slice(
              (currentPage - 1) * pageSize,
              currentPage * pageSize,
            )}
            rowKey={rowKey}
            className={tableClass}
          />
        </div>
      </div>
      {!loading && <div className={styles.pagination}>
        <Pagination
          total={filtered.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onChange={setPage}
        />
      </div>}
      <ConfirmModal
        open={Boolean(pendingDelete)}
        loading={deleting}
        message={deleteMessage}
        onCancel={() => { if (!processing.current) setPendingDelete(null); }}
        onConfirm={async () => {
          if (!pendingDelete || processing.current) return;
          processing.current = true;
          setDeleting(true);
          try {
            if (await onDelete(pendingDelete) === false) {
              toast.error("Bản ghi không còn tồn tại.");
            } else {
              setPendingDelete(null);
            }
          } catch (error) {
            toast.error(
              getErrorMessage(error, "Không thể xóa dữ liệu. Vui lòng thử lại!"),
            );
          } finally {
            processing.current = false;
            setDeleting(false);
          }
        }}
      />
    </section>
  );
};
export default ClubList;
