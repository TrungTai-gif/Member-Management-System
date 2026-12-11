import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useOutletContext } from "react-router-dom";

import Table, { TableColumn } from "../../components/Table/Table";
import Pagination from "../../components/Pagination/Pagination";
import Search from "../../components/Search/Search";
import Filter, { FilterOption } from "../../components/Filter/Filter";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../../components/ResponsiveToolbar/ResponsiveToolbar";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import type {
  MainContext,
  PageAction,
} from "../../layouts/MainScreen/MainScreen";
import { searchItems } from "../../utils/search";
import { usePermission } from "../../hooks/usePermission";
import useTableParams from "../../hooks/useTableParams";
import { usePageSize } from "../../context/PageSizeContext";
import {
  getListDocument,
  addDocument,
  deleteDocument,
  downloadDocument,
} from "../../services/apiDocument";
import { toast } from "../../utils/toast";
import { getErrorMessage } from "../../utils/errorMessage";
import downloadIcon from "../../assets/icons/fi_download.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";

import styles from "./FileArchive.module.css";

type ArchiveFile = {
  name: string;
  format: string;
  fullName: string;
};

const DEFAULT_FILTERS = { format: "" };

const formatOptions: FilterOption[] = [
  { label: "Tất cả", value: "" },
  { label: ".docx", value: ".docx" },
  { label: ".xlsx", value: ".xlsx" },
  { label: ".pdf", value: ".pdf" },
  { label: ".txt", value: ".txt" },
];

