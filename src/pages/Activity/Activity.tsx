import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import DateRangePicker, {
  type DateRangeValue,
} from "../../components/DateRangePicker/DateRangePicker";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import Pagination from "../../components/Pagination/Pagination";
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
import { usePermission } from "../../hooks/usePermission";
import { formatDateTime, getStatus, pageNumber, statusLabels } from "./helpers";
import editIcon from "../../assets/icons/fi_edit.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";
import infoIcon from "../../assets/icons/info.png";
import inputStyles from "../../components/Input/Input.module.css";
import styles from "./Activity.module.css";

type ActivityRow = ActivityRecord & { startLabel: string; endLabel: string };
const pageSize = 6;
const SEARCH_DELAY_MS = 300;
const statusTypes = {
  upcoming: "warning",
  ongoing: "success",
  ended: "error",
} as const;

// Danh sách hoạt động; dữ liệu và các thao tác chỉ thuộc module Activity.
const Activity = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();
  const [records, setRecords] = useState<ActivityRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [keyword, setKeyword] = useState("");
  const [searchText, setSearchText] = useState("");
  const [period, setPeriod] = useState<DateRangeValue>({
    startDate: "",
    endDate: "",
  });
  const [page, setPage] = useState(1);
  const [loadError, setLoadError] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ActivityRecord | null>(
    null,
  );
  const [message, setMessage] = useState("");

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
  }, [period, page, searchText, reload]);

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
    setPendingDelete(null);
    if (!target) return;
    if (getStatus(target) !== "upcoming") {
      toast.error("Không thể xóa hoạt động đã bắt đầu.");
      return;
    }
    try {
      await removeActivity(target);
    } catch {
      return;
    }
    // Xóa dòng cuối của trang thì lùi về trang trước
    setPage((current) =>
      records.length === 1 && current > 1 ? current - 1 : current,
    );
    setReload((n) => n + 1);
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
      width: "max(128px, calc(160px * var(--s)))",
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

  return (
    <section className={`content ${styles["list-card"]}`}>
      <h1 className="h1">Danh sách hoạt động</h1>
      {message && (
        <p className={inputStyles["input-error-message"]} role="alert">
          {message}
        </p>
      )}
      <div className={`frame ${styles["list-content"]}`}>
        <div className={styles.toolbar}>
          <DateRangePicker
            className={styles["period-control"]}
            value={period}
            onChange={(value) => {
              setPeriod(value);
              setPage(1);
            }}
          />
          <Search
            value={keyword}
            onChange={setKeyword}
            className={styles["search-control"]}
          />
        </div>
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
        message={`Bạn có muốn xóa ${pendingDelete?.name ?? "hoạt động này"}?`}
        type="danger"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
};

export default Activity;
