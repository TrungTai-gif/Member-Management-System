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
import Search from "../../components/Search/Search";
import Status from "../../components/Status/Status";
import Table, { type TableColumn } from "../../components/Table/Table";
import useTableParams from "../../hooks/useTableParams";
import {
  channelFilterOptions,
  channelLabel,
  NOTIFICATION_PAGE_SIZE,
  notificationRoutes,
  notificationStatusLabel,
  notificationStatusType,
} from "../../constants/notification";
import {
  deleteNotification,
  getNotifications,
} from "../../services/notificationService";
import { toDateKey } from "../../utils/date";
import { formatSendTime, getRecipientCount } from "../../utils/notification";
import { searchItems } from "../../utils/search";
import type { MainContext, PageAction } from "../../layouts/MainScreen/MainScreen";
import type { NotificationItem } from "../../types/typesNotification";
import { usePermission } from "../../hooks/usePermission";
import infoIcon from "../../assets/icons/fi_info.svg";
import editIcon from "../../assets/icons/fi_edit.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";

// Trang Danh sách thông báo: lọc theo hình thức + thời gian gửi + từ khóa, phân trang, sửa / xem / xóa.
const Notification: React.FC = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const {
    page,
    setPage,
    search,
    searchInput,
    setSearchInput,
    filters,
    setFilter,
  } = useTableParams({
    defaultFilters: {
      channel: "",
      startDate: "",
      endDate: "",
    },
  });

  const dateRange: DateRangeValue = useMemo(
    () => ({
      startDate: filters.startDate,
      endDate: filters.endDate,
    }),
    [filters.startDate, filters.endDate]
  );

  const loadItems = useCallback(() => getNotifications().then(setItems), []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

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
          (!filters.startDate ||
            toDateKey(n.sendAt) >= filters.startDate) &&
          (!filters.endDate || toDateKey(n.sendAt) <= filters.endDate),
      ),
    [items, search, filters.channel, filters.startDate, filters.endDate],
  );

  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filtered.length / NOTIFICATION_PAGE_SIZE)),
  );
  const rows = filtered.slice(
    (currentPage - 1) * NOTIFICATION_PAGE_SIZE,
    currentPage * NOTIFICATION_PAGE_SIZE,
  );

  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteNotification(deleteId);
    setDeleteId(null);
    await loadItems();
  };

  const columns: TableColumn<NotificationItem>[] = [
    {
      key: "index",
      title: "STT",
      width: "6%",
      align: "center",
      render: (_v, _r, index) =>
        (currentPage - 1) * NOTIFICATION_PAGE_SIZE + index + 1,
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
      render: (_v, n) => (
        <Status
          text={notificationStatusLabel[n.status]}
          status={notificationStatusType[n.status]}
        />
      ),
    },
    {
      key: "actions",
      title: "Hành động",
      width: "10%",
      align: "center",
      render: (_v, n) => (
        <div className={styles.rowActions}>
          {/* Chưa gửi: sửa được; đã gửi: chỉ xem chi tiết */}
          {n.status === "unsent" ? (
            hasPermission("10.3") && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Chỉnh sửa thông báo ${n.title}`}
                onClick={() => navigate(notificationRoutes.edit(n.id))}
              >
                <img src={editIcon} alt="" />
              </button>
            )
          ) : (
            hasPermission("10.1") && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Chi tiết thông báo ${n.title}`}
                onClick={() => navigate(notificationRoutes.detail(n.id))}
              >
                <img src={infoIcon} alt="" />
              </button>
            )
          )}
          {hasPermission("10.2") && (
            <button
              type="button"
              className={styles.iconButton}
              aria-label={`Xóa thông báo ${n.title}`}
              onClick={() => setDeleteId(n.id)}
            >
              <img src={deleteIcon} alt="" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <section className={`content ${styles.page}`} aria-labelledby="notification-title">
      <h1 id="notification-title" className="h1">
        Danh sách thông báo
      </h1>

      <div className="frame">
        <div className={styles.toolbar}>
          <div className={styles.filters}>
            <Filter
              label="Hình thức"
              options={channelFilterOptions}
              value={filters.channel}
              onChange={(value) => setFilter("channel", value)}
            />
            <DateRangePicker
              label="Thời gian gửi"
              value={dateRange}
              onChange={(value) => {
                setFilter("startDate", value.startDate);
                setFilter("endDate", value.endDate);
              }}
            />
          </div>
          <Search
            value={searchInput}
            placeholder="Từ khóa"
            onChange={setSearchInput}
          />
        </div>
        <Table<NotificationItem> columns={columns} data={rows} rowKey="id" />
      </div>

      <Pagination
        total={filtered.length}
        currentPage={currentPage}
        pageSize={NOTIFICATION_PAGE_SIZE}
        onChange={setPage}
      />

      {/* Xác nhận xóa (bắt buộc dùng ConfirmModal); render ra body để phủ cả sidebar */}
      {createPortal(
        <ConfirmModal
          open={deleteId !== null}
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
