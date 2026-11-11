import { useState } from "react";
import { Link } from "react-router-dom";
import Search from "../../components/Search/Search";
import Table, { type TableColumn } from "../../components/Table/Table";
import { getLevels } from "../../data/levels.mock";
import type { Level } from "../../types/typesLevel";
import { formatMoneyInput } from "../../utils/formatCustomer";
import { searchItems } from "../../utils/search";
import infoIcon from "../../assets/icons/info.png";
import styles from "./LevelForm.module.css";

// Danh sách hạng thành viên, tìm kiếm và mở thông tin của đúng ID.
const MembershipLevel = () => {
  const [keyword, setKeyword] = useState("");
  const levels = searchItems(getLevels(), keyword, (level) => [
    level.name,
    level.description,
    level.monthlyFee,
    level.minimumContribution,
    formatMoneyInput(String(level.monthlyFee)),
    formatMoneyInput(String(level.minimumContribution)),
  ]);

  const columns: TableColumn<Level>[] = [
    { key: "stt", title: "STT", width: "9.47%", align: "center", render: (_value, _level, index) => index + 1 },
    { key: "name", title: "Tên hạng thành viên", dataIndex: "name", width: "21.94%" },
    { key: "description", title: "Mô tả", dataIndex: "description", width: "10.45%" },
    {
      key: "monthlyFee", title: "Mức phí phải nộp (VNĐ)", align: "right", width: "21.03%",
      render: (_value, level) => formatMoneyInput(String(level.monthlyFee)),
    },
    {
      key: "minimumContribution", title: "Tài trợ tối thiểu (VNĐ)", align: "right", width: "23.89%",
      render: (_value, level) => formatMoneyInput(String(level.minimumContribution)),
    },
    {
      key: "actions", title: "Hành động", align: "center", width: "13.22%",
      render: (_value, level) => (
        <Link
          className={styles["detail-link"]}
          to={`/settings/membership-levels/${level.id}`}
          aria-label={`Chi tiết hạng ${level.name}`}
          title="Chi tiết"
        >
          <img src={infoIcon} alt="" />
        </Link>
      ),
    },
  ];

  return (
    <section className={`content ${styles.card}`}>
      <h1 className="h1">Danh sách hạng thành viên</h1>
      <div className={styles["list-content"]}>
        <label className={styles["search-field"]}>
          <span>Tìm kiếm</span>
          <Search className={styles["search-control"]} value={keyword} onChange={setKeyword} />
        </label>
        <div className={styles["table-scroll"]}>
          <Table columns={columns} data={levels} rowKey="id" className={styles["level-table"]} />
        </div>
      </div>
    </section>
  );
};

export default MembershipLevel;
