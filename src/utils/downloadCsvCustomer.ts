import { toast } from "./toast";

const now = new Date();
export const date = [
  String(now.getDate()).padStart(2, "0"),
  String(now.getMonth() + 1).padStart(2, "0"),
  now.getFullYear(),
].join("-");

export const downloadCsv = (filename: string, rows: string[][]): void => {
  const escape = (cell: unknown) =>
    `"${String(cell ?? "").replace(/"/g, '""')}"`;
  const content =
    "﻿" + rows.map((row) => row.map(escape).join(",")).join("\r\n");

  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

// Xuất dữ liệu bảng ra file CSV với xử lý trạng thái và thông báo.
export const exportTableCsv = async <T>({
  filename,
  headers,
  fetchData,
  mapRow,
}: {
  filename: string;
  headers: string[];
  fetchData: () => Promise<T[] | undefined>;
  mapRow: (item: T, index: number) => string[];
}) => {
  try {
    const data = await fetchData();
    if (!data || data.length === 0) {
      toast.warning("Không có dữ liệu để xuất!");
      return;
    }
    const csvData = [
      headers,
      ...data.map((item, index) => mapRow(item, index)),
    ];
    downloadCsv(filename, csvData);
    toast.success("Xuất file CSV thành công!");
  } catch (err) {
    console.error("Lỗi xuất file CSV:", err);
    const detail =
      err instanceof TypeError ||
      (err instanceof Error &&
        /failed to fetch|networkerror|load failed/i.test(err.message))
        ? "Không thể kết nối đến máy chủ. Vui lòng thử lại!"
        : err instanceof Error
          ? err.message
          : String(err);
    toast.error(`Xuất file thất bại: ${detail}`);
  }
};
