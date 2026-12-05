import { useEffect, useRef, useState } from "react";
import Button from "../../components/Button/Button";
import Pagination from "../../components/Pagination/Pagination";
import Table, { type TableColumn } from "../../components/Table/Table";
import { usePermission } from "../../hooks/usePermission";
import { usePageSize } from "../../context/PageSizeContext";
import { createClub, getClubs } from "../../services/apiClub";
import { getErrorMessage } from "../../utils/errorMessage";
import type { ClubCsvRow } from "../../types/typesClub";
import { clubLabel } from "../../utils/club";
import { parseClubCsv } from "../../utils/clubCsv";
import { mapFormToApiClub } from "../../utils/mapper/mapperClub";
import { normalizeText } from "../../utils/search";
import { toast } from "../../utils/toast";
import styles from "./Club.module.css";

type ImportProps = {
  file: File;
  categories: Parameters<typeof parseClubCsv>[1];
  existingCodes: string[];
  onClose: () => void;
  onSaved: (complete: boolean) => void;
};

// Xem trước CSV ngay trong trang; chỉ gửi các Club mới sau khi người dùng xác nhận.
const ClubImport = ({ file, categories, existingCodes, onClose, onSaved }: ImportProps) => {
  const { hasAllPermissions } = usePermission();
  const pageSize = usePageSize();
  const initial = useRef({ categories, existingCodes });
  const [rows, setRows] = useState<ClubCsvRow[] | null>(null);
  const [page, setPage] = useState(1);
  const [saving, setSaving] = useState(false);
  const active = useRef(false);
  const submitting = useRef(false);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    active.current = true;
    // File được chọn khi danh mục đã sẵn sàng; giữ kết quả xem trước khi danh sách được tải lại.
    const read = async () => {
      try {
        const text = await file.text();
        if (active.current) setRows(parseClubCsv(text, initial.current.categories, initial.current.existingCodes));
      } catch (error) {
        if (active.current) {
          toast.error(
            getErrorMessage(error, "Không thể đọc file CSV. Vui lòng thử lại!"),
          );
          onClose();
        }
      }
    };
    void read();
    return () => { active.current = false; controller.current?.abort(); };
  }, [file, onClose]);

  // Kiểm tra mã mới nhất, gửi tuần tự và xác nhận bằng GET để không báo thành công sai.
  const save = async () => {
    if (submitting.current || !rows?.length || rows.some((row) => Object.keys(row.errors).length)) return;
    if (!hasAllPermissions(["2.1", "2.5"])) { toast.error("Bạn không có quyền thêm câu lạc bộ."); return; }
    submitting.current = true;
    setSaving(true);
    const readController = new AbortController();
    controller.current = readController;
    const nextRows: ClubCsvRow[] = rows.map((row) => ({ ...row, errors: { ...row.errors }, requestError: undefined }));
    try {
      const current = await getClubs(readController.signal);
      if (!active.current) return;
      const codes = new Set(current.map((club) => normalizeText(club.code)));
      nextRows.forEach((row) => {
        if (!row.saved && codes.has(normalizeText(row.values.code))) row.errors.code = "Mã câu lạc bộ đã tồn tại. Vui lòng kiểm tra lại file.";
      });
      setRows(nextRows);
      if (nextRows.some((row) => Object.keys(row.errors).length)) {
        toast.error("Có mã câu lạc bộ đã tồn tại; chưa nhập thêm dữ liệu.");
        return;
      }
      const previousSaved = nextRows.filter((row) => row.saved).length;
      for (const row of nextRows) {
        if (!active.current) return;
        if (row.saved) continue;
        try { await createClub(mapFormToApiClub(row.values)); }
        catch (error) { row.requestError = error instanceof Error ? error.message : "Không thể thêm câu lạc bộ."; }
      }
      if (!active.current) return;
      const stored = await getClubs(readController.signal);
      if (!active.current) return;
      nextRows.forEach((row) => {
        if (row.saved || row.requestError) return;
        if (stored.some((club) => club.code === row.values.code.trim() && club.nameVi === row.values.nameVi.trim())) row.saved = true;
        else row.requestError = "Chưa xác nhận được dữ liệu đã lưu. Vui lòng kiểm tra danh sách trước khi thử lại.";
      });
      setRows([...nextRows]);
      const saved = nextRows.filter((row) => row.saved).length;
      const added = saved - previousSaved;
      const complete = saved === nextRows.length;
      if (complete) toast.success(`Đã thêm ${added} câu lạc bộ.`);
      else {
        const error = nextRows.find((row) => !row.saved)?.requestError ?? "Có dòng chưa được lưu.";
        if (added) toast.warning(`Đã thêm ${added} câu lạc bộ, còn ${nextRows.length - saved} dòng chưa lưu. ${error}`);
        else toast.error(error);
      }
      onSaved(complete);
    } catch (error) {
      if (active.current && !readController.signal.aborted)
        toast.error(
          getErrorMessage(
            error,
            "Không thể nhập dữ liệu CSV. Vui lòng thử lại!",
          ),
        );
    } finally {
      submitting.current = false;
      if (active.current) setSaving(false);
    }
  };

  const columns: TableColumn<ClubCsvRow>[] = [
    { key: "stt", title: "Dòng CSV", width: "8%", render: (_value, row) => row.line },
    { key: "code", title: "Mã câu lạc bộ", render: (_value, row) => row.values.code },
    { key: "name", title: "Tên câu lạc bộ", render: (_value, row) => row.values.nameVi },
    { key: "industry", title: "Ngành", render: (_value, row) => clubLabel(categories.industries, row.values.industry) },
    { key: "field", title: "Lĩnh vực", render: (_value, row) => clubLabel(categories.fields, row.values.field) },
    { key: "market", title: "Thị trường", render: (_value, row) => clubLabel(categories.markets, row.values.market) },
    { key: "result", title: "Kiểm tra", render: (_value, row) => {
      const errors = Object.values(row.errors);
      return <span className={errors.length || row.requestError ? styles["csv-error"] : undefined}>
        {errors.length ? errors.join(" ") : row.saved ? "Đã lưu" : row.requestError ? "Chưa lưu" : "Hợp lệ"}
      </span>;
    } },
  ];
  return <section className={`content ${styles["list-card"]}`} aria-busy={saving || !rows}>
    <h1 className="h1">Xác nhận dữ liệu câu lạc bộ</h1>
    <p>{file.name} — Kiểm tra dữ liệu trước khi thêm. Các dòng đã lưu sẽ không được gửi lại.</p>
    <div className={styles["list-body"]}>
      <div className={styles["table-scroll"]}>
        <Table columns={columns} data={(rows ?? []).slice((page - 1) * pageSize, page * pageSize)} rowKey="line" loading={!rows} className={styles["club-table"]} />
      </div>
    </div>
    <div className={styles.pagination}><Pagination total={rows?.length ?? 0} pageSize={pageSize} currentPage={page} onChange={(next) => { if (!saving) setPage(next); }} /></div>
    <div className={styles["form-footer"]}>
      <Button text="Hủy" primary={false} disabled={saving} onClick={onClose} />
      <Button text="Thêm" loading={saving} disabled={!rows?.length || saving || rows.some((row) => Object.keys(row.errors).length > 0) || rows.every((row) => row.saved)} onClick={save} />
    </div>
  </section>;
};

export default ClubImport;
