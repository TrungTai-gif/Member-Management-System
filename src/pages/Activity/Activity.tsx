import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router-dom";
import DateRangePicker, {
  type DateRangeValue,
} from "../../components/DateRangePicker/DateRangePicker";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import Pagination from "../../components/Pagination/Pagination";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../../components/ResponsiveToolbar/ResponsiveToolbar";
import Search from "../../components/Search/Search";
import Status from "../../components/Status/Status";
import Table, { type TableColumn } from "../../components/Table/Table";
import { getActivities, removeActivity } from "../../services/apiActivity";
import { getErrorMessage } from "../../utils/errorMessage";
import type { ActivityRecord } from "../../types/typesActivity";
import type {
  MainContext,
  PageAction,
} from "../../layouts/MainScreen/MainScreen";
import { toast } from "../../utils/toast";
import { useAuth } from "../../context/AuthContext";
import { usePermission } from "../../hooks/usePermission";
import { usePageSize } from "../../context/PageSizeContext";
import EventQrCheckInModal from "../../features/Activity/EventQrCheckInModal";
import { formatDateTime, getStatus, pageNumber, statusLabels } from "./helpers";
import editIcon from "../../assets/icons/fi_edit.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";
import infoIcon from "../../assets/icons/info.png";
import inputStyles from "../../components/Input/Input.module.css";
import styles from "./Activity.module.css";

type ActivityRow = ActivityRecord & { startLabel: string; endLabel: string };
const SEARCH_DELAY_MS = 300;
const statusTypes = {
  upcoming: "warning",
  ongoing: "success",
  ended: "error",
} as const;

// Đọc trạng thái phân trang/bộ lọc đã lưu cho đúng history entry khi navigate(-1) quay lại.
type ActivityListSnapshot = {
  page?: number;
  keyword?: string;
  searchText?: string;
  period?: DateRangeValue;
};

const readActivitySnapshot = (storageKey: string): ActivityListSnapshot => {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return {};
    return JSON.parse(raw) as ActivityListSnapshot;
  } catch {
    return {};
  }
};

