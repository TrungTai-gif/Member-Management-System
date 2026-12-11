import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import Button from "../../components/Button/Button";
import Search from "../../components/Search/Search";
import Status from "../../components/Status/Status";
import Table, { type TableColumn } from "../../components/Table/Table";
import { usePermission } from "../../hooks/usePermission";
import type { MainContext } from "../../layouts/MainScreen/MainScreen";
import { isAbortError, isNotFoundError } from "../../services/apiHelper";
import { getMemberTiers, type MemberTier } from "../../services/apiMemberTier";
import { getErrorMessage } from "../../utils/errorMessage";
import { formatMoneyInput } from "../../utils/formatCustomer";
import { searchItems } from "../../utils/search";
import { toast } from "../../utils/toast";
import infoIcon from "../../assets/icons/info.png";
import styles from "./LevelForm.module.css";

/** Danh sách hạng thành viên: tìm kiếm theo tên/mã/mô tả/mức phí và mở chi tiết từng hạng. */
const MembershipLevel = () => {
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();
  const navigate = useNavigate();
  const canManage = hasPermission("12.2");
  const [keyword, setKeyword] = useState("");
  const [tiers, setTiers] = useState<MemberTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!canManage) {
      setActions([]);
      return;
    }

    setActions([
      {
        type: "add",
        text: "Thêm mới",
        onClick: () => navigate("/settings/membership-levels/create"),
      },
    ]);

    return () => setActions([]);
  }, [canManage, navigate, setActions]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError("");

    getMemberTiers(false, controller.signal)
      .then((data) => {
        if (!active || controller.signal.aborted) return;
        setTiers(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!active || controller.signal.aborted || isAbortError(err)) return;
        setTiers([]);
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

  const filteredTiers = searchItems(tiers, keyword, (tier) => {
    const fee = tier.annualFee ?? 0;
    const statusLabel =
      tier.isActive !== false ? "Đang hoạt động" : "Ngưng hoạt động";
    return [
      tier.code,
      tier.name,
      tier.description ?? "",
      fee,
      formatMoneyInput(fee),
      statusLabel,
    ];
  });

  const columns: TableColumn<MemberTier>[] = [
    {
      key: "stt",
      title: "STT",
      width: "7%",
      align: "center",
      render: (_value, _tier, index) => index + 1,
    },
    {
      key: "code",
      title: "Mã hạng",
      dataIndex: "code",
      width: "12%",
    },
    {
      key: "name",
      title: "Tên hạng thành viên",
      dataIndex: "name",
      width: "21%",
    },
    {
      key: "description",
      title: "Mô tả",
      width: "23%",
      render: (_value, tier) => tier.description?.trim() || "-",
    },
    {
      key: "annualFee",
      title: "Mức phí phải nộp (VNĐ)",
      align: "right",
      width: "16%",
      render: (_value, tier) => formatMoneyInput(tier.annualFee ?? 0),
    },
    {
      key: "isActive",
      title: "Trạng thái",
      width: "14%",
      render: (_value, tier) => (
        <Status
          text={tier.isActive !== false ? "Đang hoạt động" : "Ngưng hoạt động"}
          status={tier.isActive !== false ? "success" : "error"}
        />
      ),
    },
    {
      key: "actions",
      title: "Hành động",
      align: "center",
      width: "7%",
      render: (_value, tier) => (
        <Link
          className={styles["detail-link"]}
          to={`/settings/membership-levels/${tier.id}`}
          aria-label={`Chi tiết hạng ${tier.name}`}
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
        <Search
          className={styles["search-control"]}
          value={keyword}
          onChange={setKeyword}
        />
        <div className={styles["table-scroll"]}>
          <Table
            columns={columns}
            data={loading ? [] : filteredTiers}
            rowKey={(tier) => String(tier.id ?? tier.code)}
            loading={loading}
            error={Boolean(error)}
            className={styles["level-table"]}
          />
        </div>
        {!loading && error && (
          <div className={`${styles.footer} ${styles["retry-footer"]}`}>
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

