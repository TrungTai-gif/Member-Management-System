import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import {
  ALL_CHANNELS,
  CHANNEL_FILTERS,
  CHANNEL_LABEL,
  NOTIFICATION_PAGE_SIZE,
  NOTIFICATION_ROUTES,
  NOTIFICATION_STATUS_LABEL,
  NOTIFICATION_STATUS_TYPE,
} from "../../data/constantsNotification";
import {
  deleteNotification,
  getNotifications,
} from "../../services/notificationService";
import { toDateKey } from "../../utils/date";
import { formatSendTime, getRecipientCount } from "../../utils/notification";
import { searchItems } from "../../utils/search";
import type { MainContext } from "../../layouts/MainScreen/MainScreen";
import type { NotificationItem } from "../../types/typesNotification";
import infoIcon from "../../assets/icons/fi_info.svg";
import editIcon from "../../assets/icons/fi_edit.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";

/** Trang Danh sách thông báo: lọc theo hình thức + thời gian gửi + từ khóa, phân trang, sửa / xem / xóa */
const Notification: React.FC = () => {
  const navigate = useNavigate();
  const { setActions } = useOutletContext<MainContext>();

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [channel, setChannel] = useState(ALL_CHANNELS);
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: "",
    endDate: "",
  });
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const dateFilterRef = useRef<HTMLDivElement>(null);

  // Bộ lọc ngày chỉ mở lịch khi click, không cho nhập ngày bằng bàn phím.
  useEffect(() => {
    const container = dateFilterRef.current;
    if (!container) return;
    const textInputs = Array.from(
      container.querySelectorAll<HTMLInputElement>('input[type="text"]'),
    );
    const nativeInputs = Array.from(
      container.querySelectorAll<HTMLInputElement>('input[type="date"]'),
    );
    const handlers = textInputs.map((textInput, index) => {
      const nativeInput = nativeInputs[index];
      textInput.readOnly = true;
      const openPicker = () => {
        try {
          nativeInput?.showPicker?.();
        } catch {
          nativeInput?.focus();
        }
      };
      textInput.addEventListener("click", openPicker);
      return () => textInput.removeEventListener("click", openPicker);
    });
    return () => handlers.forEach((remove) => remove());
  }, []);

  const loadItems = useCallback(() => getNotifications().then(setItems), []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  // Nút "Thêm thông báo" ở cột nút bên phải của layout, gỡ khi rời trang
  useEffect(() => {
    setActions([
      {
        type: "add",
        text: "Thêm thông báo",
        onClick: () => navigate(NOTIFICATION_ROUTES.create),
      },
    ]);
    return () => setActions([]);
  }, [navigate, setActions]);

  // Lọc: hình thức + khoảng thời gian gửi + từ khóa (tiêu đề / người tạo)
  const filtered = useMemo(
    () =>
      searchItems(items, keyword, (n) => [n.title, n.creator]).filter(
        (n) =>
          (channel === ALL_CHANNELS || CHANNEL_LABEL[n.channel] === channel) &&
          (!dateRange.startDate ||
            toDateKey(n.sendAt) >= dateRange.startDate) &&
          (!dateRange.endDate || toDateKey(n.sendAt) <= dateRange.endDate),
      ),
    [items, keyword, channel, dateRange],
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
      width: "5%",
      align: "center",
      render: (_v, _r, index) =>
        (currentPage - 1) * NOTIFICATION_PAGE_SIZE + index + 1,
    },
    { key: "title", title: "Tiêu đề", width: "24%", dataIndex: "title" },
    {
      key: "channel",
      title: "Hình thức",
      width: "10%",
      render: (_v, n) => CHANNEL_LABEL[n.channel],
    },
    {
      key: "sendAt",
      title: "Thời gian gửi",
      width: "13%",
      render: (_v, n) => formatSendTime(n.sendAt),
    },
    {
      key: "count",
      title: "Số người nhận",
      width: "9%",
      align: "center",
      render: (_v, n) => getRecipientCount(n),
    },
    { key: "creator", title: "Người tạo", width: "10%", dataIndex: "creator" },
    {
      key: "createdAt",
      title: "Ngày tạo",
      width: "13%",
      render: (_v, n) => formatSendTime(n.createdAt),
    },
    {
      key: "status",
      title: "Trạng thái",
      width: "10%",
      render: (_v, n) => (
        <Status
          text={NOTIFICATION_STATUS_LABEL[n.status]}
          status={NOTIFICATION_STATUS_TYPE[n.status]}
        />
      ),
    },
    {
      key: "actions",
      title: "Hành động",
      width: "8%",
      align: "center",
      render: (_v, n) => (
        <div className={styles.rowActions}>
          {/* Chưa gửi: sửa được; đã gửi: chỉ xem chi tiết */}
          {n.status === "unsent" ? (
            <button
              type="button"
              className={styles.iconButton}
              aria-label={`Chỉnh sửa thông báo ${n.title}`}
              onClick={() => navigate(NOTIFICATION_ROUTES.edit(n.id))}
            >
              <img src={editIcon} alt="" />
            </button>
          ) : (
            <button
              type="button"
              className={styles.iconButton}
              aria-label={`Chi tiết thông báo ${n.title}`}
              onClick={() => navigate(NOTIFICATION_ROUTES.detail(n.id))}
            >
              <img src={infoIcon} alt="" />
            </button>
          )}
          <button
            type="button"
            className={styles.iconButton}
            aria-label={`Xóa thông báo ${n.title}`}
            onClick={() => setDeleteId(n.id)}
          >
            <img src={deleteIcon} alt="" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <section className={styles.page} aria-labelledby="notification-title">
      <h1 id="notification-title" className="h1">
        Danh sách thông báo
      </h1>

      <div className="frame">
        <div className={styles.toolbar}>
          <div className={styles.filters}>
            <Filter
              label="Hình thức"
              filters={CHANNEL_FILTERS}
              value={channel}
              onChange={(value) => {
                setChannel(value);
                setPage(1);
              }}
            />
            <div ref={dateFilterRef}>
              <DateRangePicker
                label="Thời gian gửi"
                value={dateRange}
                onChange={(value) => {
                  setDateRange(value);
                  setPage(1);
                }}
              />
            </div>
          </div>
          <Search
            value={keyword}
            placeholder="Từ khóa"
            onChange={(value) => {
              setKeyword(value);
              setPage(1);
            }}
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
