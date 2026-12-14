import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useOutletContext } from "react-router-dom";
import styles from "./Notification.module.css";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import DateRangePicker, {
  type DateRangeValue,
} from "../../components/DateRangePicker/DateRangePicker";
import Filter from "../../components/Filter/Filter";
import Pagination from "../../components/Pagination/Pagination";
import ResponsiveToolbar, {
  type ActiveFilterChip,
} from "../../components/ResponsiveToolbar/ResponsiveToolbar";
import Search from "../../components/Search/Search";
import Status from "../../components/Status/Status";
import Table, { type TableColumn } from "../../components/Table/Table";
import useTableParams from "../../hooks/useTableParams";
import {
  channelFilterOptions,
  channelLabel,
  notificationRoutes,
  notificationStatusLabel,
  notificationStatusType,
} from "../../constants/notification";
import {
  deleteNotification,
  getNotifications,
} from "../../services/apiNotification";
import { getErrorMessage } from "../../utils/errorMessage";
import { toDateKey } from "../../utils/date";
import {
  formatSendTime,
  getNotificationDisplayStatus,
  getRecipientCount,
  isNotificationPending,
} from "../../utils/notification";
import { ApiStatusError } from "../../services/apiHelper";
import { searchItems } from "../../utils/search";
import type {
  MainContext,
  PageAction,
} from "../../layouts/MainScreen/MainScreen";
import type { NotificationItem } from "../../types/typesNotification";
import { usePermission } from "../../hooks/usePermission";
import { usePageSize } from "../../context/PageSizeContext";
import { toast } from "../../utils/toast";
import infoIcon from "../../assets/icons/fi_info.svg";
import editIcon from "../../assets/icons/fi_edit.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";

