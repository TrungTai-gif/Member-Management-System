import { useCallback, useState } from "react";
import Status from "../../components/Status/Status";
import { useCategoryOptions } from "../../hooks/useCategoryOptions";
import type { ClubRecord } from "../../types/typesClub";
import { clubLabel } from "../../utils/club";
import { withAllOption } from "../../utils/optionsCustomer";
import { usePermission } from "../../hooks/usePermission";
import { toast } from "../../utils/toast";
import { deleteClub } from "../../services/apiClub";
import ClubList from "./ClubList";
import ClubImport from "./ClubImport";
import { useClubs } from "../../hooks/useClubs";
import styles from "./Club.module.css";

const csvHeaders = [
  "Mã câu lạc bộ",
  "Tên câu lạc bộ",
  "Ngành",
  "Lĩnh vực",
  "Thị trường",
  "Tình trạng hoạt động",
];
// Tìm kiếm và phân trang trên toàn bộ danh sách Club do backend trả về.
const Club = () => {
  const { hasPermission, hasAllPermissions } = usePermission();
  const canView = hasPermission("2.1");
  const canCreate = hasAllPermissions(["2.1", "2.5"]);
  const canDelete = hasAllPermissions(["2.1", "2.2"]);
  const canManageMembers = hasAllPermissions(["2.1", "2.4"]);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const { clubs, loading, error, reload } = useClubs(canView);
  const { industries: industryOptions, fields: fieldOptions, markets: marketOptions, loading: categoriesLoading } =
    useCategoryOptions({ industries: true, fields: true, markets: true });

  // Đóng bước xem trước mà không gửi dữ liệu lên backend.
  const closeImport = useCallback(() => setCsvFile(null), []);
  // Tải lại dữ liệu sau lần nhập; giữ các dòng lỗi để người dùng kiểm tra.
  const finishImport = useCallback((complete: boolean) => {
    reload();
    if (complete) setCsvFile(null);
  }, [reload]);
  // Chỉ nhận CSV và kiểm tra mã trùng khi dữ liệu Club, danh mục đã tải xong.
  const uploadCsv = (file: File) => {
    if (!canCreate) { toast.error("Bạn không có quyền thêm câu lạc bộ."); return; }
    if (!/\.csv$/i.test(file.name)) { toast.error("Vui lòng chọn file .csv."); return; }
    if (loading || categoriesLoading) { toast.info("Vui lòng chờ tải dữ liệu câu lạc bộ và danh mục."); return; }
    if (error) { toast.error("Chưa tải được câu lạc bộ để kiểm tra mã trùng."); return; }
    setCsvFile(file);
  };

  if (csvFile) return <ClubImport
    file={csvFile}
    categories={{ industries: industryOptions, fields: fieldOptions, markets: marketOptions }}
    existingCodes={clubs.map((club) => club.code)}
    onClose={closeImport}
    onSaved={finishImport}
  />;
  return (
    <ClubList
      title="Danh sách câu lạc bộ"
      records={clubs}
      loading={loading}
      error={error}
      columns={[
        { key: "nameVi", title: "Tên câu lạc bộ", dataIndex: "nameVi" },
        {
          key: "field",
          title: "Lĩnh vực",
          render: (_value, club) => clubLabel(fieldOptions, club.field),
        },
        {
          key: "market",
          title: "Thị trường",
          width: "max(128px, calc(160px * var(--s)))",
          render: (_value, club) => clubLabel(marketOptions, club.market),
        },
        {
          key: "members",
          title: "Số lượng thành viên",
          width: "max(152px, calc(190px * var(--s)))",
          align: "center",
          render: (_value, club) => club.members?.length ?? 0,
        },
        {
          key: "isActive",
          title: "Tình trạng hoạt động",
          width: "max(152px, calc(190px * var(--s)))",
          render: (_value, club) => (
            <Status
              text={club.isActive ? "Đang hoạt động" : "Ngưng hoạt động"}
              status={club.isActive ? "success" : "error"}
            />
          ),
        },
      ]}
      getFields={(club: ClubRecord) => [
        club.code,
        club.nameVi,
        clubLabel(fieldOptions, club.field),
        clubLabel(marketOptions, club.market),
        club.members?.length ?? 0,
        club.isActive ? "Đang hoạt động" : "Ngưng hoạt động",
      ]}
      filters={[
        {
          key: "field",
          label: "Lĩnh vực",
          options: withAllOption(fieldOptions),
          matches: (club, value) => club.field === value,
        },
        {
          key: "market",
          label: "Thị trường",
          options: withAllOption(marketOptions),
          matches: (club, value) => club.market === value,
        },
      ]}
      menu={(club) => [
        ...(canView
          ? [{
            key: "detail",
            label: "Chi tiết câu lạc bộ",
            path: `/clubs/${encodeURIComponent(club.id)}`,
          }]
          : []),
        ...(canManageMembers
          ? [{
            key: "members",
            label: "Danh sách thành viên",
            path: `/clubs/${encodeURIComponent(club.id)}/members`,
          }]
          : []),
        ...(canDelete
          ? [{ key: "delete", label: "Xóa", danger: true }]
          : []),
      ]}
      addPath="/clubs/new"
      canCreate={canCreate}
      onUpload={uploadCsv}
      canExport={canView}
      deleteMessage="Bạn có muốn xóa câu lạc bộ này?"
      onDelete={async (club) => {
        if (!canDelete) throw new Error("Bạn không có quyền xóa câu lạc bộ.");
        const deleted = await deleteClub(club.code);
        if (deleted) {
          toast.success("Đã xóa câu lạc bộ thành công.");
          reload();
        }
        return deleted;
      }}
      csvHeaders={csvHeaders}
      csvRow={(club) => [
        club.code,
        club.nameVi,
        clubLabel(industryOptions, club.industry),
        clubLabel(fieldOptions, club.field),
        clubLabel(marketOptions, club.market),
        club.isActive ? "Đang hoạt động" : "Ngưng hoạt động",
      ]}
      tableClass={styles["club-table"]}
    />
  );
};
export default Club;
