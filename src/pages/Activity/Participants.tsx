import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext, useParams } from "react-router-dom";
import Button from "../../components/Button/Button";
import Filter from "../../components/Filter/Filter";
import LoadingState from "../../components/LoadingState/LoadingState";
import Pagination from "../../components/Pagination/Pagination";
import Status from "../../components/Status/Status";
import Table, { type TableColumn } from "../../components/Table/Table";
import MemberStatusTag from "../../features/MembershipFee/MemberStatusTag";
import { getActivityById } from "../../services/apiActivity";
import { isAbortError } from "../../services/apiHelper";
import { getErrorMessage } from "../../utils/errorMessage";
import { toast } from "../../utils/toast";
import { getAttendees } from "../../services/apiMeeting";
import { enrichActivityParticipants } from "../../utils/mapper/mapperActivity";
import type {
  ActivityParticipant,
  ActivityRecord,
  Audience,
} from "../../types/typesActivity";
import type {
  MainContext,
  PageAction,
} from "../../layouts/MainScreen/MainScreen";
import { downloadCsv } from "../../utils/downloadCsvCustomer";
import { usePermission } from "../../hooks/usePermission";
import { useSafeBack } from "../../hooks/useSafeBack";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePageSize } from "../../context/PageSizeContext";
import ActivityNotice from "./ActivityNotice";
import {
  audienceOptions,
  pageItems,
  pageNumber,
  participantStatus,
  participantTime,
  participationCounts,
} from "./helpers";
import styles from "./Activity.module.css";

type ParticipantRow = ActivityParticipant & { joinedLabel: string };