const Notification: React.FC = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();
  const pageSize = usePageSize();

  const [now, setNow] = useState(Date.now);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    filters,
    setFilter,
    setMultipleFilters,
  } = useTableParams({
    defaultFilters: {
      channel: "",
      startDate: "",
      endDate: "",
    },
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    const refreshTime = () => setNow(Date.now());
    window.addEventListener("focus", refreshTime);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshTime);
    };
  }, []);

  const dateRange: DateRangeValue = useMemo(
    () => ({
      startDate: filters.startDate,
      endDate: filters.endDate,
    }),
    [filters.startDate, filters.endDate],
  );

  const loadItems = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError("");
    try {
      const next = await getNotifications(signal);
      if (!signal?.aborted) setItems(next);
    } catch (reason) {
      if (!signal?.aborted) {
        const message = getErrorMessage(
          reason,
          "Không thể tải danh sách thông báo. Vui lòng thử lại!",
        );
        setItems([]);
        setLoadError(message);
        toast.error(message);
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadItems(controller.signal);
    return () => controller.abort();
  }, [loadItems]);

  // Tự động cập nhật danh sách mỗi 20s khi có thông báo đang chờ gửi / đang gửi
  useEffect(() => {
    const hasPendingOrSending = items.some(
      (n) =>
        n.channel === "email" &&
        (n.rawStatus === "Pending" || n.rawStatus === "Sending"),
    );
    if (!hasPendingOrSending) return;

    const timer = window.setInterval(() => {
      getNotifications()
        .then((next) => setItems(next))
        .catch(() => undefined);
    }, 20000);
    return () => window.clearInterval(timer);
  }, [items]);

  // Nút "Thêm thông báo" ở cột nút bên phải của layout, gỡ khi rời trang.
  useEffect(() => {
    const actions: PageAction[] = [];
    if (hasPermission("10.4")) {
      actions.push({
        type: "add",
        text: "Thêm thông báo",
        onClick: () => navigate(notificationRoutes.create),
      });
    }
    setActions(actions);
    return () => setActions([]);
  }, [navigate, setActions, hasPermission]);

  // Lọc: hình thức + khoảng thời gian gửi + từ khóa (tiêu đề / người tạo).
  const filtered = useMemo(
    () =>
      searchItems(items, search, (n) => [n.title, n.creator]).filter(
        (n) =>
          (!filters.channel || n.channel === filters.channel) &&
          (!filters.startDate || toDateKey(n.sendAt) >= filters.startDate) &&
          (!filters.endDate || toDateKey(n.sendAt) <= filters.endDate),
      ),
    [items, search, filters.channel, filters.startDate, filters.endDate],
  );

  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filtered.length / pageSize)),
  );
  const rows = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const handleDelete = async () => {
    if (!deleteId || deleting) return;
    setDeleting(true);
    try {
      await deleteNotification(deleteId);
      setDeleteId(null);
      toast.success("Đã xóa thông báo.");
      await loadItems();
    } catch (reason) {
      toast.error(
        getErrorMessage(reason, "Không thể xóa thông báo. Vui lòng thử lại!"),
      );
      if (
        reason instanceof ApiStatusError &&
        (reason.status === 400 || reason.status === 404)
      ) {
        setDeleteId(null);
        void loadItems();
      }
    } finally {
      setDeleting(false);
    }
  };

  const columns: TableColumn<NotificationItem>[] = [
    {
      key: "index",
      title: "STT",
      width: "6%",
      align: "center",
      render: (_v, _r, index) => (currentPage - 1) * pageSize + index + 1,
    },
    { key: "title", title: "Tiêu đề", width: "18%", dataIndex: "title" },
    {
      key: "channel",
      title: "Hình thức",
      width: "9%",
      render: (_v, n) => channelLabel[n.channel],
    },
    {
      key: "sendAt",
      title: "Thời gian gửi",
      width: "11%",
      render: (_v, n) => formatSendTime(n.sendAt),
    },
    {
      key: "count",
      title: "Số người nhận",
      width: "12%",
      align: "center",
      render: (_v, n) => getRecipientCount(n),
    },
    { key: "creator", title: "Người tạo", width: "9%", dataIndex: "creator" },
    {
      key: "createdAt",
      title: "Ngày tạo",
      width: "12%",
      render: (_v, n) => formatSendTime(n.createdAt),
    },
    {
      key: "status",
      title: "Trạng thái",
      width: "13%",
      render: (_v, n) => {
        const displayStatus = getNotificationDisplayStatus(n, now);
        const raw = n.rawStatus?.trim().toLowerCase();
        const rawFallbackText =
          raw === "sending"
            ? "Đang gửi"
            : raw === "partialfailed"
              ? "Gửi một phần"
              : raw === "failed"
                ? "Gửi thất bại"
                : "";
        const mappedStatus =
          n.badgeColor === "green"
            ? "success"
            : n.badgeColor === "red" || raw === "failed"
              ? "error"
              : n.badgeColor === "yellow" ||
                  n.badgeColor === "gray" ||
                  raw === "sending" ||
                  raw === "partialfailed"
                ? "warning"
                : notificationStatusType[displayStatus];
        return (
          <Status
            text={
              n.statusText ||
              rawFallbackText ||
              notificationStatusLabel[displayStatus]
            }
            status={mappedStatus}
          />
        );
      },
    },
    {
      key: "actions",
      title: "Hành động",
      width: "10%",
      align: "center",
      render: (_v, n) => {
        const canModify = isNotificationPending(n, now);
        return (
          <div className={styles.rowActions}>
            {canModify && hasPermission("10.3") && (
              <button
                type="button"
                className={styles.iconButton}
                disabled={deleting}
                aria-label={`Chỉnh sửa thông báo ${n.title}`}
                onClick={() => navigate(notificationRoutes.edit(n.id))}
              >
                <img src={editIcon} alt="" />
              </button>
            )}
            {!canModify && hasPermission("10.1") && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Chi tiết thông báo ${n.title}`}
                onClick={() => navigate(notificationRoutes.detail(n.id))}
              >
                <img src={infoIcon} alt="" />
              </button>
            )}
            {canModify && hasPermission("10.2") && (
              <button
                type="button"
                className={styles.iconButton}
                disabled={deleting}
                aria-label={`Xóa thông báo ${n.title}`}
                onClick={() => setDeleteId(n.id)}
              >
                <img src={deleteIcon} alt="" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const formatShortDate = (iso: string) => {
    const parts = iso.split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : iso;
  };
  const activeFilters: ActiveFilterChip[] = [];
  if (filters.channel) {
    activeFilters.push({
      key: "channel",
      label: "Hình thức",
      valueLabel:
        channelFilterOptions.find((opt) => opt.value === filters.channel)
          ?.label ?? filters.channel,
      onRemove: () => setFilter("channel", ""),
    });
  }
  if (filters.startDate || filters.endDate) {
    const label =
      filters.startDate && filters.endDate
        ? `${formatShortDate(filters.startDate)} – ${formatShortDate(filters.endDate)}`
        : filters.startDate
          ? `Từ ${formatShortDate(filters.startDate)}`
          : `Đến ${formatShortDate(filters.endDate)}`;
    activeFilters.push({
      key: "dateRange",
      label: "Thời gian gửi",
      valueLabel: label,
      onRemove: () => setMultipleFilters({ startDate: "", endDate: "" }),
    });
  }

  return (
    <section
      className={`content ${styles.page}`}
      aria-labelledby="notification-title"
    >
      <h1 id="notification-title" className="h1">
        Danh sách thông báo
      </h1>

      <div className="frame" aria-busy={loading}>
        <ResponsiveToolbar
          tabletLayout="filter-and-date"
          className={styles.toolbar}
          activeFilters={activeFilters}
          onClearFilters={() =>
            setMultipleFilters({ channel: "", startDate: "", endDate: "" })
          }
          filters={
            <>
              <Filter
                label="Hình thức"
                options={channelFilterOptions}
                value={filters.channel}
                onChange={(value) => setFilter("channel", value)}
              />
              <DateRangePicker
                label="Thời gian gửi"
                value={dateRange}
                onChange={(value) =>
                  setMultipleFilters({
                    startDate: value.startDate,
                    endDate: value.endDate,
                  })
                }
              />
            </>
          }
          search={
            <Search
              value={searchInput}
              placeholder="Từ khóa"
              onChange={setSearchInput}
            />
          }
        />
        <Table<NotificationItem>
          columns={columns}
          data={loading ? [] : rows}
          rowKey="id"
          loading={loading}
          error={Boolean(loadError)}
        />
      </div>

      <Pagination
        total={filtered.length}
        currentPage={currentPage}
        pageSize={pageSize}
        onChange={setPage}
      />

      {/* Xác nhận xóa (bắt buộc dùng ConfirmModal); render ra body để phủ cả sidebar */}
      {createPortal(
        <ConfirmModal
          open={deleteId !== null}
          loading={deleting}
          message="Bạn chắc chắn muốn xóa thông báo này?"
          onCancel={() => setDeleteId(null)}
          onConfirm={handleDelete}
        />,
        document.body,
      )}
    </section>
  );
};

export default Notification;
