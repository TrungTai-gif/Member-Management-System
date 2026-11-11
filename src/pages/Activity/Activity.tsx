import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import DateRangePicker, {
  type DateRangeValue,
} from "../../components/DateRangePicker/DateRangePicker";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import Pagination from "../../components/Pagination/Pagination";
import Search from "../../components/Search/Search";
import Status from "../../components/Status/Status";
import Table, { type TableColumn } from "../../components/Table/Table";
import {
  getActivities,
  getActivity,
  removeActivity,
} from "../../data/activities.mock";
import type { ActivityRecord } from "../../types/typesActivity";
import type { MainContext, PageAction } from "../../layouts/MainScreen/MainScreen";
import { searchItems } from "../../utils/search";
import { usePermission } from "../../hooks/usePermission";
import {
  formatDateTime,
  getStatus,
  matchesPeriod,
  pageItems,
  pageNumber,
  statusLabels,
} from "./helpers";
import editIcon from "../../assets/icons/fi_edit.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";
import infoIcon from "../../assets/icons/info.png";
import inputStyles from "../../components/Input/Input.module.css";
import styles from "./Activity.module.css";

type ActivityRow = ActivityRecord & { startLabel: string; endLabel: string };
const pageSize = 6;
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
  const [records, setRecords] = useState(getActivities);
  const [keyword, setKeyword] = useState("");
  const [period, setPeriod] = useState<DateRangeValue>({
    startDate: "",
    endDate: "",
  });
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<ActivityRecord | null>(
    null,
  );
  const [message, setMessage] = useState("");

  const filtered = useMemo(
    () =>
      searchItems(records, keyword, (activity) => [
        activity.name,
        activity.content,
        activity.location,
        formatDateTime(activity.startsAt),
        formatDateTime(activity.endsAt),
      ]).filter((activity) => matchesPeriod(activity, period)),
    [records, keyword, period],
  );
  const currentPage = pageNumber(filtered.length, page, pageSize);
  const rows: ActivityRow[] = pageItems(filtered, currentPage, pageSize).map(
    (activity) => ({
      ...activity,
      startLabel: formatDateTime(activity.startsAt),
      endLabel: formatDateTime(activity.endsAt),
    }),
  );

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

  // Xác nhận lại trạng thái trước khi xóa để không xóa hoạt động đã bắt đầu.
  const confirmDelete = () => {
    if (!pendingDelete) return;
    const current = getActivity(pendingDelete.id);
    if (
      !current ||
      getStatus(current) !== "upcoming" ||
      !removeActivity(current.id)
    ) {
      setMessage("Không thể xóa hoạt động đã bắt đầu hoặc không còn tồn tại.");
    } else {
      setRecords(getActivities());
      setPage(1);
      setMessage("");
    }
    setPendingDelete(null);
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
            onChange={(value) => {
              setKeyword(value);
              setPage(1);
            }}
            className={styles["search-control"]}
          />
        </div>
        <div className={styles["table-scroll"]}>
          <Table
            columns={columns}
            data={rows}
            rowKey="id"
            className={styles["activity-table"]}
          />
        </div>
      </div>
      {filtered.length > pageSize && (
        <div className={styles.footer}>
          <Pagination
            total={filtered.length}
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
