import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/Button/Button";
import Search from "../../components/Search/Search";
import Table, { type TableColumn } from "../../components/Table/Table";
import {
  isAbortError,
  isNotFoundError,
} from "../../services/apiHelper";
import { getErrorMessage } from "../../utils/errorMessage";
import { getMembershipLevels } from "../../services/membershipLevelService";
import type { Level } from "../../types/typesLevel";
import { formatMoneyInput } from "../../utils/formatCustomer";
import { searchItems } from "../../utils/search";
import { toast } from "../../utils/toast";
import infoIcon from "../../assets/icons/info.png";
import styles from "./LevelForm.module.css";

// Danh sách hạng thành viên, tìm kiếm và mở thông tin của đúng ID.
const MembershipLevel = () => {
  const [keyword, setKeyword] = useState("");
  const [levelList, setLevelList] = useState<Level[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  // Tải danh sách hạng thành viên từ API / MSW
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");

    getMembershipLevels(controller.signal)
      .then((data) => {
        if (!active || controller.signal.aborted) return;
        setLevelList(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!active || controller.signal.aborted || isAbortError(err)) return;
        setLevelList([]);
        if (isNotFoundError(err)) return;
        const message = getErrorMessage(
          err,
          "Không thể tải danh sách hạng thành viên. Vui lòng thử lại!",
        );
        setError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryCount]);

  const levels = searchItems(levelList, keyword, (level) => [
    level.name,
    level.description,
    level.monthlyFee,
    level.minimumContribution,
    formatMoneyInput(String(level.monthlyFee)),
    formatMoneyInput(String(level.minimumContribution)),
  ]);

  const columns: TableColumn<Level>[] = [
    {
      key: "stt",
      title: "STT",
      width: "9.47%",
      align: "center",
      render: (_value, _level, index) => index + 1,
    },
    {
      key: "name",
      title: "Tên hạng thành viên",
      dataIndex: "name",
      width: "21.94%",
    },
    {
      key: "description",
      title: "Mô tả",
      dataIndex: "description",
      width: "10.45%",
    },
    {
      key: "monthlyFee",
      title: "Mức phí phải nộp (VNĐ)",
      align: "right",
      width: "21.03%",
      render: (_value, level) => formatMoneyInput(String(level.monthlyFee)),
    },
    {
      key: "minimumContribution",
      title: "Tài trợ tối thiểu (VNĐ)",
      align: "right",
      width: "23.89%",
      render: (_value, level) =>
        formatMoneyInput(String(level.minimumContribution)),
    },
    {
      key: "actions",
      title: "Hành động",
      align: "center",
      width: "13.22%",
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
    <section className={`content ${styles.card}`} aria-busy={loading}>
      <h1 className="h1">Danh sách hạng thành viên</h1>
      <div className={styles["list-content"]}>
        <label className={styles["search-field"]}>
          <span>Tìm kiếm</span>
          <Search
            className={styles["search-control"]}
            value={keyword}
            onChange={setKeyword}
          />
        </label>
        <div className={styles["table-scroll"]}>
          <Table
            columns={columns}
            data={loading ? [] : levels}
            rowKey="id"
            loading={loading}
            error={Boolean(error)}
            className={styles["level-table"]}
          />
        </div>
        {!loading && error && (
          <div className={styles.footer}>
            <Button
              text="Thử lại"
              onClick={() => setRetryCount((value) => value + 1)}
            />
          </div>
        )}
      </div>
    </section>
  );
};

export default MembershipLevel;
