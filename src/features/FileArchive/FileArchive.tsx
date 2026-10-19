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

import "./FileArchive.css";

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

  useEffect(() => {
    return () => {
      fileUrls.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, []);

  const filteredFiles = useMemo(() => {
    return files.filter((file) => {
      const matchKeyword = file.name
        .toLowerCase()
        .includes(keyword.trim().toLowerCase());

      const matchFormat = format === "all" || file.format === format;

      return matchKeyword && matchFormat;
    });
  }, [files, keyword, format]);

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

  const handleConfirmDelete = () => {
    if (!deleteFile) return;

    setFiles((prev) => prev.filter((file) => file.id !== deleteFile.id));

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
        <div className="file-archive__actions">
          <button
            type="button"
            className="file-archive__download"
            title="Tải xuống"
            aria-label={`Tải ${record.name}`}
            onClick={() => handleDownload(record)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3v12m-5-5 5 5 5-5" />
              <path d="M4 17v4h16v-4" />
            </svg>
          </button>

          <button
            type="button"
            className="file-archive__delete"
            title="Xóa"
            aria-label={`Xóa ${record.name}`}
            onClick={() => setDeleteFile(record)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h18M8 6V4h8v2M5 6l1 15h12l1-15" />
              <path d="M10 10v7m4-7v7" />
            </svg>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="file-archive">
      <div className="file-archive__toolbar">
        <Select
          label="Định dạng"
          options={formatOptions}
          value={format}
          onChange={(value) => {
            if (typeof value === "string") {
              setFormat(value);
            }
          }}
          className="file-archive__select"
        />

        <Search
          value={keyword}
          onChange={setKeyword}
          placeholder="Từ khóa"
          className="file-archive__search"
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
