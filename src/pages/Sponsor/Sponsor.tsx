import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { useOutletContext } from "react-router-dom";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import DateRangePicker, {
  type DateRangeValue,
} from "../../components/DateRangePicker/DateRangePicker";
import Pagination from "../../components/Pagination/Pagination";
import Search from "../../components/Search/Search";
import Table, { type TableColumn } from "../../components/Table/Table";
import SponsorModal from "../../features/Sponsor/SponsorModal";
import type { MainContext, PageAction } from "../../layouts/MainScreen/MainScreen";
import { usePermission } from "../../hooks/usePermission";
import {
  addSponsorRecord,
  getSponsorList,
  getSponsorSnapshot,
  removeSponsor,
  subscribeSponsors,
  type SponsorInput,
  type SponsorListRecord,
} from "../../data/sponsor-history.mock";
import { downloadCsv } from "../../utils/downloadCsvCustomer";
import { searchItems } from "../../utils/search";
import infoIcon from "../../assets/icons/fi_info.svg";
import deleteIcon from "../../assets/icons/ant-design_delete-outlined.svg";
import styles from "./Sponsor.module.css";

const pageSize = 6;
const formatAmount = (amount: number) => amount.toLocaleString("vi-VN");
const formatDate = (date: string) => date.split("-").reverse().join("/");

type SponsorRow =
  | { kind: "sponsor"; record: SponsorListRecord }
  | { kind: "total"; amount: number };