// Danh sách hoạt động; dữ liệu và các thao tác chỉ thuộc module Activity.
const Activity = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const storageKey = `activity:list:${location.key || "default"}`;
  const [initialSnapshot] = useState<ActivityListSnapshot>(() =>
    readActivitySnapshot(storageKey),
  );
  const { setActions } = useOutletContext<MainContext>();
  const { user } = useAuth();
  const { hasPermission } = usePermission();
  const canCheckIn = user?.canCheckIn === true;
  const pageSize = usePageSize();
  const [records, setRecords] = useState<ActivityRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [keyword, setKeyword] = useState(initialSnapshot.keyword ?? "");
  const [searchText, setSearchText] = useState(
    initialSnapshot.searchText ?? "",
  );
  const [period, setPeriod] = useState<DateRangeValue>(
    initialSnapshot.period ?? {
      startDate: "",
      endDate: "",
    },
  );
  const [page, setPage] = useState(
    typeof initialSnapshot.page === "number" && initialSnapshot.page > 0
      ? initialSnapshot.page
      : 1,
  );
  const [loadError, setLoadError] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ActivityRecord | null>(
    null,
  );
  const [qrTarget, setQrTarget] = useState<ActivityRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");

  // Lưu trạng thái trang & bộ lọc gắn với history entry hiện tại.
  useEffect(() => {
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ page, keyword, searchText, period }),
      );
    } catch {
      // Bỏ qua nếu sessionStorage bị khóa.
    }
  }, [storageKey, page, keyword, searchText, period]);

  // Chờ người dùng ngừng gõ rồi mới gọi API tìm kiếm
  useEffect(() => {
    if (keyword === searchText) return;
    const timer = setTimeout(() => {
      setSearchText(keyword);
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [keyword, searchText]);

  // Tải danh sách + tổng số từ API mỗi khi đổi trang, từ khóa, khoảng ngày hoặc sau khi xóa
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(false);
    getActivities({
      from: period.startDate,
      to: period.endDate,
      pageNumber: page,
      pageSize,
      searchText,
      signal: controller.signal,
    })
      .then(({ items, total }) => {
        const boundedPage = pageNumber(total, page, pageSize);
        if (boundedPage !== page) {
          setPage(boundedPage);
          return;
        }
        setRecords(items);
        setTotal(total);
        setMessage("");
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setRecords([]);
        setTotal(0);
        setLoadError(true);
        toast.error(
          getErrorMessage(
            err,
            "Không thể tải danh sách hoạt động. Vui lòng thử lại!",
          ),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [period, page, pageSize, searchText, reload]);

  const currentPage = pageNumber(total, page, pageSize);
  const rows: ActivityRow[] = records.map((activity) => ({
    ...activity,
    startLabel: formatDateTime(activity.startsAt),
    endLabel: formatDateTime(activity.endsAt),
  }));

  // Đăng ký nút Thêm hoạt động trên thanh hành động sẵn có của MainScreen.
  useEffect(() => {
    const actions: PageAction[] = [];
    if (hasPermission("7.4")) {
      actions.push({
        type: "add",
        text: "Thêm hoạt động",
        onClick: () => navigate("/activities/new"),
      });
    }
    setActions(actions);
    return () => setActions([]);
  }, [navigate, setActions, hasPermission]);

  // Chỉ xóa hoạt động chưa diễn ra; gọi API rồi tải lại danh sách
  const confirmDelete = async () => {
    const target = pendingDelete;
    if (!target || deleting) return;
    if (getStatus(target) !== "upcoming") {
      setPendingDelete(null);
      toast.error("Không thể xóa hoạt động đã bắt đầu.");
      return;
    }
    setDeleting(true);
    try {
      await removeActivity(target);
      setPendingDelete(null);
      // Xóa dòng cuối của trang thì lùi về trang trước
      setPage((current) =>
        records.length === 1 && current > 1 ? current - 1 : current,
      );
      setReload((n) => n + 1);
    } catch {
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns: TableColumn<ActivityRow>[] = [
    {
      key: "stt",
      title: "STT",
      width: "calc(60px * var(--s))",
      align: "center",
      render: (_value, _record, index) =>
        (currentPage - 1) * pageSize + index + 1,
    },
    { key: "name", title: "Tên hoạt động", dataIndex: "name", width: "14%" },
    { key: "content", title: "Nội dung hoạt động", dataIndex: "content" },
    {
      key: "startsAt",
      title: "Thời gian bắt đầu",
      dataIndex: "startLabel",
      width: "17%",
    },
    {
      key: "endsAt",
      title: "Thời gian kết thúc",
      dataIndex: "endLabel",
      width: "16.5%",
    },
    {
      key: "status",
      title: "Trạng thái",
      width: "max(150px, calc(160px * var(--s)))",
      render: (_value, activity) => {
        const status = getStatus(activity);
        return (
          <Status text={statusLabels[status]} status={statusTypes[status]} />
        );
      },
    },
    {
      key: "actions",
      title: "Hành động",
      width: "calc(176px * var(--s))",
      align: "center",
      render: (_value, activity) => (
        <div className={styles["row-actions"]}>
          {hasPermission("7.1") && (
            <Link
              to={`/activities/${activity.id}`}
              className={styles["info-link"]}
              aria-label={`Chi tiết ${activity.name}`}
              title="Chi tiết"
            >
              <img src={infoIcon} alt="" />
            </Link>
          )}
          {canCheckIn && getStatus(activity) !== "ended" && (
            <button
              type="button"
              className={`${styles["info-link"]} ${styles["qr-action-btn"]}`}
              onClick={() => setQrTarget(activity)}
              aria-label={`Quét QR Điểm danh ${activity.name}`}
              title="Quét QR Điểm danh"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <path d="M14 14h3v3h-3zM20 14v3h-3M14 20h6v-3" />
              </svg>
            </button>
          )}
          {getStatus(activity) === "upcoming" && (
            <>
              {hasPermission("7.3") && (
                <Link
                  to={`/activities/${activity.id}/edit`}
                  className={styles["info-link"]}
                  aria-label={`Cập nhật ${activity.name}`}
                  title="Cập nhật"
                >
                  <img src={editIcon} alt="" />
                </Link>
              )}
              {hasPermission("7.2") && (
                <button
                  type="button"
                  className={styles["info-link"]}
                  disabled={deleting}
                  onClick={() => setPendingDelete(activity)}
                  aria-label={`Xóa ${activity.name}`}
                  title="Xóa"
                >
                  <img src={deleteIcon} alt="" />
                </button>
              )}
            </>
          )}
        </div>
      ),
    },
  ];

  const formatShortDate = (iso: string) => {
    const parts = iso.split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
  };
  const activeFilters: ActiveFilterChip[] = [];
  if (period.startDate || period.endDate) {
    const label =
      period.startDate && period.endDate
        ? `${formatShortDate(period.startDate)} – ${formatShortDate(period.endDate)}`
        : period.startDate
          ? `Từ ${formatShortDate(period.startDate)}`
          : `Đến ${formatShortDate(period.endDate)}`;
    activeFilters.push({
      key: "period",
      label: "Thời gian",
      valueLabel: label,
      onRemove: () => {
        setPeriod({ startDate: "", endDate: "" });
        setPage(1);
      },
    });
  }

  return (
    <section className={`content ${styles["list-card"]}`}>
      <h1 className="h1">Danh sách hoạt động</h1>
      {message && (
        <p className={inputStyles["input-error-message"]} role="alert">
          {message}
        </p>
      )}
      <div className={`frame ${styles["list-content"]}`}>
        <ResponsiveToolbar
          tabletLayout="single"
          className={styles.toolbar}
          activeFilters={activeFilters}
          onClearFilters={() => {
            setPeriod({ startDate: "", endDate: "" });
            setPage(1);
          }}
          filters={
            <DateRangePicker
              className={styles["period-control"]}
              value={period}
              onChange={(value) => {
                setPeriod(value);
                setPage(1);
              }}
            />
          }
          search={
            <Search
              value={keyword}
              onChange={setKeyword}
              className={styles["search-control"]}
            />
          }
        />
        <div className={styles["table-scroll"]}>
          <Table
            columns={columns}
            data={loading ? [] : rows}
            rowKey="id"
            className={styles["activity-table"]}
            loading={loading}
            error={loadError}
          />
        </div>
      </div>
      {total > pageSize && (
        <div className={styles.footer}>
          <Pagination
            total={total}
            currentPage={currentPage}
            pageSize={pageSize}
            onChange={setPage}
          />
        </div>
      )}
      <ConfirmModal
        open={Boolean(pendingDelete)}
        loading={deleting}
        message={`Bạn có muốn xóa ${pendingDelete?.name ?? "hoạt động này"}?`}
        warningMessage="Xóa hoạt động sẽ gửi thông báo hủy qua App cho hội viên và Email cho khách mời ngoài hệ thống"
        type="danger"
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
      />
      <EventQrCheckInModal
        open={Boolean(qrTarget)}
        eventId={qrTarget?.id ?? ""}
        eventTitle={qrTarget?.name}
        onClose={() => setQrTarget(null)}
        onCheckedIn={() => setReload((n) => n + 1)}
      />
    </section>
  );
};

export default Activity;
