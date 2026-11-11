import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import Table, { type TableColumn } from "../../components/Table/Table";
import Search from "../../components/Search/Search";
import Filter, { type FilterOption } from "../../components/Filter/Filter";
import Pagination from "../../components/Pagination/Pagination";
import ActionMenu, { type ActionMenuOption } from "../../components/ActionMenu/ActionMenu";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import Button from "../../components/Button/Button";
import type { MainContext, PageAction } from "../../layouts/MainScreen/MainScreen";
import { searchItems } from "../../utils/search";
import { parseCsv } from "../../utils/parseCsvCustomer";
import { downloadCsv } from "../../utils/downloadCsvCustomer";
import { clubCsvRows } from "../../utils/club";
import { useTableParams } from "../../hooks/useTableParams";
import inputStyles from "../../components/Input/Input.module.css";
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
  onDelete: (record: T) => boolean;
  csvHeaders: string[];
  csvRow: (record: T) => string[];
  prepareImport: (rows: Record<string, string>[]) => () => void;
  canCreate?: boolean;
  canExport?: boolean;
  children?: ReactNode;
  tableClass?: string;
};
const CLUB_PAGE_SIZE = 6;

// Khung danh sách dùng chung tìm kiếm, CSV, phân trang và xác nhận xóa trong Club.
const ClubList = <T extends { id: string }>({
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
  prepareImport,
  canCreate = true,
  canExport = true,
  children,
  tableClass = "",
}: ListProps<T>) => {
  const { setActions } = useOutletContext<MainContext>();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const headingRef = useRef<HTMLElement>(null);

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
    filters: filterValues,
    setFilter,
  } = useTableParams({
    defaultFilters,
  });

  const [pendingDelete, setPendingDelete] = useState<T | null>(null);
  const [message, setMessage] = useState("");
  const [pendingImport, setPendingImport] = useState<{
    name: string;
    rows: Record<string, string>[];
  } | null>(null);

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
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / CLUB_PAGE_SIZE)));
  const current = useRef({ filtered, csvHeaders, csvRow, prepareImport });
  useEffect(() => {
    const nav = headingRef.current?.querySelector("nav");
    if (!nav) return;
    // Hiện trọn tab đang chọn, chỉ cuộn ngang thanh tab.
    const revealTab = () => {
      const tab = nav.querySelector('a[aria-current="page"]');
      if (!tab) return;
      const bounds = nav.getBoundingClientRect();
      const active = tab.getBoundingClientRect();
      if (active.left < bounds.left) nav.scrollBy({ left: active.left - bounds.left });
      else if (active.right > bounds.right) nav.scrollBy({ left: active.right - bounds.right });
    };
    revealTab();
    window.addEventListener("resize", revealTab);
    return () => window.removeEventListener("resize", revealTab);
  }, [pathname]);
  // Toolbar đọc dữ liệu mới nhất mà không đăng ký lại theo mọi lần render của context.
  useEffect(() => {
    current.current = { filtered, csvHeaders, csvRow, prepareImport };
  }, [filtered, csvHeaders, csvRow, prepareImport]);
  useEffect(() => {
    // Đọc và kiểm tra CSV trước khi hiện phần xác nhận, chưa ghi dữ liệu vào store.
    const upload = async (file: File) => {
      setMessage("");
      setPendingImport(null);
      try {
        if (
          !/\.csv$/i.test(file.name) ||
          (file.type && !["text/csv", "application/vnd.ms-excel"].includes(file.type))
        )
          throw new Error("Vui lòng chọn file CSV hợp lệ.");
        const rows = clubCsvRows(parseCsv(await file.text()), current.current.csvHeaders);
        current.current.prepareImport(rows);
        setPendingImport({ name: file.name, rows });
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Không thể đọc file CSV.");
      }
    };
    const actions: PageAction[] = [];
    if (canCreate) {
      actions.push(
        { type: "add", onClick: () => navigate(addPath) },
        { type: "upload", onFileSelect: upload },
      );
    }
    if (canExport) {
      actions.push({
        type: "export",
        onClick: () => {
          const data = current.current;
          downloadCsv("danh-sach-club.csv", [
            ["STT", ...data.csvHeaders],
            ...data.filtered.map((record, index) => [String(index + 1), ...data.csvRow(record)]),
          ]);
        },
      });
    }
    setActions(actions);
    return () => setActions([]);
  }, [addPath, navigate, setActions, canCreate, canExport]);
  const tableColumns: TableColumn<T>[] = [
    {
      key: "stt",
      title: "STT",
      width: "calc(75px * var(--s))",
      align: "center",
      render: (_value, _record, index) => (currentPage - 1) * CLUB_PAGE_SIZE + index + 1,
    },
    ...columns,
    {
      key: "actions",
      title: "Hành động",
      width: "calc(170px * var(--s))",
      align: "center",
      render: (_value, record) => (
        <ActionMenu
          variant="secondary"
          items={menu(record)}
          onSelect={(key) => {
            if (key === "delete") setPendingDelete(record);
          }}
        />
      ),
    },
  ];
  return (
    <section className={`content ${styles["list-card"]}`}>
      <header ref={headingRef} className={styles["list-heading"]}>
        <h1 className="h1">{title}</h1>
        {children}
      </header>
      {message && (
        <p className={inputStyles["input-error-message"]} role="alert">
          {message}
        </p>
      )}
      {pendingImport && (
        <section className={styles.preview} aria-label="Xác nhận dữ liệu CSV">
          <h2 className="h2">Xác nhận dữ liệu: {pendingImport.name}</h2>
          <div className={styles["table-scroll"]}>
            <Table<Record<string, string>>
              columns={csvHeaders.map((header) => ({
                key: header,
                title: header,
                width: "max(160px, calc(200px * var(--s)))",
                render: (_value, row: Record<string, string>) => row[header],
              }))}
              data={pendingImport.rows}
              rowKey={(_row) => pendingImport.rows.indexOf(_row)}
            />
          </div>
          <div className={styles["preview-actions"]}>
            <Button text="Hủy" primary={false} onClick={() => setPendingImport(null)} />
            <Button
              text="Xác nhận"
              onClick={() => {
                try {
                  current.current.prepareImport(pendingImport.rows)();
                  setPendingImport(null);
                  setPage(1);
                } catch (error) {
                  setMessage(error instanceof Error ? error.message : "Không thể nhập dữ liệu.");
                }
              }}
            />
          </div>
        </section>
      )}
      <div className={styles["list-body"]}>
        <div className={styles.toolbar}>
          <div className={styles.filters}>
            {filters.map((filter) => (
              <Filter
                key={filter.key}
                label={filter.label}
                options={filter.options}
                value={filterValues[filter.key] ?? ""}
                onChange={(value) => setFilter(filter.key, value)}
              />
            ))}
          </div>
          <Search
            value={searchInput}
            onChange={setSearchInput}
            className={styles["search-control"]}
          />
        </div>
        <div className={styles["table-scroll"]}>
          <Table
            columns={tableColumns}
            data={filtered.slice((currentPage - 1) * CLUB_PAGE_SIZE, currentPage * CLUB_PAGE_SIZE)}
            rowKey="id"
            className={tableClass}
          />
        </div>
      </div>
      <div className={styles.pagination}>
        <Pagination
          total={filtered.length}
          currentPage={currentPage}
          pageSize={CLUB_PAGE_SIZE}
          onChange={setPage}
        />
      </div>
      <ConfirmModal
        open={Boolean(pendingDelete)}
        message={deleteMessage}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete && !onDelete(pendingDelete)) setMessage("Bản ghi không còn tồn tại.");
          setPendingDelete(null);
        }}
      />
    </section>
  );
};
export default ClubList;