const Sponsor = () => {
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();
  //doc dữ liẹu bảng
  const snapshot = useSyncExternalStore(subscribeSponsors, getSponsorSnapshot);
  //useMemo ghi nhớ kết quả giữa các lần render khi snapshot không đổi.
  const records = useMemo(() => getSponsorList(snapshot), [snapshot]);

  const [keyword, setKeyword] = useState("");
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: "",
    endDate: "",
  });
  const [page, setPage] = useState(1);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedInfoId, setSelectedInfoId] = useState<string | null>(null);
  const [selectedDeleteId, setSelectedDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const selectedRecord = records.find((record) => record.id === selectedInfoId);

  const filteredRecords = useMemo(
    () =>
      searchItems(records, keyword, (record) => [
        record.customerName,
        record.product,
        record.unit,
        record.quantity,
        record.amount,
        formatAmount(record.amount),
        record.date,
        formatDate(record.date),
        record.recipient,
        record.content,
      ]).filter(
        (record) =>
          (!dateRange.startDate || record.date >= dateRange.startDate) &&
          (!dateRange.endDate || record.date <= dateRange.endDate),
      ),
    [records, keyword, dateRange],
  );
  const total = filteredRecords.reduce((sum, record) => sum + record.amount, 0);
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredRecords.length / pageSize)),
  );
  const rows: SponsorRow[] =
    filteredRecords.length > 0
      ? [
          ...filteredRecords
            .slice((currentPage - 1) * pageSize, currentPage * pageSize)
            .map((record): SponsorRow => ({ kind: "sponsor", record })),
          { kind: "total", amount: total },
        ]
      : [];

  const handleExport = useCallback(() => {
    downloadCsv("danh-sach-tai-tro.csv", [
      [
        "STT",
        "Tên Khách hàng",
        "Sản phẩm tài trợ",
        "Đơn vị",
        "Số lượng",
        "Thành tiền (VNĐ)",
        "Ngày tài trợ",
        "Người nhận",
      ],
      ...filteredRecords.map((record, index) => [
        String(index + 1),
        record.customerName,
        record.product,
        record.unit,
        String(record.quantity),
        String(record.amount),
        formatDate(record.date),
        record.recipient,
      ]),
      ["", "", "Tổng cộng (VNĐ)", "", "", String(total), "", ""],
    ]);
  }, [filteredRecords, total]);

  useEffect(() => {
    const actions: PageAction[] = [];
    if (hasPermission("9.3")) {
      actions.push({ type: "add", text: "Thêm mới", onClick: () => setIsAddOpen(true) });
    }
    if (hasPermission("9.1")) {
      actions.push({ type: "export", text: "Xuất file (.csv)", onClick: handleExport });
    }
    setActions(actions);
    return () => setActions([]);
  }, [setActions, handleExport, hasPermission]);

  const handleAdd = (input: SponsorInput) => {
    addSponsorRecord(input);
    setIsAddOpen(false);
    setKeyword("");
    setDateRange({ startDate: "", endDate: "" });
    setPage(1);
    setNotice("Đã thêm tài trợ thành công.");
  };

  const columns: TableColumn<SponsorRow>[] = [
    {
      key: "index",
      title: "STT",
      width: "5%",
      align: "center",
      render: (_, row, index) =>
        row.kind === "sponsor" ? (currentPage - 1) * pageSize + index + 1 : "",
    },
    {
      key: "customer",
      title: "Tên Khách hàng",
      width: "15%",
      render: (_, row) =>
        row.kind === "sponsor" ? row.record.customerName : "",
    },
    {
      key: "product",
      title: "Sản phẩm tài trợ",
      width: "16%",
      render: (_, row) =>
        row.kind === "sponsor" ? row.record.product : "Tổng cộng (VNĐ)",
    },
    {
      key: "unit",
      title: "Đơn vị",
      width: "8%",
      render: (_, row) => (row.kind === "sponsor" ? row.record.unit : ""),
    },
    {
      key: "quantity",
      title: "Số lượng",
      width: "8%",
      align: "center",
      render: (_, row) =>
        row.kind === "sponsor" ? formatAmount(row.record.quantity) : "",
    },
    {
      key: "amount",
      title: "Thành tiền (VNĐ)",
      width: "17%",
      align: "right",
      render: (_, row) =>
        formatAmount(row.kind === "sponsor" ? row.record.amount : row.amount),
    },
    {
      key: "date",
      title: "Ngày tài trợ",
      width: "10%",
      align: "center",
      render: (_, row) =>
        row.kind === "sponsor" ? formatDate(row.record.date) : "",
    },
    {
      key: "recipient",
      title: "Người nhận",
      width: "12%",
      render: (_, row) => (row.kind === "sponsor" ? row.record.recipient : ""),
    },
    {
      key: "actions",
      title: "Hành động",
      width: "9%",
      align: "center",
      render: (_, row) =>
        row.kind === "sponsor" ? (
          <div className={styles.rowActions}>
            {hasPermission("9.1") && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Chi tiết tài trợ của ${row.record.customerName}`}
                onClick={() => setSelectedInfoId(row.record.id)}
              >
                <img src={infoIcon} alt="" />
              </button>
            )}
            {hasPermission("9.2") && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Xóa tài trợ của ${row.record.customerName}`}
                onClick={() => setSelectedDeleteId(row.record.id)}
              >
                <img src={deleteIcon} alt="" />
              </button>
            )}
          </div>
        ) : (
          ""
        ),
    },
  ];

  return (
    <section className={`content ${styles.page}`} aria-labelledby="sponsor-title">
      <h1 id="sponsor-title" className="h1">
        Danh sách tài trợ
      </h1>
      <div className={styles.toolbar}>
        <DateRangePicker
          label="Ngày tài trợ"
          value={dateRange}
          onChange={(value) => {
            setDateRange(value);
            setPage(1);
          }}
        />
        <Search
          value={keyword}
          placeholder="Từ khóa"
          className={styles.search}
          onChange={(value) => {
            setKeyword(value);
            setPage(1);
          }}
        />
      </div>
      {notice && (
        <p role="status" className={styles.notice}>
          {notice}
        </p>
      )}
      <Table
        columns={columns}
        data={rows}
        rowKey={(row) => (row.kind === "sponsor" ? row.record.id : "total")}
        className={styles.table}
        hasTotalRow
      />
      <Pagination
        total={filteredRecords.length}
        currentPage={currentPage}
        pageSize={pageSize}
        onChange={setPage}
        className={styles.pagination}
      />
      <SponsorModal
        open={isAddOpen || Boolean(selectedRecord)}
        record={selectedRecord}
        onClose={() => {
          setIsAddOpen(false);
          setSelectedInfoId(null);
        }}
        onSubmit={handleAdd}
      />
      {createPortal(
        <ConfirmModal
          open={selectedDeleteId !== null}
          message="Bạn chắc chắn muốn xóa tài trợ này?"
          onCancel={() => setSelectedDeleteId(null)}
          onConfirm={() => {
            if (!selectedDeleteId) return;
            removeSponsor(selectedDeleteId);
            setSelectedDeleteId(null);
            setNotice("Đã xóa tài trợ thành công.");
          }}
        />,
        document.body,
      )}
    </section>
  );
};

export default Sponsor;
