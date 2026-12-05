import { useEffect, useId, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Table, { type TableColumn } from "../../../components/Table/Table";
import Checkbox, {
  type CheckboxProps,
} from "../../../components/Checkbox/Checkbox";
import Search from "../../../components/Search/Search";
import Pagination from "../../../components/Pagination/Pagination";
import Button from "../../../components/Button/Button";
import LoadingState from "../../../components/LoadingState/LoadingState";
import { useTableParams } from "../../../hooks/useTableParams";
import { usePermission } from "../../../hooks/usePermission";
import { useSafeBack } from "../../../hooks/useSafeBack";
import { usePageSize } from "../../../context/PageSizeContext";
import type { SearchMemberDto } from "../../../services/apiMeeting";
import type { MemberKind } from "../../../types/typesClub";
import {
  addClubMembers,
  clubMemberCodes,
  clubMemberTypes,
  loadMemberSearch,
} from "../../../utils/clubMembers";
import { toast } from "../../../utils/toast";
import { getErrorMessage } from "../../../utils/errorMessage";
import { useClubs } from "../../../hooks/useClubs";
import ClubNotice from "../ClubNotice";
import styles from "../Club.module.css";

// Chỉ hiện ô tích, giữ nhãn ẩn và ID riêng cho cả bảng desktop lẫn thẻ mobile.
const SelectionCheckbox = ({ label, ...props }: CheckboxProps) => {
  const id = useId();
  return (
    <div className={styles["selection-control"]}>
      <label className={styles["selection-label"]} htmlFor={id}>
        {label}
      </label>
      <Checkbox {...props} id={id} />
    </div>
  );
};

// Chọn thành viên từ đúng nhóm của tab; Club chỉ lưu liên kết loginCode.
const MemberPicker = ({ kind = "enterprise" }: { kind?: MemberKind }) => {
  const { clubId = "" } = useParams();
  const listPath = `/clubs/${encodeURIComponent(clubId)}/members/${kind}`;
  const goBack = useSafeBack(listPath);
  const { hasAllPermissions } = usePermission();
  const pageSize = usePageSize();
  const canManageMembers = hasAllPermissions(["2.1", "2.4"]);
  const {
    clubs,
    loading: clubLoading,
    error: clubError,
    reload,
  } = useClubs(canManageMembers, clubId);
  const club = clubs[0];
  const { page, setPage, search, searchInput, setSearchInput, flushSearch } =
    useTableParams();
  const [records, setRecords] = useState<SearchMemberDto[]>([]);
  const [selected, setSelected] = useState<SearchMemberDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const active = useRef(false);
  const existingCodes = club ? clubMemberCodes(club) : [];
  const existing = new Set(existingCodes);
  const available = records.filter((member) => !existing.has(member.loginCode));
  const selectedCodes = new Set(
    selected
      .filter((member) => !existing.has(member.loginCode))
      .map((member) => member.loginCode),
  );
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(available.length / pageSize)),
  );
  const current = available.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const selectedPage = current.filter((member) =>
    selectedCodes.has(member.loginCode),
  );

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  useEffect(() => {
    setSelected([]);
  }, [clubId, kind]);

  useEffect(() => {
    if (!club) return;
    const codes = new Set(clubMemberCodes(club));
    setSelected((members) =>
      members.filter((member) => !codes.has(member.loginCode)),
    );
  }, [club]);

  useEffect(() => {
    if (clubLoading || !club) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setRecords([]);
    // Tải theo từ khóa trên server; đổi trang chỉ cắt danh sách đã loại mã tồn tại.
    const load = async () => {
      try {
        const results = await Promise.all(
          clubMemberTypes[kind].map((memberType) =>
            loadMemberSearch(search, controller.signal, memberType),
          ),
        );
        const members = Array.from(
          new Map(
            results.flat().map((member) => [member.loginCode, member]),
          ).values(),
        );
        if (!controller.signal.aborted) setRecords(members);
      } catch (error) {
        if (!controller.signal.aborted) {
          const message = getErrorMessage(
            error,
            "Không thể tải danh sách thành viên. Vui lòng thử lại!",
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
  }, [club, clubLoading, search, kind]);

  useEffect(() => {
    if (!loading && page !== currentPage) setPage(currentPage);
  }, [loading, page, currentPage, setPage]);

  // Giữ mã duy nhất và lựa chọn ngoài trang/từ khóa hiện tại.
  const selectMember = (member: SearchMemberDto, checked: boolean) => {
    if (saving || existing.has(member.loginCode)) return;
    setSelected((members) =>
      checked
        ? [
            ...members.filter((item) => item.loginCode !== member.loginCode),
            member,
          ]
        : members.filter((item) => item.loginCode !== member.loginCode),
    );
  };

  // Header bảng và điều khiển mobile cùng chọn hoặc bỏ chọn các dòng của trang hiện tại.
  const selectPage = (checked: boolean) => {
    if (saving || loading) return;
    const codes = new Set(current.map((member) => member.loginCode));
    setSelected((members) =>
      checked
        ? [
            ...members.filter((member) => !codes.has(member.loginCode)),
            ...current,
          ]
        : members.filter((member) => !codes.has(member.loginCode)),
    );
  };

  // Helper đọc lại Club để chặn cả thành viên vừa được thêm bởi phiên khác.
  const save = async () => {
    if (submitting.current || !selectedCodes.size) return;
    if (!canManageMembers) {
      toast.error("Bạn không có quyền thêm thành viên vào câu lạc bộ.");
      return;
    }
    submitting.current = true;
    setSaving(true);
    try {
      await addClubMembers(clubId, Array.from(selectedCodes));
      if (active.current) {
        toast.success("Đã thêm thành viên vào câu lạc bộ.");
        goBack(listPath);
      }
    } catch (error) {
      if (active.current) {
        toast.error(
          getErrorMessage(
            error,
            "Không thể thêm thành viên. Vui lòng thử lại!",
          ),
        );
        reload();
      }
    } finally {
      submitting.current = false;
      if (active.current) setSaving(false);
    }
  };

  if (clubLoading)
    return (
      <section className={`content ${styles["list-card"]}`}>
        <LoadingState text="Đang tải thông tin câu lạc bộ..." />
      </section>
    );
  if (clubError)
    return (
      <ClubNotice
        title="Không thể tải dữ liệu"
        message="Vui lòng mở lại trang để thử lại."
      />
    );
  if (!club) return <ClubNotice />;

  const columns: TableColumn<SearchMemberDto>[] = [
    {
      key: "selection",
      title: (
        <SelectionCheckbox
          label="Tất cả"
          disabled={saving || loading || !current.length}
          checked={current.length > 0 && selectedPage.length === current.length}
          indeterminate={
            selectedPage.length > 0 && selectedPage.length < current.length
          }
          onChange={(event) => selectPage(event.target.checked)}
        />
      ),
      width: "calc(58px * var(--s))",
      align: "center",
      render: (_value, member) => (
        <SelectionCheckbox
          label="Chọn"
          value={member.loginCode}
          checked={selectedCodes.has(member.loginCode)}
          disabled={saving}
          onChange={(event) => selectMember(member, event.target.checked)}
        />
      ),
    },
    {
      key: "stt",
      title: "STT",
      width: "calc(75px * var(--s))",
      align: "center",
      render: (_value, _member, index) =>
        (currentPage - 1) * pageSize + index + 1,
    },
    { key: "loginCode", title: "Mã thành viên", dataIndex: "loginCode" },
    { key: "memberName", title: "Tên thành viên", dataIndex: "memberName" },
    { key: "email", title: "Email", dataIndex: "email" },
    { key: "memberType", title: "Loại thành viên", dataIndex: "memberType" },
  ];
  return (
    <section className={`content ${styles["list-card"]}`} aria-busy={saving}>
      <h1 className="h1">Thêm thành viên</h1>
      <div className={styles["list-body"]}>
        <div className={styles.toolbar}>
          <div className={styles["selection-summary"]}>
            <div className={styles["mobile-selection"]}>
              <SelectionCheckbox
                label="Chọn tất cả"
                disabled={saving || loading || !current.length}
                checked={
                  current.length > 0 && selectedPage.length === current.length
                }
                indeterminate={
                  selectedPage.length > 0 &&
                  selectedPage.length < current.length
                }
                onChange={(event) => selectPage(event.target.checked)}
              />
            </div>
            <span
              className={`${styles["selected-count"]} ${selectedCodes.size ? styles["selected-count-active"] : ""}`}
              aria-live="polite"
            >
              {`Đã chọn ${selectedCodes.size} thành viên`}
            </span>
          </div>
          <Search
            value={searchInput}
            placeholder="Từ khóa"
            className={styles["search-control"]}
            onChange={(value) => {
              if (!saving) setSearchInput(value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !saving) flushSearch();
            }}
          />
        </div>
        <div className={styles["table-scroll"]}>
          <Table
            columns={columns}
            data={loading ? [] : current}
            rowKey="loginCode"
            loading={loading}
            className={styles["member-table"]}
            emptyText={
              error
                ? "Không thể tải danh sách thành viên."
                : "Không có thành viên phù hợp để thêm."
            }
          />
        </div>
      </div>
      {!loading && (
        <div className={styles.pagination}>
          <Pagination
            total={available.length}
            pageSize={pageSize}
            currentPage={currentPage}
            onChange={(value) => {
              if (!saving) setPage(value);
            }}
          />
        </div>
      )}
      <div className={styles["form-footer"]}>
        <Button
          text="Hủy"
          primary={false}
          disabled={saving}
          onClick={() => goBack(listPath)}
        />
        {canManageMembers && (
          <Button
            text="Thêm"
            loading={saving}
            disabled={!selectedCodes.size || saving || loading}
            onClick={save}
          />
        )}
      </div>
    </section>
  );
};

export default MemberPicker;
