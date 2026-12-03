import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import TabNavigation from "../../../components/TabNavigation/TabNavigation";
import type { ClubMemberDto, MemberKind } from "../../../types/typesClub";
import type { SearchMemberDto } from "../../../services/apiMeeting";
import { deleteClubMember } from "../../../services/apiClub";
import { getErrorMessage } from "../../../utils/errorMessage";
import { usePermission } from "../../../hooks/usePermission";
import { clubMemberTypes, loadMemberSearch } from "../../../utils/clubMembers";
import { toast } from "../../../utils/toast";
import { mapClubMember, mapMemberKind } from "../../../utils/mapper/mapperClub";
import ClubList from "../ClubList";
import ClubNotice from "../ClubNotice";
import { useClubs } from "../../../hooks/useClubs";
import styles from "../Club.module.css";

// Ưu tiên members từ Club; chỉ tra cứu Search khi response còn trả mã thành viên.
const Members = ({ kind = "enterprise" }: { kind?: MemberKind }) => {
  const { clubId = "" } = useParams();
  const { hasAllPermissions } = usePermission();
  const canManageMembers = hasAllPermissions(["2.1", "2.4"]);
  const { clubs, loading: clubLoading, error: clubError, notFound, reload } = useClubs(canManageMembers, clubId);
  const club = clubs[0];
  const [records, setRecords] = useState<SearchMemberDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (clubLoading || !club) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setRecords([]);
    // Chỉ lấy đúng các mã thuộc Club, không suy ra loại thành viên từ tiền tố mã.
    const load = async () => {
      try {
        const embedded = (club.members ?? [])
          .filter((member): member is ClubMemberDto => typeof member !== "string")
          .filter((member) => mapMemberKind(member.memberType) === kind)
          .map(mapClubMember);
        const codes = new Set((club.members ?? []).filter((member): member is string => typeof member === "string"));
        const results = codes.size
          ? await Promise.all(clubMemberTypes[kind].map((memberType) => loadMemberSearch("", controller.signal, memberType)))
          : [];
        const members = Array.from(new Map([...embedded, ...results.flat()
          .filter((member) => codes.has(member.loginCode))]
          .map((member) => [member.loginCode, member])).values());
        if (controller.signal.aborted) return;
        setRecords(members);
      } catch (error) {
        if (!controller.signal.aborted) {
          const message = getErrorMessage(
            error,
            "Không thể tải danh sách thành viên câu lạc bộ. Vui lòng thử lại!",
          );
          setError(message);
          toast.error(message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [club, clubLoading, kind]);

  if (notFound || (!clubLoading && !clubError && !club)) return <ClubNotice />;

  return <ClubList<SearchMemberDto>
    key={`${clubId}-${kind}`}
    title="Danh sách thành viên"
    records={clubError ? [] : records}
    rowKey="loginCode"
    loading={clubLoading || (!clubError && Boolean(club) && loading)}
    error={clubError || error}
    columns={[
      { key: "loginCode", title: "Mã thành viên", dataIndex: "loginCode", width: "calc(160px * var(--s))" },
      { key: "memberName", title: "Tên thành viên", dataIndex: "memberName" },
      { key: "email", title: "Email", dataIndex: "email" },
      { key: "memberType", title: "Loại thành viên", dataIndex: "memberType" },
    ]}
    getFields={(member) => [member.loginCode, member.memberName, member.email, member.memberType]}
    filters={[]}
    menu={(member) => canManageMembers ? [
      {
        key: "detail", label: "Chi tiết",
        path: `/clubs/${encodeURIComponent(clubId)}/members/${kind}/${encodeURIComponent(member.loginCode)}`,
      },
      { key: "delete", label: "Xóa khỏi câu lạc bộ", danger: true },
    ] : []}
    addPath={`/clubs/${encodeURIComponent(clubId)}/members/${kind}/new`}
    addText="Thêm mới"
    canCreate={canManageMembers}
    canUpload={false}
    canExport={canManageMembers}
    deleteMessage="Bạn có muốn xóa thành viên này khỏi câu lạc bộ?"
    onDelete={async (member) => {
      if (!canManageMembers) throw new Error("Bạn không có quyền xóa thành viên khỏi câu lạc bộ.");
      const deleted = await deleteClubMember(clubId, member.loginCode);
      if (deleted) {
        reload();
        toast.success("Đã xóa thành viên khỏi câu lạc bộ.");
      }
      return deleted;
    }}
    csvHeaders={["Mã thành viên", "Tên thành viên", "Email", "Loại thành viên"]}
    csvRow={(member) => [member.loginCode, member.memberName, member.email, member.memberType]}
    csvName="danh-sach-thanh-vien.csv"
    tableClass={styles["member-table"]}
  >
    <TabNavigation tabs={[
      { label: "Thành viên doanh nghiệp", path: `/clubs/${encodeURIComponent(clubId)}/members/enterprise` },
      { label: "Thành viên cá nhân", path: `/clubs/${encodeURIComponent(clubId)}/members/individual` },
      { label: "Đối tác", path: `/clubs/${encodeURIComponent(clubId)}/members/partner` },
    ]} />
  </ClubList>;
};

export default Members;
