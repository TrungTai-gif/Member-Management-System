import { useMemo, useState, useSyncExternalStore } from "react";
import { useParams } from "react-router-dom";

import Search from "../../../components/Search/Search";
import Table, {
  type TableColumn,
} from "../../../components/Table/Table";

import history from "../../../assets/icons/history.svg";
import DateRangePicker from "../../../components/DateRangePicker/DateRangePicker";

import styles from "./SponsorHistory.module.css";

import type {
  SponsorHistoryRecord,
  SponsorHistoryType,
} from "../../../types/typesDonation";

import { getSponsorHistory, getSponsorSnapshot, subscribeSponsors } from "../../../data/sponsor-history.mock";
import { searchItems } from "../../../utils/search";
import { SponsorAttachmentLinks } from "../../../features/Sponsor/SponsorModal";

// Dinh dang ngay tu YYYY-MM-DD sang DD/MM/YYYY
const formatDate = (date: string) => {
  if (!date) return "";

  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
};

// Dinh dang so tien theo dinh dang tien te Viet Nam
const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("vi-VN").format(amount);

type SponsorHistoryProps = {
  type: SponsorHistoryType;
};

// Hien thi lich su tai tro cho cac loai doi tuong
const SponsorHistory = ({ type }: SponsorHistoryProps) => {
    const { id } = useParams<{ id: string }>();

  const [keyword, setKeyword] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Lay lich su tai tro theo loai doi tuong va loginCode
  const snapshot = useSyncExternalStore(subscribeSponsors, getSponsorSnapshot);
  const sponsorHistory = useMemo(
    () => getSponsorHistory(type, id, snapshot),
    [type, id, snapshot]
  );

  // Tim kiem va loc lich su theo tu khoa va ngay
  const filteredData = useMemo(() => {
    // Tim kiem khong phan biet chu hoa, chu thuong va dau tieng Viet
    const searchedData = searchItems(
      sponsorHistory,
      keyword,
      (record): (string | number | undefined)[] => [
        record.date,
        formatDate(record.date),
        record.content,
        record.product,
        record.unit,
        record.quantity,
        record.amount,
        formatCurrency(record.amount),
        record.recipient,
        record.attachment,
        record.attachmentUrl,
      ],
    );

    // Loc theo khoang ngay
    return searchedData.filter((record) => {
      const matchesStartDate =
        !startDate || record.date >= startDate;

      const matchesEndDate =
        !endDate || record.date <= endDate;

      return matchesStartDate && matchesEndDate;
    });
  }, [sponsorHistory, keyword, startDate, endDate]);

  // Tinh tong tien theo cac dong dang hien thi
  const totalAmount = useMemo(
    () =>
      filteredData.reduce(
        (total, record) => total + record.amount,
        0,
      ),
    [filteredData],
  );

  // Cau hinh cac cot cua bang
  const columns: TableColumn<SponsorHistoryRecord>[] = [
    {
      key: "index",
      title: "STT",
      width: "3.85%",
      align: "center",
      render: (_value, _record, index) => index + 1,
    },
    {
      key: "date",
      title: "Ngày đóng góp",
      dataIndex: "date",
      width: "10.34%",
      align: "center",
      render: (value) =>
        value ? formatDate(String(value)) : "",
    },
    {
      key: "content",
      title: "Nội dung",
      dataIndex: "content",
      width: "10.88%",
    },
    {
      key: "product",
      title: "Sản phẩm đóng góp",
      dataIndex: "product",
      width: "11.87%",
    },
    {
      key: "unit",
      title: "Đơn vị",
      dataIndex: "unit",
      width: "8.22%",
      align: "center",
    },
    {
      key: "quantity",
      title: "Số lượng",
      dataIndex: "quantity",
      width: "8.82%",
      align: "right",
    },
    {
      key: "amount",
      title: "Thành tiền (VNĐ)",
      dataIndex: "amount",
      width: "12.67%",
      align: "right",
      render: (value) => formatCurrency(Number(value ?? 0)),
    },
    {
      key: "recipient",
      title: "Người nhận",
      dataIndex: "recipient",
      width: "15.72%",
    },
    {
      key: "attachment",
      title: "Ghi chú",
      dataIndex: "attachment",
      width: "17.63%",
      render: (value, record) =>
        record.attachments?.length ? (
          <SponsorAttachmentLinks files={record.attachments} className={styles.attachmentLink} />
        ) : value ? (
          <a
            className={styles.attachmentLink}
            href={record.attachmentUrl ?? `/attachments/${record.id}.pdf`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {String(value)}
          </a>
        ) : (
          ""
        ),
    },
  ];

  return (
    <main className={`${styles.container} common content`}>
      <h1 className={`common h1 ${styles.title}`}>
        Lịch sử tài trợ
      </h1>

      {/* Tong dong gop */}
      <section
        className={styles.summaryCard}
        aria-label="Tổng đóng góp"
      >
        <img
          src={history}
          alt=""
          aria-hidden="true"
          className={styles.summaryIcon}
        />

        <div className={styles.summaryContent}>
          <span className={styles.summaryLabel}>
            Tổng đóng góp
          </span>

          <strong className={styles.summaryAmount}>
            {formatCurrency(totalAmount)} VNĐ
          </strong>
        </div>
      </section>

      {/* Bo loc ngay va tim kiem */}
      <section className={styles.toolbar}>
        <DateRangePicker
          label="Ngày đóng góp"
          value={{ startDate, endDate }}
          onChange={(value) => {
            setStartDate(value.startDate);
            setEndDate(value.endDate);
          }}
        />

        <Search
          value={keyword}
          onChange={setKeyword}
          placeholder="Từ khóa"
          className={styles.search}
        />
      </section>

      {/* Bang lich su tai tro */}
      <div className={styles.tableArea}>
        <Table
          columns={columns}
          data={filteredData}
          rowKey="id"
          className={styles.donationTable}
        />
      </div>
    </main>
  );
};

export default SponsorHistory;
