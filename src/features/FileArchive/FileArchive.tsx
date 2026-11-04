import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useOutletContext } from "react-router-dom";

import Table, { TableColumn } from "../../components/Table/Table";
import Search from "../../components/Search/Search";
import Select from "../../components/Select/Select";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import type { MainContext } from "../../layouts/MainScreen/MainScreen";
import { searchItems } from "../../utils/search";
import downloadIcon from "../../assets/icons/fi_download.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";

import styles from "./FileArchive.module.css";

type ArchiveFile = {
  id: number;
  name: string;
  format: string;
  url?: string;
};

const sampleFiles: ArchiveFile[] = [
  { id: 1, name: "Hồ sơ đăng ký", format: ".docx" },
  { id: 2, name: "Quy chế Khách hàng", format: ".docx" },
  { id: 3, name: "Quy chế hoạt động", format: ".pdf" },
];

const formatOptions = [
  { label: "Tất cả", value: "all" },
  { label: ".docx", value: ".docx" },
  { label: ".xlsx", value: ".xlsx" },
  { label: ".pdf", value: ".pdf" },
];

const FileArchive: React.FC = () => {
  const { setActions } = useOutletContext<MainContext>();

  const [files, setFiles] = useState<ArchiveFile[]>(sampleFiles);
  const [keyword, setKeyword] = useState("");
  const [format, setFormat] = useState("all");
  const [deleteFile, setDeleteFile] = useState<ArchiveFile | null>(null);

  const fileUrls = useRef<string[]>([]);
  //Thu hồi URL tạm khi component bị hủy
  useEffect(() => {
    const urls = fileUrls.current;
    return () => {
      urls.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, []);

  // lọc file theo định dạng
  const filteredFiles = useMemo(() => {
    const searchedFiles = searchItems(files, keyword, (file) => [file.name]);

    return searchedFiles.filter(
      (file) => format === "all" || file.format === format,
    );
  }, [files, keyword, format]);
  //Thêm file mới
  const handleAddFile = useCallback((file: File) => {
    const dotIndex = file.name.lastIndexOf(".");
    const hasExtension = dotIndex > 0;

    const url = URL.createObjectURL(file);
    fileUrls.current.push(url);

    const newFile: ArchiveFile = {
      id: Date.now() + Math.random(),
      name: hasExtension ? file.name.slice(0, dotIndex) : file.name,
      format: hasExtension ? file.name.slice(dotIndex).toLowerCase() : "",
      url,
    };

    setFiles((prev) => [...prev, newFile]);
  }, []);

  useEffect(() => {
    setActions([
      {
        type: "upload",
        text: "Thêm file mới",
        onFileSelect: handleAddFile,
      },
    ]);

    return () => {
      setActions([]);
    };
  }, [setActions, handleAddFile]);
  // Tải file đã chọn
  const handleDownload = (file: ArchiveFile) => {
    if (!file.url) {
      alert("File mẫu chưa có đường dẫn tải xuống.");
      return;
    }

    const link = document.createElement("a");
    link.href = file.url;
    link.download = `${file.name}${file.format}`;
    link.click();
  };
  // xóa file
  const handleConfirmDelete = () => {
    if (!deleteFile) return;

    setFiles((prev) => prev.filter((file) => file.id !== deleteFile.id));

    if (deleteFile.url) {
      URL.revokeObjectURL(deleteFile.url);
      const urlIndex = fileUrls.current.indexOf(deleteFile.url);
      if (urlIndex >= 0) fileUrls.current.splice(urlIndex, 1);
    }

    setDeleteFile(null);
  };

  const columns: TableColumn<ArchiveFile>[] = [
    {
      key: "stt",
      title: "STT",
      width: "8%",
      align: "center",
      render: (_, __, index) => index + 1,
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
          <button
            type="button"
            className={styles["file-archive-download"]}
            title="Tải xuống"
            aria-label={`Tải ${record.name}`}
            onClick={() => handleDownload(record)}
          >
            <img src={downloadIcon} alt="" />
          </button>

          <button
            type="button"
            className={styles["file-archive-delete"]}
            title="Xóa"
            aria-label={`Xóa ${record.name}`}
            onClick={() => setDeleteFile(record)}
          >
            <img src={deleteIcon} alt="" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className={styles["file-archive"]}>
      <div className={styles["file-archive-toolbar"]}>
        <Select
          label="Định dạng"
          options={formatOptions}
          value={format}
          onChange={(value) => {
            if (typeof value === "string") {
              setFormat(value);
            }
          }}
          className={[
            styles["file-archive-select"],
            format !== "all" ? styles["format-active"] : "",
          ].filter(Boolean).join(" ")}
        />

        <Search
          value={keyword}
          onChange={setKeyword}
          placeholder="Từ khóa"
          className={styles["file-archive-search"]}
        />
      </div>

      <Table<ArchiveFile> columns={columns} data={filteredFiles} rowKey="id" />

      <ConfirmModal
        open={deleteFile !== null}
        message="Bạn có muốn xóa file lưu trữ này?"
        type="warning"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteFile(null)}
      />
    </div>
  );
};

export default FileArchive;