// Giữ bộ lọc và phân trang riêng cho từng ID hoạt động.
const ParticipantList = ({ activity }: { activity: ActivityRecord }) => {
  const goBack = useSafeBack(`/activities/${activity.id}`);
  const { setActions } = useOutletContext<MainContext>();
  const { hasPermission } = usePermission();
  const isMobile = useIsMobile();
  const pageSize = usePageSize();
  const [audience, setAudience] = useState<Audience | "all">("all");
  const [page, setPage] = useState(1);
  const filtered = useMemo(
    () =>
      activity.participants.filter(
        (person) => audience === "all" || person.audience === audience,
      ),
    [activity.participants, audience],
  );
  const currentPage = pageNumber(filtered.length, page, pageSize);
  const counts = participationCounts(activity);
  const rows: ParticipantRow[] = pageItems(filtered, currentPage, pageSize).map(
    (person) => ({
      ...person,
      joinedLabel: participantTime(activity, person),
    }),
  );

  // Xuất toàn bộ dòng đang lọc, gồm STT và đúng dữ liệu của hoạt động hiện tại.
  const exportCsv = useCallback(
    () =>
      downloadCsv(`khach-hang-tham-gia-${activity.id}.csv`, [
        [
          "STT",
          "Mã Khách hàng",
          "Tên Khách hàng",
          "Email",
          "Trạng thái tham gia",
          "Thời gian tham gia",
        ],
        ...filtered.map((person, index) => [
          String(index + 1),
          person.code,
          person.name,
          person.email,
          participantStatus(activity, person).label,
          participantTime(activity, person),
        ]),
      ]),
    [activity, filtered],
  );

  useEffect(() => {
    if (isMobile) {
      setActions([]);
      return () => setActions([]);
    }
    const actions: PageAction[] = [];
    if (hasPermission("7.1")) {
      actions.push({
        type: "export",
        onClick: exportCsv,
      });
    }
    setActions(actions);
    return () => setActions([]);
  }, [exportCsv, setActions, hasPermission, isMobile]);

  const columns: TableColumn<ParticipantRow>[] = [
    {
      key: "stt",
      title: "STT",
      width: "calc(64px * var(--s))",
      align: "center",
      render: (_value, _person, index) =>
        (currentPage - 1) * pageSize + index + 1,
    },
    {
      key: "code",
      title: "Mã Khách hàng",
      dataIndex: "code",
      width: "max(120px, calc(160px * var(--s)))",
      align: "center",
    },
    {
      key: "name",
      title: "Tên Khách hàng",
      dataIndex: "name",
      width: "19.30%",
      render: (_value, person) => {
        const name = person.name?.trim() || "--";
        return (
          <span className={styles["name-cell-wrap"]}>
            <span className={styles["name-text"]} title={name}>
              {name}
            </span>
            <MemberStatusTag
              isDeleted={person.isDeleted === true}
              isActive={person.isActive !== false}
            />
          </span>
        );
      },
    },
    { key: "email", title: "Email", dataIndex: "email" },
    {
      key: "status",
      title: "Trạng thái tham gia",
      width: "20.63%",
      render: (_value, person) => {
        const status = participantStatus(activity, person);
        return <Status text={status.label} status={status.type} />;
      },
    },
    {
      key: "joinedAt",
      title: "Thời gian tham gia",
      dataIndex: "joinedLabel",
      width: "21.82%",
    },
  ];

  return (
    <section className={`content ${styles["people-card"]} mobile-form-surface`}>
      <h1 className="h1">Danh sách Khách hàng</h1>
      <div className={styles.stats}>
        {[
          {
            label: isMobile ? "Tổng số" : "Tổng số Khách hàng",
            value: counts.total,
            tone: "stat-total",
          },
          {
            label: isMobile ? "Tham gia" : "Số lượng Khách hàng tham gia",
            value: counts.attended,
            tone: "stat-attended",
          },
          {
            label: isMobile ? "Vắng mặt" : "Số lượng Khách hàng không tham gia",
            value: counts.absent,
            tone: "stat-absent",
          },
        ].map((stat) => (
          <div className={`${styles.stat} ${styles[stat.tone]}`} key={stat.tone}>
            <h2 className={styles["stat-label"]}>{stat.label}</h2>
            <p className={styles["stat-value"]}>{stat.value}</p>
          </div>
        ))}
      </div>
      <div className={styles["people-content"]}>
        <Filter
          label="Đối tượng"
          options={audienceOptions}
          value={audience}
          onChange={(val) => {
            setAudience(val as Audience | "all");
            setPage(1);
          }}
        />
        <div className={styles["table-scroll"]}>
          <Table
            columns={columns}
            data={rows}
            rowKey="id"
            className={styles["people-table"]}
          />
        </div>
      </div>
      <div className={styles["page-end"]}>
        {filtered.length > pageSize && (
          <Pagination
            total={filtered.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onChange={setPage}
          />
        )}
        <div className={`${styles.footer} mobile-sticky-pill`}>
          <Button
            text="Đóng"
            primary={false}
            onClick={() => goBack(`/activities/${activity.id}`)}
          />
          {isMobile && hasPermission("7.1") && (
            <Button text="Xuất file (.csv)" onClick={exportCsv} />
          )}
        </div>
      </div>
    </section>
  );
};

// Đọc khách hàng tham gia theo đúng ID từ API; không lấy dữ liệu của hoạt động khác.
const Participants = () => {
  const { id = "" } = useParams();
  const [activity, setActivity] = useState<ActivityRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    (async () => {
      const found = await getActivityById(id, controller.signal);
      if (controller.signal.aborted) return;
      if (!found || found.participants.length === 0) {
        setActivity(found);
        return;
      }
      const needsEnrichment = found.participants.some(
        (person) => !person.name || (!person.email && !person.code.includes("@")),
      );
      if (!needsEnrichment) {
        setActivity(found);
        return;
      }
      const attendees = await getAttendees(controller.signal).catch(() => []);
      if (controller.signal.aborted) return;
      setActivity(enrichActivityParticipants(found, attendees));
    })()
      .catch((err) => {
        if (isAbortError(err) || controller.signal.aborted) return;
        setActivity(null);
        toast.error(
          getErrorMessage(
            err,
            "Không thể tải danh sách người tham gia hoạt động. Vui lòng thử lại!",
          ),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <section className={`content ${styles.card}`} aria-busy="true">
        <h1 className="h1">Danh sách Khách hàng</h1>
        <LoadingState text="Đang tải danh sách khách hàng tham gia..." />
      </section>
    );
  }
  return activity ? (
    <ParticipantList key={activity.id} activity={activity} />
  ) : (
    <ActivityNotice />
  );
};

export default Participants;