const FileArchive: React.FC = () => {
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();
  const pageSize = usePageSize();

  const [files, setFiles] = useState<ArchiveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    flushSearch,
    filters,
    setFilter,
  } = useTableParams({ defaultFilters: DEFAULT_FILTERS });
  const [deleteFile, setDeleteFile] = useState<ArchiveFile | null>(null);

  const pendingMutation = useRef(false);
  const listRequest = useRef<AbortController | null>(null);
  const isMounted = useRef(false);

  const loadFiles = useCallback(async () => {
    if (!isMounted.current) return;
    listRequest.current?.abort();
    const controller = new AbortController();
    listRequest.current = controller;
    setLoading(true);
    setError("");

    try {
      const data = await getListDocument({ signal: controller.signal });
      if (!isMounted.current || controller.signal.aborted) return;
      setFiles(
        data.map((item) => ({
          name: item.fileName,
          fullName: `${item.fileName}${item.fileExtension ?? ""}`,
          format: item.fileExtension
            ? `.${item.fileExtension.replace(/^\.+/, "").toLowerCase()}`
            : "",
        })),
      );
    } catch (error) {
      if (!isMounted.current || controller.signal.aborted) return;
      const message = getErrorMessage(
        error,
        "Không thể tải danh sách tài liệu. Vui lòng thử lại!",
      );
      setError(message);
      toast.error(message);
    } finally {
      if (isMounted.current && !controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;
    void loadFiles();
    return () => {
      isMounted.current = false;
      listRequest.current?.abort();
    };
  }, [loadFiles]);

  // Lọc file theo từ khóa và định dạng.
  const filteredFiles = useMemo(() => {
    const searchedFiles = searchItems(files, search, (file) => [file.name]);

    return searchedFiles.filter(
      (file) => !filters.format || file.format === filters.format,
    );
  }, [files, search, filters.format]);

  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredFiles.length / pageSize)),
  );

  useEffect(() => {
    if (!loading && page !== currentPage) setPage(currentPage);
  }, [loading, page, currentPage, setPage]);

  const pagedFiles = useMemo(
    () =>
      filteredFiles.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
      ),
    [filteredFiles, currentPage, pageSize],
  );
  const handleAddFile = useCallback(
    async (file: File) => {
      if (!isMounted.current || pendingMutation.current) return;
      const dotIndex = file.name.lastIndexOf(".");
      const hasExtension = dotIndex > 0;
      pendingMutation.current = true;
      setBusy(true);
      try {
        const result = await addDocument({
          fileName: hasExtension ? file.name.slice(0, dotIndex) : file.name,
          fileUpload: file,
          fileExtension: hasExtension
            ? file.name.slice(dotIndex).toLowerCase()
            : "",
        });
        if (!isMounted.current) return;
        // BE trả HTTP 200 cả khi upload lỗi; kiểm tra nội dung phản hồi.
        if (result.trim() !== "Uploaded") {
          throw new Error(result || "Không thể thêm tài liệu.");
        }
        toast.success("Đã thêm tài liệu.");
        await loadFiles();
      } catch (error) {
        if (!isMounted.current) return;
        toast.error(
          getErrorMessage(error, "Không thể thêm tài liệu. Vui lòng thử lại!"),
        );
      } finally {
        pendingMutation.current = false;
        if (isMounted.current) setBusy(false);
      }
    },
    [loadFiles],
  );

  useEffect(() => {
    const actions: PageAction[] = [];
    if (hasPermission("1.5")) {
      actions.push({
        type: "upload",
        text: "Thêm file mới",
        onFileSelect: handleAddFile,
      });
    }
    setActions(actions);

    return () => {
      setActions([]);
    };
  }, [setActions, handleAddFile, hasPermission]);
  const handleDownload = async (file: ArchiveFile) => {
    if (!isMounted.current) return;
    try {
      const fullName = file.fullName;
      const blob = await downloadDocument(fullName);
      if (!isMounted.current) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fullName;
      document.body.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (error) {
      if (!isMounted.current) return;
      toast.error(
        getErrorMessage(error, "Không thể tải tài liệu. Vui lòng thử lại!"),
      );
    }
  };
  const handleConfirmDelete = async () => {
    if (!isMounted.current || !deleteFile || pendingMutation.current) return;
    pendingMutation.current = true;
    setBusy(true);
    try {
      await deleteDocument(deleteFile.fullName);
      if (!isMounted.current) return;
      setDeleteFile(null);
      toast.success("Đã xóa tài liệu.");
      await loadFiles();
    } catch (error) {
      if (!isMounted.current) return;
      toast.error(
        getErrorMessage(error, "Không thể xóa tài liệu. Vui lòng thử lại!"),
      );
    } finally {
      pendingMutation.current = false;
      if (isMounted.current) setBusy(false);
    }
  };

  const columns: TableColumn<ArchiveFile>[] = [
    {
      key: "stt",
      title: "STT",
      width: "8%",
      align: "center",
      render: (_, __, index) => (currentPage - 1) * pageSize + index + 1,
    },
    {
      key: "name",
      title: "Tên file",
      dataIndex: "name",
      width: "42%",
    },
    {
      key: "format",
      title: "Định dạng",
      dataIndex: "format",
      width: "25%",
    },
    {
      key: "action",
      title: "Hành động",
      width: "25%",
      render: (_, record) => (
        <div className={styles["file-archive-actions"]}>
          {hasPermission("1.2") && (
            <button
              type="button"
              className={styles["file-archive-download"]}
              disabled={busy}
              title="Tải xuống"
              aria-label={`Tải ${record.name}`}
              onClick={() => handleDownload(record)}
            >
              <img src={downloadIcon} alt="" />
            </button>
          )}

          {hasPermission("1.3") && (
            <button
              type="button"
              className={styles["file-archive-delete"]}
              disabled={busy}
              title="Xóa"
              aria-label={`Xóa ${record.name}`}
              onClick={() => setDeleteFile(record)}
            >
              <img src={deleteIcon} alt="" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const activeFilters: ActiveFilterChip[] = filters.format
    ? [
        {
          key: "format",
          label: "Định dạng",
          valueLabel:
            formatOptions.find((opt) => opt.value === filters.format)?.label ||
            filters.format,
          onRemove: () => setFilter("format", ""),
        },
      ]
    : [];

  return (
    <div className={styles["file-archive"]}>
      <ResponsiveToolbar
        tabletLayout="single"
        className={styles["file-archive-toolbar"]}
        activeFilters={activeFilters}
        onClearFilters={() => setFilter("format", "")}
        filters={
          <Filter
            label="Định dạng"
            options={formatOptions}
            value={filters.format}
            onChange={(value) => setFilter("format", value)}
            className={styles["file-archive-filter"]}
          />
        }
        search={
          <Search
            value={searchInput}
            onChange={setSearchInput}
            onKeyDown={(event) => {
              if (event.key === "Enter") flushSearch();
            }}
            placeholder="Từ khóa"
            className={styles["file-archive-search"]}
          />
        }
      />

      <Table<ArchiveFile>
        columns={columns}
        data={loading ? [] : pagedFiles}
        rowKey="fullName"
        loading={loading || busy}
        error={Boolean(error)}
      />

      {!loading && (
        <div className={styles["file-archive-pagination"]}>
          <Pagination
            total={filteredFiles.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onChange={setPage}
          />
        </div>
      )}

      <ConfirmModal
        open={deleteFile !== null}
        loading={busy}
        message="Bạn có muốn xóa file lưu trữ này?"
        type="warning"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!pendingMutation.current) setDeleteFile(null);
        }}
      />
    </div>
  );
};

export default FileArchive;
